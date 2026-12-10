import { z } from 'zod';
import { call } from './core';
import { candidateSchema } from './sources';
import { videoNoteSchema, videoSessionSchema } from './videoSessions';

export const followUpSchema = z.object({
  id: z.number().int(),
  sessionId: z.number().int(),
  dueOn: z.string(),
  doneAt: z.string().nullable(),
});
export type FollowUp = z.infer<typeof followUpSchema>;

export const consolidationSchema = z.object({
  session: videoSessionSchema,
  mainConcepts: z.array(z.string()),
  conceptProposals: z.array(z.object({ text: z.string(), confirmed: z.boolean() })),
  questions: z.array(videoNoteSchema),
  verifyNotes: z.array(videoNoteSchema),
  sourceChecks: z.array(z.string()),
  candidates: z.array(candidateSchema),
  followUps: z.array(followUpSchema),
});
export type Consolidation = z.infer<typeof consolidationSchema>;

export const dueFollowUpSchema = z.object({
  id: z.number().int(),
  sessionId: z.number().int(),
  sourceId: z.number().int(),
  sourceTitle: z.string(),
  domainId: z.string(),
  dueOn: z.string(),
  overdue: z.boolean(),
});
export type DueFollowUp = z.infer<typeof dueFollowUpSchema>;

export const followUpQuestionsSchema = z.object({
  followUp: dueFollowUpSchema,
  questions: z.array(videoNoteSchema),
  concepts: z.array(z.string()),
});
export type FollowUpQuestions = z.infer<typeof followUpQuestionsSchema>;

export const followUpResultSchema = z.object({
  followUp: followUpSchema,
  notes: z.array(videoNoteSchema),
  cards: z.array(z.object({ itemId: z.number().int(), title: z.string(), domainId: z.string() })),
});
export type FollowUpResult = z.infer<typeof followUpResultSchema>;

export const historyRowSchema = z.object({
  id: z.number().int(),
  sourceId: z.number().int(),
  sourceTitle: z.string(),
  domainId: z.string(),
  status: z.string(),
  startedAt: z.string(),
  endedAt: z.string().nullable(),
  activeSeconds: z.number().int(),
  noteCount: z.number().int(),
  activityCount: z.number().int(),
  cardCount: z.number().int(),
});
export type HistoryRow = z.infer<typeof historyRowSchema>;

export const pendingVerificationSchema = z.object({ note: videoNoteSchema, sourceTitle: z.string() });
export type PendingVerification = z.infer<typeof pendingVerificationSchema>;

export type FollowUpWhen = { inDays: 1 | 3 | 7 } | { date: string };

export const getVideoConsolidation = (sessionId: number) =>
  call('get_video_consolidation', { sessionId }, consolidationSchema);
export const confirmVideoConcepts = (sessionId: number, concepts: string[]) =>
  call('confirm_video_concepts', { sessionId, concepts }, consolidationSchema);
export const generateVideoCandidates = (sessionId: number) =>
  call('generate_video_candidates', { sessionId }, consolidationSchema);
export const verifyVideoNote = (noteId: number) => call('verify_video_note', { noteId }, videoNoteSchema);
export const listPendingVerification = () => call('list_pending_verification', {}, z.array(pendingVerificationSchema));
export const scheduleVideoFollowUp = (sessionId: number, when: FollowUpWhen) =>
  call('schedule_video_follow_up', { input: { sessionId, ...when } }, consolidationSchema);
export const listDueVideoFollowUps = () => call('list_due_video_follow_ups', {}, z.array(dueFollowUpSchema));
export const getVideoFollowUp = (id: number) => call('get_video_follow_up', { id }, followUpQuestionsSchema);
export const completeVideoFollowUp = (id: number, answers: { noteId: number; answer: string }[]) =>
  call('complete_video_follow_up', { id, answers }, followUpResultSchema);
export const listVideoSessions = (sourceId?: number) =>
  call('list_video_sessions', { sourceId: sourceId ?? null }, z.array(historyRowSchema));
