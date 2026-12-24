import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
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
        return String(a.given) === 'rendirse' ? 'correct' : String(a.given) === 'rendirze' ? 'typo' : 'wrong';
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

  it('en la repetición ya no se ofrece corregir: no queda registrada', async () => {
    play([fakeStep({ id: 'a', phase: 'recall', format: 'translate', options: [], correct: [], accepted: ['rendirse'], record: review(5) })]);
    await userEvent.type(screen.getByLabelText('Tu respuesta'), 'otra{Enter}');
    await next();
    await userEvent.type(screen.getByLabelText('Tu respuesta'), 'otra más{Enter}');
    expect(await screen.findByText('Todavía no')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mi respuesta era válida' })).not.toBeInTheDocument();
  });

  it('una errata aceptada que no lo era se anota como fallo y vuelve a salir', async () => {
    const { calls } = play([fakeStep({ id: 'a', phase: 'recall', format: 'translate', options: [], correct: [], accepted: ['rendirse'], record: review(5) })]);
    await userEvent.type(screen.getByLabelText('Tu respuesta'), 'rendirze{Enter}');
    expect(await screen.findByText('Correcto, con una errata')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('rendirse');
    await userEvent.click(screen.getByRole('button', { name: 'No era eso' }));
    expect(screen.getByRole('status')).toHaveTextContent('Anotada como fallo');
    expect(screen.getByRole('status')).toHaveTextContent('Volverá a salir');
    await waitFor(() => expect(calls.find((c) => c.cmd === 'correct_review')?.args).toMatchObject({ reviewId: 101, rating: 1 }));
  });

  it('el resumen separa las tarjetas de otros días de las nuevas de hoy', async () => {
    play([fakeStep()], { handlers: { finish_lesson: () => fakeSummary({ asked: 6, recalled: 4, newAsked: 2, newRecalled: 1 }) } });
    await userEvent.keyboard('1{Enter}{Enter}');
    expect(await screen.findByText('Has recordado 4 de 6 sin mirar.')).toBeInTheDocument();
    expect(screen.getByText('De otros días, 3 de 4. De las nuevas de hoy, 1 de 2.')).toBeInTheDocument();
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
    await userEvent.click(screen.getByRole('button', { name: /A medias/ }));
    expect(await screen.findByRole('heading', { name: 'Sesión terminada' })).toBeInTheDocument();
    expect(sent('record_review')[0]).toMatchObject({ promptId: 9, rating: 2 });
  });
});

