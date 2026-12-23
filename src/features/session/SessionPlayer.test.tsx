import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Step } from '@/lib/ipc/lesson';
import { fakeStep, fakeSummary } from '@/test/fakeLesson';
import { attemptRecord, recallFeedback } from '@/test/fakePractice';
import { installVoice } from '@/test/fakeVoice';
import { SessionPlayer, withRepeat } from './SessionPlayer';
import { whenLabel } from './SessionEnd';

afterEach(() => {
  clearMocks();
  vi.unstubAllGlobals();
});

const reviewResult = (reviewId: number) => ({ reviewId, rating: 3, outcome: 'success', phase: 'review', nextDueAt: '2026-12-26T00:00:00.000Z', intervalDays: 3, intervalLabel: '3 días' });

type Handler = (args: Record<string, unknown>) => unknown;

function play(steps: Step[], { handlers = {}, single = false }: { handlers?: Record<string, Handler>; single?: boolean } = {}) {
  const calls: { cmd: string; args: Record<string, unknown> }[] = [];
  let id = 100;
  mockIPC((cmd, args) => {
    const a = (args ?? {}) as Record<string, unknown>;
    calls.push({ cmd, args: a });
    if (handlers[cmd]) return handlers[cmd](a);
    switch (cmd) {
      case 'record_review':
      case 'correct_review':
        return reviewResult(++id);
      case 'submit_practice_attempt':
        return { attempt: attemptRecord({ id: ++id }), feedback: recallFeedback(), previous: null, daysSincePrevious: null, createdItemId: null };
      case 'finish_lesson':
        return fakeSummary();
      case 'check_answer':
        return String(a.given) === 'rendirse' ? 'correct' : 'wrong';
      default:
        return null;
    }
  });
  const onExit = vi.fn();
  const onAgain = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SessionPlayer domainId="english" title="Phrasal verbs" steps={steps} sessionId={single ? undefined : 7} onExit={onExit} onAgain={onAgain} />
    </QueryClientProvider>,
  );
  const sent = (cmd: string) => calls.filter((c) => c.cmd === cmd).map((c) => c.args.input as Record<string, unknown>);
  return { calls, sent, onExit, onAgain };
}

const review = (promptId: number) => ({ kind: 'review' as const, promptId });
const next = () => userEvent.click(screen.getByRole('button', { name: 'Seguir' }));

describe('repetición de lo fallado', () => {
  const steps = [fakeStep({ id: 'a' }), fakeStep({ id: 'b' }), fakeStep({ id: 'u', phase: 'use', format: 'sentence' })];

  it('la pregunta fallada vuelve antes de usar y ya no se registra', () => {
    const out = withRepeat([{ ...steps[0]!, record: review(5) }, ...steps.slice(1)], 0);
    expect(out.map((s) => s.id)).toEqual(['a', 'b', 'a-again', 'u']);
    expect(out[2]!.record).toEqual({ kind: 'none' });
  });

  it('sin parte final vuelve al terminar', () => {
    expect(withRepeat(steps.slice(0, 2), 0).map((s) => s.id)).toEqual(['a', 'b', 'a-again']);
  });
});

