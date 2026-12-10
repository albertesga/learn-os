import type { AttemptRecord, DimensionSummary, Exercise, Feedback } from '@/lib/ipc/practice';

export function recallExercise(over: Partial<Exercise> = {}): Exercise & { status: 'ready' } {
  return {
    status: 'ready',
    methodKey: 'en_meaning_recall',
    interaction: 'recall',
    seed: 42,
    itemIds: [7],
    items: [],
    prompt: 'serendipity',
    instructions: '¿Qué significa?',
    options: [],
    fields: [],
    minResponses: null,
    responseLabel: null,
    seconds: null,
    repeatable: false,
    repeatAfterDays: null,
    ...over,
  };
}

export function recallFeedback(): Feedback {
  return { answer: 'casualidad afortunada', correctOption: null, correctOrder: [], model: [], examples: ['It was pure serendipity.'] };
}

export function attemptRecord(over: Partial<AttemptRecord> = {}): AttemptRecord {
  return {
    id: 1,
    methodKey: 'en_meaning_recall',
    methodLabel: 'Recuperación de significado (inglés → español)',
    domainId: 'english',
    itemIds: [7],
    prompt: 'serendipity',
    answer: { text: '', selfOutcome: null, choice: null, order: [], fields: {}, responses: [], rubric: {}, notes: '' },
    outcome: 'success',
    dimensionKey: 'en_receptive',
    isDelayed: false,
    responseCount: 0,
    durationSeconds: 12,
    repeatsAttemptId: null,
    occurredAt: '2026-12-10T10:00:00Z',
    ...over,
  };
}

export function dimension(over: Partial<DimensionSummary> & Pick<DimensionSummary, 'key' | 'label'>): DimensionSummary {
  return {
    description: '',
    attempts: 0,
    success: 0,
    partial: 0,
    fail: 0,
    immediate: { total: 0, success: 0 },
    delayed: { total: 0, success: 0 },
    lastAt: null,
    ...over,
  };
}
