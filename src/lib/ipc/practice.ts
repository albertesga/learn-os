import { z } from 'zod';
import { call } from './core';
import { interactionSchema } from './methodology';

export const outcomeSchema = z.enum(['success', 'partial', 'fail']);
export type Outcome = z.infer<typeof outcomeSchema>;
export const OUTCOME_LABELS: Record<Outcome, string> = { success: 'Acierto', partial: 'Parcial', fail: 'Fallo' };

const exerciseItemSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  typeLabel: z.string(),
  summary: z.string(),
  isInterpretation: z.boolean(),
  competingInterpretations: z.array(z.string()),
  dateFlag: z.enum(['approximate', 'uncertain', 'disputed']).nullable(),
});
export type ExerciseItem = z.infer<typeof exerciseItemSchema>;

export const exerciseSchema = z.object({
  methodKey: z.string(),
  interaction: interactionSchema,
  seed: z.number().int(),
  itemIds: z.array(z.number().int()),
  items: z.array(exerciseItemSchema),
  prompt: z.string(),
  instructions: z.string(),
  options: z.array(z.string()),
  fields: z.array(z.object({ key: z.string(), label: z.string(), kind: z.enum(['text', 'long_text', 'list']) })),
  minResponses: z.number().int().nullable(),
  responseLabel: z.string().nullable(),
  seconds: z.number().int().nullable(),
  repeatable: z.boolean(),
  repeatAfterDays: z.number().int().nullable(),
});
export type Exercise = z.infer<typeof exerciseSchema>;

export const generatedSchema = z.discriminatedUnion('status', [
  exerciseSchema.extend({ status: z.literal('ready') }),
  z.object({ status: z.literal('insufficient'), reason: z.string() }),
]);
export type Generated = z.infer<typeof generatedSchema>;

export const attemptAnswerSchema = z.object({
  text: z.string(),
  selfOutcome: outcomeSchema.nullable(),
  choice: z.string().nullable(),
  order: z.array(z.number().int()),
  fields: z.record(z.string(), z.union([z.string(), z.array(z.string())])),
  responses: z.array(z.string()),
  rubric: z.record(z.string(), z.boolean()),
  notes: z.string(),
});
export type AttemptAnswer = z.infer<typeof attemptAnswerSchema>;

export function emptyAnswer(): AttemptAnswer {
  return { text: '', selfOutcome: null, choice: null, order: [], fields: {}, responses: [], rubric: {}, notes: '' };
}

export const attemptRecordSchema = z.object({
  id: z.number().int(),
  methodKey: z.string(),
  methodLabel: z.string(),
  domainId: z.string(),
  itemIds: z.array(z.number().int()),
  prompt: z.string(),
  answer: attemptAnswerSchema,
  outcome: outcomeSchema.nullable(),
  dimensionKey: z.string(),
  isDelayed: z.boolean().nullable(),
  responseCount: z.number().int(),
  durationSeconds: z.number().int().nullable(),
  repeatsAttemptId: z.number().int().nullable(),
  occurredAt: z.string(),
});
export type AttemptRecord = z.infer<typeof attemptRecordSchema>;

export const feedbackSchema = z.object({
  answer: z.string().nullable(),
  correctOption: z.string().nullable(),
  correctOrder: z.array(z.object({ id: z.number().int(), title: z.string(), date: z.string() })),
  model: z.array(z.object({ itemId: z.number().int(), label: z.string(), value: z.string() })),
  examples: z.array(z.string()),
});
export type Feedback = z.infer<typeof feedbackSchema>;

export const attemptResultSchema = z.object({
  attempt: attemptRecordSchema,
  feedback: feedbackSchema,
  previous: attemptRecordSchema.nullable(),
  daysSincePrevious: z.number().int().nullable(),
  createdItemId: z.number().int().nullable(),
});
export type AttemptResult = z.infer<typeof attemptResultSchema>;

const split = z.object({ total: z.number().int(), success: z.number().int() });
export const dimensionSummarySchema = z.object({
  key: z.string(),
  label: z.string(),
  description: z.string(),
  attempts: z.number().int(),
  success: z.number().int(),
  partial: z.number().int(),
  fail: z.number().int(),
  immediate: split,
  delayed: split,
  lastAt: z.string().nullable(),
});
export type DimensionSummary = z.infer<typeof dimensionSummarySchema>;

export const portfolioEntrySchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('card'), itemId: z.number().int(), title: z.string(), typeLabel: z.string(), text: z.string(), createdAt: z.string() }),
  z.object({
    kind: z.literal('production'),
    attemptId: z.number().int(),
    methodLabel: z.string(),
    prompt: z.string(),
    texts: z.array(z.string()),
    occurredAt: z.string(),
  }),
]);
export type PortfolioEntry = z.infer<typeof portfolioEntrySchema>;

export interface GenerateInput {
  domainId: string;
  methodKey: string;
  itemIds?: number[];
  seed?: number;
  /** Picks the main cards within this Focus session's scope. */
  focusSessionId?: number;
}

export function generateExercise(input: GenerateInput): Promise<Generated> {
  return call('generate_exercise', { input }, generatedSchema);
}

export interface AttemptInput {
  domainId: string;
  methodKey: string;
  itemIds: number[];
  seed: number;
  answer: AttemptAnswer;
  durationSeconds: number | null;
  repeatsAttemptId: number | null;
  /** Links the attempt to a running Focus session and its stage. */
  focusSessionId?: number;
  stagePosition?: number;
}

export function submitPracticeAttempt(input: AttemptInput): Promise<AttemptResult> {
  return call('submit_practice_attempt', { input }, attemptResultSchema);
}

export interface AttemptFilter {
  domainId?: string;
  methodKey?: string;
  itemId?: number;
  limit?: number;
}

export function listPracticeAttempts(filter: AttemptFilter = {}): Promise<AttemptRecord[]> {
  return call('list_practice_attempts', { filter }, z.array(attemptRecordSchema));
}

export function getCapabilitySummary(domainId: string): Promise<DimensionSummary[]> {
  return call('get_capability_summary', { domainId }, z.array(dimensionSummarySchema));
}

export function listPortfolio(domainId: string): Promise<PortfolioEntry[]> {
  return call('list_portfolio', { domainId }, z.array(portfolioEntrySchema));
}

export interface RevealInput {
  domainId: string;
  methodKey: string;
  itemIds: number[];
  seed: number;
}

/** Shows the answer/model without saving. Call it only after the user has attempted. */
export function revealExerciseFeedback(input: RevealInput): Promise<Feedback> {
  return call('reveal_exercise_feedback', { input }, feedbackSchema);
}
