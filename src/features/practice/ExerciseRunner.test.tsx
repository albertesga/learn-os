import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { Providers } from '@/app/providers';
import type { Assessment, PracticeMethod } from '@/lib/ipc/methodology';
import type { Exercise, Feedback } from '@/lib/ipc/practice';
import { attemptRecord, recallExercise } from '@/test/fakePractice';
import { method } from '@/test/fakeRegistry';
import { ExerciseRunner } from './ExerciseRunner';
import { Portfolio } from './Portfolio';

afterEach(() => clearMocks());

const emptyFb: Feedback = { answer: null, correctOption: null, correctOrder: [], model: [], examples: [] };
const item = (id: number, title: string) => ({
  id,
  title,
  typeLabel: 'Acontecimiento',
  summary: '',
  isInterpretation: false,
  competingInterpretations: [],
  dateFlag: null,
});

function backend(exercise: Exercise, feedback: Feedback = emptyFb, extra: Record<string, unknown> = {}) {
  const calls: { cmd: string; args: Record<string, unknown> }[] = [];
  mockIPC((cmd, args) => {
    calls.push({ cmd, args: args as Record<string, unknown> });
    if (cmd in extra) return extra[cmd];
    if (cmd === 'generate_exercise') return { ...exercise, status: 'ready' };
    if (cmd === 'reveal_exercise_feedback') return feedback;
    if (cmd === 'list_practice_attempts') return [];
    if (cmd === 'submit_practice_attempt') return { attempt: attemptRecord({ outcome: 'partial', isDelayed: null }), feedback, previous: null, daysSincePrevious: null, createdItemId: null };
    throw new Error(`unexpected ${cmd}`);
  });
  return calls;
}

function run(m: PracticeMethod, a: Assessment) {
  render(
    <Providers>
      <ExerciseRunner domainId="test" method={m} assessment={a} onBack={() => {}} />
    </Providers>,
  );
}

const auto: Assessment = { key: 'auto_check', engineId: 'generic', label: 'Corrección automática', kind: 'auto_check', description: '', criteria: [] };
const rubric: Assessment = {
  key: 'r',
  engineId: 'generic',
  label: 'Rúbrica',
  kind: 'rubric',
  description: '',
  criteria: [
    { key: 'a', label: 'Criterio A' },
    { key: 'b', label: 'Criterio B' },
  ],
};
const submitted = (calls: { cmd: string; args: Record<string, unknown> }[]) =>
  (calls.find((c) => c.cmd === 'submit_practice_attempt')?.args.input as { answer: Record<string, unknown> }).answer;