describe('sesión guiada', () => {
  it('se responde con el teclado: número, Intro para comprobar e Intro para seguir', async () => {
    const { sent } = play([fakeStep({ id: 'a', record: review(5) }), fakeStep({ id: 'b', question: 'look for' })]);
    await userEvent.keyboard('1');
    expect(screen.getByRole('button', { name: /rendirse/ })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('status')).toHaveTextContent('Correcto');
    await userEvent.keyboard('{Enter}');
    expect(screen.getByText('look for')).toBeInTheDocument();
    expect(sent('record_review')[0]).toMatchObject({ promptId: 5, rating: 3, origin: 'focus', focusSessionId: 7 });
  });

  it('un fallo enseña la respuesta, avisa de que volverá y solo cuenta una vez', async () => {
    const { sent } = play([fakeStep({ id: 'a', record: review(5) })]);
    await userEvent.click(screen.getByRole('button', { name: /buscar/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    const verdict = screen.getByRole('status');
    expect(verdict).toHaveTextContent('Todavía no');
    expect(verdict).toHaveTextContent('rendirse');
    expect(verdict).toHaveTextContent('Volverá a salir antes de terminar.');
    await next();
    await userEvent.click(screen.getByRole('button', { name: /rendirse/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    await next();
    expect(await screen.findByRole('heading', { name: 'Sesión terminada' })).toBeInTheDocument();
    expect(sent('record_review')).toHaveLength(1);
    expect(sent('record_review')[0]).toMatchObject({ rating: 1 });
  });

  it('cierra la sesión y resume sin nota: lo recordado, lo nuevo y cuándo vuelve', async () => {
    const dueAt = new Date(Date.now() + 86_400_000).toISOString();
    const { calls, onExit } = play([fakeStep()], { handlers: { finish_lesson: () => fakeSummary({ nextReview: { title: 'give up', dueAt }, goal: { title: 'Recordar 50 tarjetas', current: 12, target: 50, unit: 'tarjetas' } }) } });
    await userEvent.keyboard('1{Enter}{Enter}');
    expect(await screen.findByText('Has recordado 3 de 4 sin mirar.')).toBeInTheDocument();
    expect(screen.getByText('mañana')).toBeInTheDocument();
    expect(screen.getByText('12 de 50')).toBeInTheDocument();
    expect(screen.queryByText(/puntos|racha|nota/i)).not.toBeInTheDocument();
    expect(calls.find((c) => c.cmd === 'finish_lesson')?.args).toMatchObject({ sessionId: 7 });
    await userEvent.click(screen.getByRole('button', { name: 'Terminar por hoy' }));
    expect(onExit).toHaveBeenCalled();
  });

  it('salir a medias pregunta, guarda lo respondido y cierra la sesión con su tiempo', async () => {
    const { calls, onExit } = play([fakeStep({ id: 'a', record: review(5) }), fakeStep({ id: 'b' })]);
    await userEvent.keyboard('1{Enter}{Escape}');
    const dialog = await screen.findByRole('alertdialog');
    expect(dialog).toHaveTextContent('Lo que has respondido ya está guardado');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Salir' }));
    await waitFor(() => expect(onExit).toHaveBeenCalled());
    expect(calls.filter((c) => ['record_review', 'finish_lesson'].includes(c.cmd)).map((c) => c.cmd)).toEqual(['record_review', 'finish_lesson']);
  });

  it('una respuesta escrita que la app no reconoce se puede dar por válida: corrige sin borrar', async () => {
    const { calls } = play([fakeStep({ id: 'a', phase: 'recall', format: 'translate', options: [], correct: [], accepted: ['rendirse'], record: review(5) })]);
    await userEvent.type(screen.getByLabelText('Tu respuesta'), 'darse por vencido{Enter}');
    expect(await screen.findByText('Todavía no')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Mi respuesta era válida' }));
    expect(screen.getByRole('status')).toHaveTextContent('Anotada como válida');
    expect(screen.getByRole('status')).not.toHaveTextContent('Volverá a salir');
    await waitFor(() => expect(calls.find((c) => c.cmd === 'correct_review')?.args).toMatchObject({ reviewId: 101, rating: 3 }));
    await next();
    expect(await screen.findByRole('heading', { name: 'Sesión terminada' })).toBeInTheDocument();
  });

  it('si guardar falla lo dice y permite reintentar sin perder la respuesta', async () => {
    let broken = true;
    const { sent } = play([fakeStep({ id: 'a', record: review(5) }), fakeStep({ id: 'b' })], {
      handlers: {
        record_review: () => {
          if (broken) throw { kind: 'db', message: 'La base de datos está ocupada' };
          return reviewResult(101);
        },
      },
    });
    await userEvent.keyboard('1{Enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent('La base de datos está ocupada');
    broken = false;
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    expect(sent('record_review')).toHaveLength(2);
  });

  it('el recuerdo libre esconde la respuesta hasta intentarlo y se valora en tres opciones', async () => {
    const { sent } = play([fakeStep({ id: 'a', phase: 'recall', format: 'recall', options: [], correct: [], question: '¿Qué es una polis?', answer: 'Ciudad-estado', record: review(9) })]);
    expect(screen.queryByText('Ciudad-estado')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ver respuesta' }));
    expect(screen.getByText('Ciudad-estado')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Con esfuerzo/ }));
    expect(await screen.findByRole('heading', { name: 'Sesión terminada' })).toBeInTheDocument();
    expect(sent('record_review')[0]).toMatchObject({ promptId: 9, rating: 2 });
  });
});

describe('formatos', () => {
  it('emparejar: cada pareja se registra y la que se confunde cuenta como fallada', async () => {
    const pairs = [
      { itemId: 1, left: 'give up', right: 'rendirse', promptId: 11 },
      { itemId: 2, left: 'look for', right: 'buscar', promptId: 12 },
      { itemId: 3, left: 'turn on', right: 'encender', promptId: 13 },
    ];
    const { sent } = play([fakeStep({ format: 'match', itemIds: [1, 2, 3], pairs, options: pairs.map((p) => ({ id: String(p.itemId), text: p.right })) })]);
    const click = (name: string) => userEvent.click(screen.getByRole('button', { name }));
    await click('give up');
    await click('buscar');
    for (const p of pairs) {
      await click(p.left);
      await click(p.right);
    }
    expect(screen.getAllByRole('status').some((s) => s.textContent?.includes('1 de 3 a la primera'))).toBe(true);
    await waitFor(() => expect(sent('record_review').map((r) => [r.promptId, r.rating])).toEqual([[11, 1], [12, 1], [13, 3]]));
  });

  it('línea del tiempo: se ordena con botones y se guarda el orden', async () => {
    const step = fakeStep({
      phase: 'use',
      format: 'timeline',
      itemIds: [1, 2],
      options: [{ id: '2', text: 'Toma de la Bastilla' }, { id: '1', text: 'Caída de Constantinopla' }],
      correct: ['1', '2'],
      record: { kind: 'practice', methodKey: 'hi_timeline', itemIds: [1, 2], promptId: null },
    });
    const { sent } = play([step]);
    await userEvent.click(screen.getByRole('button', { name: 'Subir Caída de Constantinopla' }));
    await userEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    expect(screen.getByRole('status')).toHaveTextContent('Orden correcto');
    const answer = sent('submit_practice_attempt')[0]!.answer as Record<string, unknown>;
    expect(answer).toMatchObject({ order: [1, 2], selfOutcome: null });
  });

  it('una respuesta escrita de práctica se guarda con su resultado y la corrección es otro intento', async () => {
    const step = fakeStep({ phase: 'recall', format: 'translate', options: [], correct: [], accepted: ['rendirse'], record: { kind: 'practice', methodKey: 'en_meaning_recall', itemIds: [1], promptId: null } });
    const { sent } = play([step], { single: true });
    await userEvent.type(screen.getByLabelText('Tu respuesta'), 'dejarlo{Enter}');
    await userEvent.click(await screen.findByRole('button', { name: 'Mi respuesta era válida' }));
    await waitFor(() => expect(sent('submit_practice_attempt')).toHaveLength(2));
    const [first, second] = sent('submit_practice_attempt');
    expect(first).toMatchObject({ answer: { text: 'dejarlo', selfOutcome: 'fail' }, repeatsAttemptId: null });
    expect(second).toMatchObject({ answer: { text: 'dejarlo', selfOutcome: 'success' }, repeatsAttemptId: 101 });
  });

  it('escucha: lee la expresión al salir y no la enseña hasta responder', async () => {
    const said = installVoice();
    play([fakeStep({ format: 'listen', question: '', speak: 'give up', answer: 'give up: rendirse' })]);
    expect(said).toEqual(['give up']);
    expect(screen.queryByText(/give up/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Volver a escuchar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Más despacio' }));
    expect(said).toEqual(['give up', 'give up', 'give up (despacio)']);
    await userEvent.keyboard('1{Enter}');
    expect(screen.getByText('give up: rendirse')).toBeInTheDocument();
  });

  it('ordena la frase: vale cualquier orden de palabras repetidas', async () => {
    const options = [{ id: '3', text: 'that' }, { id: '0', text: 'I' }, { id: '1', text: 'know' }, { id: '2', text: 'that' }];
    play([fakeStep({ format: 'order_words', question: 'Sé que eso', options, correct: ['0', '1', '2', '3'], answer: 'I know that that' })]);
    const words = within(screen.getByRole('group', { name: 'Palabras' }));
    for (const w of ['I', 'know']) await userEvent.click(words.getByRole('button', { name: w }));
    for (const b of words.getAllByRole('button', { name: 'that' })) await userEvent.click(b);
    await userEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    expect(screen.getByRole('status')).toHaveTextContent('Correcto');
  });

  it('¿quién es?: las pistas salen de una en una', async () => {
    play([fakeStep({ format: 'who', question: '', hints: ['Personaje · siglo VI a. C.', 'Legislador ateniense.'] })]);
    expect(screen.queryByText('Legislador ateniense.')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Otra pista' }));
    expect(screen.getByText('Legislador ateniense.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Otra pista' })).not.toBeInTheDocument();
  });

  it('una ronda suelta termina con lo acertado a la primera y ofrece otra', async () => {
    const { onAgain, calls } = play([fakeStep()], { single: true });
    await userEvent.keyboard('1{Enter}{Enter}');
    expect(await screen.findByText('1 de 1 a la primera.')).toBeInTheDocument();
    expect(calls.some((c) => c.cmd === 'finish_lesson')).toBe(false);
    await userEvent.click(screen.getByRole('button', { name: 'Otra ronda' }));
    await waitFor(() => expect(onAgain).toHaveBeenCalled());
  });
});

it('dice cuándo vuelve una tarjeta por días de calendario', () => {
  const now = new Date(2026, 11, 23, 23, 30);
  const at = (y: number, m: number, d: number, h = 1) => whenLabel(new Date(y, m, d, h).toISOString(), now);
  expect([at(2026, 11, 23), at(2026, 11, 24), at(2026, 11, 27), at(2027, 1, 23)]).toEqual(['hoy', 'mañana', 'en 4 días', 'en 2 meses']);
});
