import { z } from 'zod';
import { call } from './core';
import { knowledgeStateSchema, retrievalPromptSchema } from './retrieval';

export const RATINGS = [1, 2, 3, 4] as const;
export type RatingValue = (typeof RATINGS)[number];
export const RATING_LABELS: Record<RatingValue, string> = { 1: 'Otra vez', 2: 'Difícil', 3: 'Bien', 4: 'Fácil' };

export const deferReasonSchema = z.enum(['limit_reviews', 'limit_minutes', 'new_card_first_day', 'limit_new', 'backlog']);

export const windowSchema = z.object({ start: z.string(), end: z.string() });

export const reviewSettingsSchema = z.object({
  maxReviewsPerDay: z.number().int(),
  maxMinutesPerDay: z.number().int(),
  newPerDay: z.number().int(),
  windows: z.array(windowSchema),
  desiredRetention: z.number(),
  maxIntervalDays: z.number().int(),
  relearnMinutes: z.number().int(),
  defaultSecondsPerReview: z.number().int(),
  domainPriority: z.record(z.string(), z.number().int()),
  utcOffsetMinutes: z.number().int(),
});
export type ReviewSettings = z.infer<typeof reviewSettingsSchema>;

const queueItemSchema = z.object({
  prompt: retrievalPromptSchema,
  itemTitle: z.string(),
  domainId: z.string(),
  isNew: z.boolean(),
  dueAt: z.string().nullable(),
  overdueRatio: z.number(),
  modelRetrievability: z.number().nullable(),
});
export type QueueItem = z.infer<typeof queueItemSchema>;

const deferredItemSchema = z.object({
  promptId: z.number().int(),
  itemId: z.number().int(),
  itemTitle: z.string(),
  prompt: z.string(),
  isNew: z.boolean(),
  reason: deferReasonSchema,
  reasonLabel: z.string(),
});

const reviewQueueSchema = z.object({
  items: z.array(queueItemSchema),
  deferred: z.array(deferredItemSchema),
  deferredCounts: z.array(z.object({ reason: deferReasonSchema, label: z.string(), count: z.number().int() })),
  postponed: z.array(
    z.object({
      promptId: z.number().int(),
      itemId: z.number().int(),
      itemTitle: z.string(),
      prompt: z.string(),
      until: z.string(),
      kind: z.string(),
    }),
  ),
  dueTotal: z.number().int(),
  newAvailable: z.number().int(),
  newPaused: z.boolean(),
  remainingReviews: z.number().int(),
  remainingMinutes: z.number().int(),
  catchUpDays: z.number().int().nullable(),
  doneToday: z.object({ reviews: z.number().int(), newIntroduced: z.number().int(), minutes: z.number().int() }),
  window: z.object({
    inside: z.boolean(),
    hasWindows: z.boolean(),
    nextStart: z.tuple([z.number().int(), z.string()]).nullable(),
  }),
  explanation: z.string().nullable(),
  settings: reviewSettingsSchema,
});
export type ReviewQueue = z.infer<typeof reviewQueueSchema>;

const reviewResultSchema = z.object({
  reviewId: z.number().int(),
  rating: z.number().int(),
  outcome: z.string(),
  phase: z.string(),
  nextDueAt: z.string(),
  intervalDays: z.number(),
  intervalLabel: z.string(),
});
export type ReviewResult = z.infer<typeof reviewResultSchema>;

const intervalPreviewSchema = z.object({
  rating: z.number().int(),
  label: z.string(),
  dueAt: z.string(),
  intervalDays: z.number(),
  intervalLabel: z.string(),
});
export type IntervalPreview = z.infer<typeof intervalPreviewSchema>;

const logEntrySchema = z.object({
  id: z.number().int(),
  attemptNo: z.number().int(),
  rating: z.number().int(),
  ratingLabel: z.string(),
  outcome: z.string(),
  reviewedAt: z.string(),
  durationSeconds: z.number().int().nullable(),
  elapsedDays: z.number().nullable(),
  intervalDays: z.number(),
  nextDueAt: z.string(),
  memoryDifficulty: z.number().nullable(),
  perceivedDifficulty: z.number().int().nullable(),
  feedback: z.string(),
  answerText: z.string(),
  origin: z.string(),
  correctsReviewId: z.number().int().nullable(),
  superseded: z.boolean(),
  algorithm: z.string(),
});
export type ReviewLogEntry = z.infer<typeof logEntrySchema>;