describe('ExerciseRunner por clase de interacción', () => {
  it('ordenación: mueve tarjetas y corrige en Rust sin revelar antes', async () => {
    const calls = backend(
      recallExercise({ interaction: 'ordering', itemIds: [1, 2, 3], items: [item(1, 'A'), item(2, 'B'), item(3, 'C')], prompt: '' }),
      { ...emptyFb, correctOrder: [{ id: 2, title: 'B', date: '1000' }] },
    );
    run(method({ key: 'hi_timeline', engineId: 'history', label: 'Cronología', interaction: 'ordering' }), auto);
    await userEvent.click(await screen.findByRole('button', { name: 'Bajar A' }));
    await userEvent.click(screen.getByRole('button', { name: 'Corregir y guardar' }));
    expect(await screen.findByRole('list', { name: 'Orden correcto' })).toBeInTheDocument();
    expect(submitted(calls).order).toEqual([2, 1, 3]);
    expect(calls.some((c) => c.cmd === 'reveal_exercise_feedback')).toBe(false);
  });

  it('elección: envía la opción elegida', async () => {
    const calls = backend(recallExercise({ interaction: 'choice', options: ['Ad hominem', 'Hombre de paja'] }));
    run(method({ key: 'rh_identify_fallacy', engineId: 'rhetoric', label: 'Falacias', interaction: 'choice' }), auto);
    await userEvent.click(await screen.findByLabelText('Hombre de paja'));
    await userEvent.click(screen.getByRole('button', { name: 'Corregir y guardar' }));
    await screen.findByRole('status', { name: 'Resultado' });
    expect(submitted(calls).choice).toBe('Hombre de paja');
  });

  it('estructurada con rúbrica: modelo tras comprobar y criterios enviados', async () => {
    const calls = backend(
      recallExercise({ interaction: 'structured', fields: [{ key: 'explanation', label: 'Explicación', kind: 'long_text' }] }),
      { ...emptyFb, model: [{ itemId: 7, label: 'Resumen', value: 'Texto modelo' }] },
    );
    run(method({ key: 'ge_self_explanation', engineId: 'generic', label: 'Autoexplicación', interaction: 'structured' }), rubric);
    await userEvent.type(await screen.findByLabelText('Explicación'), 'Porque sí');
    expect(screen.queryByText('Texto modelo')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    expect(await screen.findByText('Texto modelo')).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText('Criterio A'));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar intento' }));
    await screen.findByRole('status', { name: 'Resultado' });
    expect(submitted(calls)).toMatchObject({ fields: { explanation: 'Porque sí' }, rubric: { a: true, b: false } });
  });

  it('respuesta múltiple: añade alternativas y descarta las vacías', async () => {
    const calls = backend(recallExercise({ interaction: 'multi_response', minResponses: 2, responseLabel: 'Remate' }));
    run(method({ key: 'hu_punchlines', engineId: 'humor', label: 'Remates', interaction: 'multi_response' }), rubric);
    await userEvent.type(await screen.findByLabelText('Remate 1'), 'uno');
    await userEvent.type(screen.getByLabelText('Remate 2'), 'dos');
    await userEvent.click(screen.getByRole('button', { name: /Añadir otra/ }));
    expect(screen.getByLabelText('Remate 3')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Guardar intento' }));
    await screen.findByRole('status', { name: 'Resultado' });
    expect(submitted(calls).responses).toEqual(['uno', 'dos']);
  });

  it('oral: temporizador sin grabación y repetición con días desde el intento anterior', async () => {
    const previous = attemptRecord({ id: 5, answer: { ...attemptRecord().answer, notes: 'Primera narración' }, occurredAt: '2026-12-02T10:00:00Z' });
    const calls = backend(recallExercise({ interaction: 'oral', seconds: 60, repeatable: true, repeatAfterDays: 7 }), emptyFb, {
      list_practice_attempts: [previous],
      submit_practice_attempt: { attempt: attemptRecord({ id: 6, outcome: 'success', repeatsAttemptId: 5 }), feedback: emptyFb, previous, daysSincePrevious: 8, createdItemId: null },
    });
    run(method({ key: 'en_task_repetition', engineId: 'english', label: 'Repetición', interaction: 'oral' }), rubric);
    expect(await screen.findByLabelText('Tiempo restante')).toHaveTextContent('1:00');
    expect(screen.getByText(/no graba audio/)).toBeInTheDocument();
    await userEvent.selectOptions(await screen.findByLabelText('Repetir un intento anterior'), '5');
    expect(screen.getByText(/convención configurable, no recomendación científica/)).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/Notas/), 'Segunda narración');
    await userEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Guardar intento' }));
    const result = await screen.findByRole('status', { name: 'Resultado' });
    expect(within(result).getByText(/8 días después/)).toBeInTheDocument();
    expect(within(result).getByText('Primera narración')).toBeInTheDocument();
    const input = calls.find((c) => c.cmd === 'submit_practice_attempt')?.args.input as { repeatsAttemptId: number; answer: { notes: string } };
    expect(input.repeatsAttemptId).toBe(5);
    expect(input.answer.notes).toBe('Segunda narración');
  });
});

describe('Portfolio', () => {
  it('lista tarjetas propias y producciones', async () => {
    mockIPC(() => [
      { kind: 'card', itemId: 3, title: 'Colas del súper', typeLabel: 'Observación', text: 'Siempre elijo la lenta', createdAt: '2026-12-09T10:00:00Z' },
      { kind: 'production', attemptId: 9, methodLabel: 'Generación de remates', prompt: 'Colas del súper', texts: ['uno', 'dos'], occurredAt: '2026-12-10T10:00:00Z' },
    ]);
    render(
      <Providers>
        <Portfolio domainId="humor" />
      </Providers>,
    );
    const list = await screen.findByRole('list', { name: 'Portafolio' });
    expect(within(list).getByText('Siempre elijo la lenta')).toBeInTheDocument();
    expect(within(list).getByText('Generación de remates')).toBeInTheDocument();
    expect(within(list).getByText('dos')).toBeInTheDocument();
  });
});
