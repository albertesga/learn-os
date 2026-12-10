import { z } from 'zod';
import { call } from './core';

export const noteKindSchema = z.enum(['note', 'question', 'concept', 'verify']);
export type NoteKind = z.infer<typeof noteKindSchema>;
export const NOTE_KIND_LABELS: Record<NoteKind, string> = {
  note: 'Nota',
  question: 'Pregunta',
  concept: 'Concepto',
  verify: 'Por verificar',
};

export const outcomeSchema = z.enum(['correct', 'partial', 'wrong']);
export type Outcome = z.infer<typeof outcomeSchema>;
export const OUTCOME_LABELS: Record<Outcome, string> = {
  correct: 'Acerté',
  partial: 'Acerté en parte',
  wrong: 'No acerté',
};

export const recallLevelSchema = z.enum(['main', 'partial', 'none']);
export type RecallLevel = z.infer<typeof recallLevelSchema>;
export const RECALL_LABELS: Record<RecallLevel, string> = {
  main: 'Recordaba lo principal',
  partial: 'Recordaba una parte',
  none: 'No recordaba casi nada',
};

export const fieldDefSchema = z.object({
  key: z.string(),
  label: z.string(),
  kind: z.enum(['text', 'long_text', 'items']),
});
export type FieldDef = z.infer<typeof fieldDefSchema>;

export const activityTypeSchema = z.object({
  key: z.string(),
  domainId: z.string().nullable(),
  label: z.string(),
  instructions: z.string(),
  fields: z.array(fieldDefSchema),
  criteria: z.array(z.object({ key: z.string(), label: z.string() })),
  rubricLabel: z.string().nullable(),
  retrievalFirst: z.boolean(),
});
export type ActivityType = z.infer<typeof activityTypeSchema>;

export const setupSchema = z.object({
  domainId: z.string(),
  pauseIntervalMinutes: z.number().int().nullable(),
  minPauseMinutes: z.number().int(),
  maxPauseMinutes: z.number().int(),
  types: z.array(activityTypeSchema),
});
export type VideoSetup = z.infer<typeof setupSchema>;

export const videoNoteSchema = z.object({
  id: z.number().int(),
  sessionId: z.number().int().nullable(),
  seconds: z.number().int().nullable(),
  display: z.string(),
  kind: noteKindSchema,
  body: z.string(),
  verifiedAt: z.string().nullable(),
  createdAt: z.string(),
  archivedAt: z.string().nullable(),
});
export type VideoNote = z.infer<typeof videoNoteSchema>;

export const selfCheckSchema = z.object({
  criteria: z.array(z.string()).default([]),
  recall: recallLevelSchema.nullable().default(null),
});
export type SelfCheck = z.infer<typeof selfCheckSchema>;

export const videoActivitySchema = z.object({
  id: z.number().int(),
  sessionId: z.number().int(),
  typeKey: z.string(),
  label: z.string(),
  seconds: z.number().int().nullable(),
  windowStartSeconds: z.number().int().nullable(),
  response: z.record(z.string(), z.unknown()),
  selfCheck: selfCheckSchema.nullable(),
  outcome: outcomeSchema.nullable(),
  createdAt: z.string(),
});
export type VideoActivity = z.infer<typeof videoActivitySchema>;

export const videoSessionSchema = z.object({
  id: z.number().int(),
  sourceId: z.number().int(),
  sourceTitle: z.string(),
  domainId: z.string(),
  objective: z.string(),
  pauseIntervalMinutes: z.number().int().nullable(),
  activityKeys: z.array(z.string()),
  status: z.enum(['active', 'paused', 'completed']),
  positionSeconds: z.number().int(),
  lastPausePosition: z.number().int(),
  nextPauseAt: z.number().int().nullable(),
  startedAt: z.string(),
  endedAt: z.string().nullable(),
  activeSeconds: z.number().int(),
  running: z.boolean(),
  reflection: z.string(),
  notes: z.array(videoNoteSchema),
  activities: z.array(videoActivitySchema),
  markCount: z.number().int(),
});
export type VideoSession = z.infer<typeof videoSessionSchema>;

export const promptSchema = z.object({
  activity: activityTypeSchema,
  windowStart: z.number().int(),
  position: z.number().int(),
});
export type VideoPrompt = z.infer<typeof promptSchema>;

export const revealSchema = z.object({
  windowStart: z.number().int(),
  windowEnd: z.number().int(),
  notes: z.array(videoNoteSchema),
  marks: z.array(z.object({ seconds: z.number().int(), display: z.string(), label: z.string(), notes: z.string() })),
  segments: z.array(z.object({ display: z.string(), speaker: z.string(), text: z.string() })),
  noTranscript: z.boolean(),
});
export type Reveal = z.infer<typeof revealSchema>;

export const activityResultSchema = z.object({ activity: videoActivitySchema, reveal: revealSchema.nullable() });
export type ActivityResult = z.infer<typeof activityResultSchema>;

export interface StartVideoSessionInput {
  sourceId: number;
  domainId: string;
  objective: string;
  /** null = continuous viewing. */
  pauseIntervalMinutes: number | null;
  activityKeys: string[];
}

export interface VideoNoteInput {
  at: string;
  kind: NoteKind;
  body: string;
}

export const getVideoSetup = (domainId: string) => call('get_video_setup', { domainId }, setupSchema);
export const startVideoSession = (input: StartVideoSessionInput) => call('start_video_session', { input }, videoSessionSchema);
export const getOpenVideoSession = () => call('get_open_video_session', {}, videoSessionSchema.nullable());
export const getVideoSession = (id: number) => call('get_video_session', { id }, videoSessionSchema);
export const videoSessionEvent = (id: number, event: 'pause' | 'resume', position: number) =>
  call('video_session_event', { id, event, position }, videoSessionSchema);
export const touchVideoSession = (id: number, position: number) => call('touch_video_session', { id, position }, z.null());
export const setVideoPauseMode = (id: number, interval: number | null, activityKeys: string[] | null, position: number) =>
  call('set_video_pause_mode', { id, interval, activityKeys, position }, videoSessionSchema);
export const nextVideoPrompt = (id: number, position: number) => call('next_video_prompt', { id, position }, promptSchema.nullable());
export const resolveVideoPrompt = (id: number, position: number, action: 'skip' | 'snooze') =>
  call('resolve_video_prompt', { id, position, action }, videoSessionSchema);
export const addVideoNote = (id: number, input: VideoNoteInput) => call('add_video_note', { id, input }, videoSessionSchema);
export const setVideoNoteArchived = (noteId: number, archived: boolean) =>
  call('set_video_note_archived', { noteId, archived }, videoSessionSchema);
export const recordVideoActivity = (input: {
  sessionId: number;
  typeKey: string;
  seconds: number;
  windowStart?: number;
  response: Record<string, unknown>;
  fromPrompt: boolean;
}) => call('record_video_activity', { input }, activityResultSchema);
export const saveActivitySelfCheck = (activityId: number, check: { criteria: string[]; recall: RecallLevel | null }) =>
  call('save_activity_self_check', { activityId, check }, videoActivitySchema);
export const setPredictionOutcome = (activityId: number, outcome: Outcome) =>
  call('set_prediction_outcome', { activityId, outcome }, videoActivitySchema);
export const finishVideoSession = (id: number, reflection: string, position: number | null) =>
  call('finish_video_session', { id, reflection, position }, videoSessionSchema);
