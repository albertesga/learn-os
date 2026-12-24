import { z } from 'zod';
import { call } from './core';
import { evidenceStrengthSchema, interactionSchema } from './methodology';
import { attemptRecordSchema } from './practice';

export const FOCUS_ORIGINS = ['domain', 'topic', 'card', 'review_queue', 'objective', 'daily_plan'] as const;
export const originSchema = z.enum(FOCUS_ORIGINS);
export type FocusOrigin = z.infer<typeof originSchema>;
export const ORIGIN_LABELS: Record<FocusOrigin, string> = {
  domain: 'Dominio',
  topic: 'Tema',
  card: 'Tarjeta',
  review_queue: 'Cola de repaso',
  objective: 'Objetivo concreto',
  daily_plan: 'Plan diario',
};

/** The stored name of the study stage is "Input", a term of language teaching that says little elsewhere. */
const stageLabel = z.string().transform((l) => (l === 'Input' ? 'Material nuevo' : l));

export const stageStateSchema = z.enum(['pending', 'current', 'done', 'skipped']);
export type StageState = z.infer<typeof stageStateSchema>;

const offeredMethodSchema = z.object({
  key: z.string(),
  label: z.string(),
  description: z.string(),
  interaction: interactionSchema,
  evidenceStrength: evidenceStrengthSchema,
});
export type OfferedMethod = z.infer<typeof offeredMethodSchema>;

const setupStageSchema = z.object({
  key: z.string(),
  label: stageLabel,
  description: z.string(),
  weight: z.number().int(),
  offersMethods: z.boolean(),
  methods: z.array(offeredMethodSchema),
});
export type SetupStage = z.infer<typeof setupStageSchema>;

export const focusSetupSchema = z.object({
  domainId: z.string(),
  stages: z.array(setupStageSchema),
  presetMinutes: z.array(z.number().int()),
  minMinutes: z.number().int(),
  maxMinutes: z.number().int(),
  defaultMinutes: z.number().int(),
  dueCount: z.number().int(),
  newCount: z.number().int(),
  maxNewConcepts: z.number().int(),
});
export type FocusSetup = z.infer<typeof focusSetupSchema>;

export const dailyPlanSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('ready'),
    domainId: z.string(),
    domainName: z.string(),
    minutes: z.number().int(),
    stages: z.array(z.string()),
    reasons: z.array(z.string()),
    dueCount: z.number().int(),
    newCount: z.number().int(),
  }),
  z.object({ status: z.literal('unavailable'), reason: z.string() }),
]);
export type DailyPlan = z.infer<typeof dailyPlanSchema>;

const reviewQueueItemSchema = z.object({ id: z.number().int(), title: z.string(), typeLabel: z.string(), nextReviewAt: z.string() });
export type ReviewQueueItem = z.infer<typeof reviewQueueItemSchema>;

const planPreviewSchema = z.object({
  position: z.number().int(),
  stage: z.string(),
  methodKey: z.string().nullable(),
  minutes: z.number().int(),
  label: stageLabel,
  methodLabel: z.string().nullable(),
});
export type PlanPreviewStage = z.infer<typeof planPreviewSchema>;

const itemRefSchema = z.object({ id: z.number().int(), title: z.string(), typeLabel: z.string() });
export type ItemRef = z.infer<typeof itemRefSchema>;

export const focusResultsSchema = z.object({
  reviewsCompleted: z.number().int(),
  reviewsSuccess: z.number().int(),
  reviewsPartial: z.number().int(),
  reviewsFail: z.number().int(),
  delayedReviewsSuccess: z.number().int(),
  tasksCompleted: z.number().int(),
  productionsSuccess: z.number().int(),
  byDimension: z.array(
    z.object({
      key: z.string(),
      label: z.string(),
      attempts: z.number().int(),
      success: z.number().int(),
      partial: z.number().int(),
      fail: z.number().int(),
    }),
  ),
});
export type FocusResults = z.infer<typeof focusResultsSchema>;

const sessionStageSchema = z.object({
  position: z.number().int(),
  stage: z.string(),
  label: stageLabel,
  methodKey: z.string().nullable(),
  methodLabel: z.string().nullable(),
  plannedMinutes: z.number().int(),
  state: stageStateSchema,
  activeSeconds: z.number().int(),
});
export type SessionStage = z.infer<typeof sessionStageSchema>;