const policySchema = z.object({
  domainId: z.string().nullable(),
  cardTypeKey: z.string().nullable(),
  requiredStates: z.array(knowledgeStateSchema),
  longIntervalDays: z.number().int(),
  needsApplication: z.boolean(),
});
export type ConsolidationPolicy = z.infer<typeof policySchema>;

const promptMemorySchema = z.object({
  prompt: retrievalPromptSchema,
  phase: z.string().nullable(),
  reps: z.number().int(),
  lapses: z.number().int(),
  lastReviewedAt: z.string().nullable(),
  lastRating: z.number().int().nullable(),
  lastRatingLabel: z.string().nullable(),
  intervalDays: z.number().nullable(),
  dueAt: z.string().nullable(),
  modelRetrievability: z.number().nullable(),
});
export type PromptMemory = z.infer<typeof promptMemorySchema>;

const cardMemorySchema = z.object({
  prompts: z.array(promptMemorySchema),
  milestones: z.array(z.object({ key: z.string(), label: z.string(), reached: z.boolean() })),
  priority: z.number().int(),
  policy: policySchema,
  note: z.string(),
});
export type CardMemory = z.infer<typeof cardMemorySchema>;

export interface ReviewInput {
  promptId: number;
  rating: RatingValue;
  shownAt?: string;
  answerText?: string;
  feedback?: string;
  perceivedDifficulty?: number;
  origin?: 'review' | 'focus';
  focusSessionId?: number;
  utcOffsetMinutes?: number;
}

export interface PostponeInput {
  scope: 'prompt' | 'card' | 'today';
  id?: number;
  domainId?: string;
  days?: number;
  until?: string;
  utcOffsetMinutes?: number;
}

/** Offset of the local zone (minutes east of UTC), remembered by the backend for local-day maths. */
export const localOffsetMinutes = () => -new Date().getTimezoneOffset();

export const getReviewQueue = (domainId?: string | null) =>
  call('get_review_queue', { domainId: domainId ?? null, utcOffsetMinutes: localOffsetMinutes() }, reviewQueueSchema);
export const recordReview = (input: ReviewInput) =>
  call('record_review', { input: { utcOffsetMinutes: localOffsetMinutes(), ...input } }, reviewResultSchema);
export const previewReviewIntervals = (promptId: number) =>
  call('preview_review_intervals', { promptId }, z.array(intervalPreviewSchema));
export const correctReview = (reviewId: number, rating: RatingValue) =>
  call('correct_review', { reviewId, rating }, reviewResultSchema);
export const postponeReviews = (input: PostponeInput) =>
  call('postpone_reviews', { input: { utcOffsetMinutes: localOffsetMinutes(), ...input } }, z.object({ postponed: z.number().int(), until: z.string() }));
export const setCardReviewDate = (itemId: number, date: string) =>
  call('set_card_review_date', { itemId, date, utcOffsetMinutes: localOffsetMinutes() }, z.null());
export const setCardReviewPriority = (itemId: number, priority: 0 | 1 | 2) =>
  call('set_card_review_priority', { itemId, priority }, z.null());
export const getPromptHistory = (promptId: number) => call('get_prompt_history', { promptId }, z.array(logEntrySchema));
export const getCardMemory = (itemId: number) => call('get_card_memory', { itemId }, cardMemorySchema);
export const getReviewSettings = () => call('get_review_settings', {}, reviewSettingsSchema);
export const updateReviewSettings = (settings: ReviewSettings) =>
  call('update_review_settings', { settings }, reviewSettingsSchema);
export const listConsolidationPolicies = () => call('list_consolidation_policies', {}, z.array(policySchema));
export const updateConsolidationPolicy = (policy: ConsolidationPolicy) =>
  call('update_consolidation_policy', { policy }, policySchema);