describe('formatos', () => {
  it('emparejar funciona solo con el teclado y anuncia el resultado', async () => {
    const pairs = [
      { itemId: 1, left: 'give up', right: 'rendirse', promptId: null },
      { itemId: 2, left: 'look for', right: 'buscar', promptId: null },
    ];
    play([fakeStep({ format: 'match', itemIds: [1, 2], pairs, options: [{ id: '2', text: 'buscar' }, { id: '1', text: 'rendirse' }] })]);
    const press = async (name: string) => {
      const target = screen.getByRole('button', { name });
      for (let i = 0; i < 12 && document.activeElement !== target; i++) await userEvent.tab();
      expect(target).toHaveFocus();
      await userEvent.keyboard('{Enter}');
    };
    await press('give up');
    await press('buscar');
    expect(screen.getByRole('status')).toHaveTextContent('Esa pareja no es correcta');
    await press('give up');
    await press('rendirse');
    expect(screen.getByRole('status')).toHaveTextContent('1 de 2 parejas');
  });

  it('verdadero o falso, siglo y antes se contestan con una opción y explican la respuesta', async () => {
    play([
      fakeStep({ id: 'a', format: 'true_false', question: 'Falacia', detail: 'Error de razonamiento.', options: [{ id: 'true', text: 'Verdadero' }, { id: 'false', text: 'Falso' }], correct: ['false'], answer: 'La definición real', explanation: 'Eso describe «Sesgo».' }),
      fakeStep({ id: 'b', format: 'century', options: [{ id: '5', text: 'Siglo V' }, { id: '6', text: 'Siglo VI' }], correct: ['5'], answer: 'Siglo V (476)' }),
      fakeStep({ id: 'c', format: 'before', question: '', options: [{ id: '8', text: 'Roma' }, { id: '9', text: 'Cartago' }], correct: ['9'], answer: 'Cartago, antes que Roma' }),
    ]);
    expect(screen.getByRole('heading', { name: '¿Verdadero o falso?' })).toBeInTheDocument();
    await userEvent.keyboard('2{Enter}');
    expect(screen.getByRole('status')).toHaveTextContent('La definición real');
    expect(screen.getByRole('status')).toHaveTextContent('Eso describe «Sesgo».');
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('heading', { name: '¿En qué siglo?' })).toBeInTheDocument();
    await userEvent.keyboard('1{Enter}');
    expect(screen.getByRole('status')).toHaveTextContent('Siglo V (476)');
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('heading', { name: '¿Qué fue antes?' })).toBeInTheDocument();
    await userEvent.keyboard('2{Enter}');
    expect(screen.getByRole('status')).toHaveTextContent('Cartago, antes que Roma');
  });

  it('dictado y corrección se escriben en inglés', async () => {
    const said = installVoice();
    play([
      fakeStep({ id: 'a', format: 'dictation', question: '', options: [], correct: [], speak: 'I give up.', hints: ['3 palabras'], accepted: ['rendirse'], answer: 'I give up.' }),
      fakeStep({ id: 'b', phase: 'recall', format: 'fix', question: 'I am agree', options: [], correct: [], accepted: ['rendirse'], answer: 'I agree' }),
    ]);
    expect(said).toEqual(['I give up.']);
    expect(screen.getByText('3 palabras')).toBeInTheDocument();
    expect(screen.getByLabelText('Tu respuesta')).toHaveAttribute('lang', 'en');
    await userEvent.type(screen.getByLabelText('Tu respuesta'), 'rendirse{Enter}');
    await next();
    expect(screen.getByRole('heading', { name: 'Escríbelo bien' })).toBeInTheDocument();
    expect(screen.getByText('I am agree')).toBeInTheDocument();
    expect(screen.getByLabelText('Tu respuesta')).toHaveAttribute('lang', 'en');
  });

  it('una tarjeta nueva se puede oír normal y más despacio', async () => {
    const said = installVoice();
    play([fakeStep({ phase: 'meet', format: 'card', answer: 'rendirse', speak: 'give up', hints: ['Never give up.', 'No te rindas.'] })]);
    await userEvent.click(screen.getByRole('button', { name: 'Escuchar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Más despacio' }));
    expect(said).toEqual(['give up. Never give up.', 'give up. Never give up. (despacio)']);
  });

  it('usar: dos frases propias y sus criterios, sin nota', async () => {
    const criteria = [{ key: 'form', label: 'La forma es correcta' }, { key: 'original', label: 'Las frases son mías' }];
    const step = fakeStep({ phase: 'use', format: 'sentence', options: [], correct: [], minResponses: 2, criteria, record: { kind: 'practice', methodKey: 'en_productive_vocab', itemIds: [1], promptId: 33 } });
    const { sent, calls } = play([step]);
    expect(screen.getByRole('button', { name: 'He terminado' })).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Frase 1'), 'I never give up.');
    await userEvent.type(screen.getByLabelText('Frase 2'), 'She gave up smoking.');
    await userEvent.click(screen.getByRole('button', { name: 'He terminado' }));
    await userEvent.click(screen.getByRole('button', { name: /La forma es correcta/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByRole('heading', { name: 'Sesión terminada' })).toBeInTheDocument();
    expect(sent('submit_practice_attempt')[0]).toMatchObject({
      answer: { fields: { sentence_1: 'I never give up.', sentence_2: 'She gave up smoking.' }, rubric: { form: true, original: false } },
    });
    expect(calls.some((c) => c.cmd === 'log_prompt_practice')).toBe(true);
  });

  it('un minuto: el cronómetro corre, se puede pausar y no obliga a escribir', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      play([fakeStep({ phase: 'use', format: 'minute', question: 'Los museos deberían abrir de noche.', options: [], correct: [], seconds: 60, minResponses: 1, record: { kind: 'practice', methodKey: 'rh_one_minute', itemIds: [], promptId: null } })]);
      expect(screen.getByRole('timer')).toHaveTextContent('1:00');
      act(() => screen.getByRole('button', { name: 'Empezar a hablar' }).click());
      act(() => void vi.advanceTimersByTime(20_000));
      expect(screen.getByRole('timer')).toHaveTextContent('0:40');
      act(() => screen.getByRole('button', { name: 'Pausar' }).click());
      act(() => void vi.advanceTimersByTime(20_000));
      expect(screen.getByRole('timer')).toHaveTextContent('0:40');
      expect(screen.getByRole('button', { name: 'He terminado' })).toBeEnabled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('en un repaso, la línea del tiempo solo puntúa el lugar de la tarjeta que se pregunta', async () => {
    const options = [{ id: '3', text: 'Tercero' }, { id: '2', text: 'Segundo' }, { id: '1', text: 'Primero' }];
    // The user leaves 2, 1, 3: the asked card (3) is in its place and the other two are swapped.
    const { sent } = play([fakeStep({ id: 't', phase: 'recall', format: 'timeline', itemIds: [3, 1, 2], options, correct: ['1', '2', '3'], record: review(8) })]);
    await userEvent.click(screen.getByRole('button', { name: 'Bajar Tercero' }));
    await userEvent.click(screen.getByRole('button', { name: 'Bajar Tercero' }));
    await userEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    expect(screen.getByRole('status')).toHaveTextContent('Este es el orden correcto');
    expect(screen.getByRole('status')).toHaveTextContent('Volverá a salir');
    await waitFor(() => expect(sent('record_review')[0]).toMatchObject({ promptId: 8, rating: 3 }));
  });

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

describe('hablar', () => {
  const speakStep = fakeStep({
    id: 'sp',
    phase: 'use',
    format: 'speak',
    itemIds: [4],
    question: 'Should offices disappear?',
    detail: 'Cenas con unos amigos.',
    answer: 'As far as I can see, offices still matter.',
    speak: 'As far as I can see, offices still matter.',
    seconds: 75,
    criteria: [
      { key: 'task', label: 'He respondido a la pregunta' },
      { key: 'flow', label: 'He seguido hablando' },
    ],
    task: { points: ['Tu opinión', 'Una razón', 'Un ejemplo'], useful: ['as far as I can see'], followUp: 'What about you?', prepareSeconds: 30, repeatSeconds: 50 },
    record: { kind: 'practice', methodKey: 'en_speaking', itemIds: [4], promptId: null },
  });
  const click = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }));

  it('la tarea oral esconde el modelo hasta terminar de hablar, se repite más corta y guarda la rúbrica', async () => {
    const { sent, calls } = play([speakStep]);
    expect(screen.getByText('Un ejemplo')).toBeInTheDocument();
    expect(screen.getByText('as far as I can see')).toBeInTheDocument();
    expect(screen.getByRole('timer')).toHaveTextContent('0:30');
    expect(screen.queryByText(/offices still matter/)).not.toBeInTheDocument();
    await click('Pausar');
    await click('Seguir');
    await click('Empezar a hablar');
    expect(screen.getByRole('timer')).toHaveTextContent('1:15');
    expect(screen.queryByText(/offices still matter/)).not.toBeInTheDocument();
    await click('He terminado');
    expect(screen.getByText(/offices still matter/)).toBeInTheDocument();
    expect(screen.getByText('What about you?')).toBeInTheDocument();
    await click('Repetir en 50 segundos');
    expect(screen.getByRole('timer')).toHaveTextContent('0:50');
    expect(screen.queryByText(/offices still matter/)).not.toBeInTheDocument();
    await click('He terminado');
    await click('Seguir');
    await click(/He respondido a la pregunta/);
    await click('Guardar');
    expect(await screen.findByRole('heading', { name: 'Sesión terminada' })).toBeInTheDocument();
    expect(sent('submit_practice_attempt')).toHaveLength(1);
    expect(sent('submit_practice_attempt')[0]).toMatchObject({ methodKey: 'en_speaking', itemIds: [4], focusSessionId: 7, answer: { text: '', rubric: { task: true, flow: false } } });
    expect(calls.some((c) => c.cmd === 'log_prompt_practice')).toBe(false);
  });

  it('con el teclado: Intro pasa de preparar a hablar y a comparar', async () => {
    play([speakStep]);
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('heading', { name: 'Habla en voz alta' })).toBeInTheDocument();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('heading', { name: 'Compara con un modelo' })).toBeInTheDocument();
    await userEvent.keyboard('{Enter}1');
    expect(screen.getByRole('button', { name: /He respondido/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('"Dilo en inglés" enseña la frase después de decirla, se puede escuchar y no se registra', async () => {
    installVoice();
    const { calls } = play([fakeStep({ id: 'say', format: 'say', question: 'No te rindas todavía.', answer: "Don't give up yet.", speak: "Don't give up yet." })]);
    expect(screen.getByText('No te rindas todavía.')).toBeInTheDocument();
    expect(screen.queryByText("Don't give up yet.")).not.toBeInTheDocument();
    await click('Ver respuesta');
    expect(screen.getByText("Don't give up yet.")).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /escuchar/i })).toBeInTheDocument();
    await click(/Me salió/);
    expect(await screen.findByRole('heading', { name: 'Sesión terminada' })).toBeInTheDocument();
    expect(calls.some((c) => ['record_review', 'submit_practice_attempt'].includes(c.cmd))).toBe(false);
  });
});
