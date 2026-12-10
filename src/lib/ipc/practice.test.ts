import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { afterEach, describe, expect, it } from 'vitest';
import { attemptRecord, recallExercise, recallFeedback } from '@/test/fakePractice';
import { emptyAnswer, generateExercise, revealExerciseFeedback, submitPracticeAttempt } from './practice';

afterEach(() => clearMocks());

describe('practice IPC', () => {
  it('genera un ejercicio sin respuesta en la carga', async () => {
    mockIPC(() => ({ ...recallExercise(), answer: 'casualidad afortunada' }));
    const g = await generateExercise({ domainId: 'english', methodKey: 'en_meaning_recall' });
    expect(g.status).toBe('ready');
    expect(g).not.toHaveProperty('answer');
  });

  it('acepta el estado de datos insuficientes', async () => {
    mockIPC(() => ({ status: 'insufficient', reason: 'Necesitas al menos 3 eventos fechados.' }));
    const g = await generateExercise({ domainId: 'history', methodKey: 'hi_timeline' });
    expect(g).toEqual({ status: 'insufficient', reason: 'Necesitas al menos 3 eventos fechados.' });
  });

  it('envía el intento con semilla e ítems y valida el resultado', async () => {
    const calls: { cmd: string; args: unknown }[] = [];
    mockIPC((cmd, args) => {
      calls.push({ cmd, args });
      if (cmd === 'reveal_exercise_feedback') return recallFeedback();
      return { attempt: attemptRecord(), feedback: recallFeedback(), previous: null, daysSincePrevious: null, createdItemId: null };
    });
    const fb = await revealExerciseFeedback({ domainId: 'english', methodKey: 'en_meaning_recall', itemIds: [7], seed: 42 });
    expect(fb.answer).toBe('casualidad afortunada');
    const r = await submitPracticeAttempt({
      domainId: 'english',
      methodKey: 'en_meaning_recall',
      itemIds: [7],
      seed: 42,
      answer: { ...emptyAnswer(), selfOutcome: 'success' },
      durationSeconds: 12,
      repeatsAttemptId: null,
    });
    expect(r.attempt.outcome).toBe('success');
    expect(calls[1]).toMatchObject({ cmd: 'submit_practice_attempt', args: { input: { seed: 42, itemIds: [7] } } });
  });

  it('rechaza un resultado desconocido', async () => {
    mockIPC(() => ({ attempt: attemptRecord({ outcome: 'great' as never }), feedback: recallFeedback(), previous: null, daysSincePrevious: null, createdItemId: null }));
    await expect(
      submitPracticeAttempt({ domainId: 'english', methodKey: 'x', itemIds: [], seed: 1, answer: emptyAnswer(), durationSeconds: null, repeatsAttemptId: null }),
    ).rejects.toMatchObject({ kind: 'internal' });
  });
});