export const focusSessionSchema = z.object({
  id: z.number().int(),
  domainId: z.string(),
  domainName: z.string(),
  origin: originSchema,
  topicId: z.number().int().nullable(),
  topicName: z.string().nullable(),
  itemId: z.number().int().nullable(),
  itemTitle: z.string().nullable(),
  objective: z.string(),
  plannedMinutes: z.number().int(),
  status: z.enum(['active', 'paused', 'completed']),
  notes: z.string(),
  difficulties: z.string(),
  reflection: z.string(),
  confidence: z.number().int().nullable(),
  startedAt: z.string(),
  endedAt: z.string().nullable(),
  activeSeconds: z.number().int(),
  running: z.boolean(),
  computedAt: z.string(),
  currentPosition: z.number().int().nullable(),
  stages: z.array(sessionStageSchema),
  scopeCount: z.number().int(),
  attempts: z.array(attemptRecordSchema.extend({ stagePosition: z.number().int().nullable() })),
  studied: z.array(itemRefSchema),
  created: z.array(itemRefSchema),
  concepts: z.array(itemRefSchema),
  newConcepts: z.array(itemRefSchema),
  results: focusResultsSchema,
});
export type FocusSession = z.infer<typeof focusSessionSchema>;

export const focusSummarySchema = z.object({
  id: z.number().int(),
  domainId: z.string(),
  domainName: z.string(),
  origin: originSchema,
  topicName: z.string().nullable(),
  itemTitle: z.string().nullable(),
  objective: z.string(),
  status: z.enum(['active', 'paused', 'completed']),
  plannedMinutes: z.number().int(),
  activeSeconds: z.number().int(),
  startedAt: z.string(),
  endedAt: z.string().nullable(),
  stagesDone: z.number().int(),
  stagesTotal: z.number().int(),
  newConcepts: z.number().int(),
  confidence: z.number().int().nullable(),
  results: focusResultsSchema,
});
export type FocusSummary = z.infer<typeof focusSummarySchema>;

const scopeItemSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  typeLabel: z.string(),
  shortDefinition: z.string(),
  isNew: z.boolean(),
  studied: z.boolean(),
});
export type ScopeItem = z.infer<typeof scopeItemSchema>;
export const scopeItemsSchema = z.object({
  newItems: z.array(scopeItemSchema),
  newTotal: z.number().int(),
  maxNewConcepts: z.number().int(),
  otherItems: z.array(scopeItemSchema),
});
export type ScopeItems = z.infer<typeof scopeItemsSchema>;

export interface StageRequest {
  stage: string;
  methodKey?: string | null;
  minutes?: number | null;
}

export interface FocusStartInput {
  domainId: string;
  origin: FocusOrigin;
  topicId?: number | null;
  itemId?: number | null;
  objective?: string;
  plannedMinutes: number;
  stages: StageRequest[];
}

export type FocusEventKind = 'pause' | 'resume' | 'stage_start' | 'stage_complete' | 'stage_skip';

export const getFocusSetup = (domainId: string) => call('get_focus_setup', { domainId }, focusSetupSchema);
export const getFocusDailyPlan = () => call('get_focus_daily_plan', {}, dailyPlanSchema);
export const listReviewQueue = (domainId: string) => call('list_review_queue', { domainId }, z.array(reviewQueueItemSchema));
export const previewFocusPlan = (input: FocusStartInput) => call('preview_focus_plan', { input }, z.array(planPreviewSchema));
export const startFocusSession = (input: FocusStartInput) => call('start_focus_session', { input }, focusSessionSchema);
export const getOpenFocusSession = () => call('get_open_focus_session', {}, focusSessionSchema.nullable());
export const getFocusSession = (sessionId: number) => call('get_focus_session', { sessionId }, focusSessionSchema);
export const recordFocusEvent = (input: { sessionId: number; kind: FocusEventKind; position?: number | null }) =>
  call('record_focus_event', { input }, focusSessionSchema);
export const saveFocusNotes = (input: { sessionId: number; notes: string }) => call('save_focus_notes', { input }, z.null());
export const listFocusScopeItems = (sessionId: number) => call('list_focus_scope_items', { sessionId }, scopeItemsSchema);
export const markFocusItem = (input: { sessionId: number; itemId: number; role: 'studied' | 'created' }) =>
  call('mark_focus_item', { input }, z.null());
export const completeFocusSession = (input: { sessionId: number; difficulties: string; reflection: string; confidence: number | null }) =>
  call('complete_focus_session', { input }, focusSessionSchema);
export const listFocusSessions = (filter: { domainId?: string; limit?: number } = {}) =>
  call('list_focus_sessions', { filter }, z.array(focusSummarySchema));
