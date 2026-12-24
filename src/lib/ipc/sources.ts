import { z } from 'zod';
import { call } from './core';
import { itemDetailSchema, itemInputSchema, sourceInputSchema, sourceKindSchema, type ItemInput, type SourceKind } from './knowledge';

export const mediaKindSchema = z.enum(['', 'youtube', 'documentary', 'lecture', 'talk', 'other']);
export type MediaKind = z.infer<typeof mediaKindSchema>;
export const MEDIA_KIND_LABELS: Record<MediaKind, string> = {
  '': 'Sin especificar',
  youtube: 'YouTube',
  documentary: 'Documental',
  lecture: 'Conferencia o clase',
  talk: 'Charla',
  other: 'Otro',
};

export const attachmentKindSchema = z.enum(['transcript', 'notes', 'outline', 'other']);
export type AttachmentKind = z.infer<typeof attachmentKindSchema>;
export const ATTACHMENT_KIND_LABELS: Record<AttachmentKind, string> = {
  transcript: 'Transcripción',
  notes: 'Apuntes',
  outline: 'Índice',
  other: 'Otro',
};

export const attachmentOriginSchema = z.enum(['user_provided', 'lawful_source', 'official_api']);
export type AttachmentOrigin = z.infer<typeof attachmentOriginSchema>;
export const ATTACHMENT_ORIGIN_LABELS: Record<AttachmentOrigin, string> = {
  user_provided: 'Aportado por mí',
  lawful_source: 'Fuente lícita accesible',
  official_api: 'API o integración oficial',
};

export const learningSourceInputSchema = sourceInputSchema.extend({
  mediaKind: mediaKindSchema,
  summary: z.string(),
  mainConcepts: z.array(z.string()),
  personalNotes: z.string(),
});
export type LearningSourceInput = z.infer<typeof learningSourceInputSchema>;

export const learningSourceSchema = learningSourceInputSchema.extend({
  id: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string().nullable(),
  archivedAt: z.string().nullable(),
});
export type LearningSource = z.infer<typeof learningSourceSchema>;

export const sourceSummarySchema = learningSourceSchema.extend({
  cardCount: z.number().int(),
  excerptCount: z.number().int(),
  timestampCount: z.number().int(),
  attachmentCount: z.number().int(),
});
export type SourceSummary = z.infer<typeof sourceSummarySchema>;

export const excerptSchema = z.object({
  id: z.number().int(),
  text: z.string(),
  chapter: z.string(),
  page: z.string(),
  notes: z.string(),
  createdAt: z.string(),
  archivedAt: z.string().nullable(),
  /** Video excerpts selected from a transcript: time range and the transcript they come from. */
  startSeconds: z.number().int().nullable().default(null),
  endSeconds: z.number().int().nullable().default(null),
  attachmentId: z.number().int().nullable().default(null),
});
export type Excerpt = z.infer<typeof excerptSchema>;

export const videoTimestampSchema = z.object({
  id: z.number().int(),
  seconds: z.number().int(),
  display: z.string(),
  label: z.string(),
  notes: z.string(),
  createdAt: z.string(),
  archivedAt: z.string().nullable(),
});
export type VideoTimestamp = z.infer<typeof videoTimestampSchema>;

export const attachmentSchema = z.object({
  id: z.number().int(),
  kind: attachmentKindSchema,
  title: z.string(),
  body: z.string(),
  origin: attachmentOriginSchema,
  originUrl: z.string(),
  createdAt: z.string(),
  archivedAt: z.string().nullable(),
});
export type Attachment = z.infer<typeof attachmentSchema>;

export const linkedItemSchema = z.object({
  citationId: z.number().int(),
  itemId: z.number().int(),
  title: z.string(),
  domainId: z.string(),
  cardTypeLabel: z.string(),
  excerptId: z.number().int().nullable(),
  timestampId: z.number().int().nullable(),
  page: z.string(),
  timestampSeconds: z.number().int().nullable(),
  createdAt: z.string(),
  removedAt: z.string().nullable(),
});
export type LinkedItem = z.infer<typeof linkedItemSchema>;

export const sourceDetailSchema = z.object({
  source: learningSourceSchema,
  excerpts: z.array(excerptSchema),
  timestamps: z.array(videoTimestampSchema),
  attachments: z.array(attachmentSchema),
  linkedItems: z.array(linkedItemSchema),
  missingTranscript: z.boolean(),
  supportsSeek: z.boolean(),
});
export type SourceDetail = z.infer<typeof sourceDetailSchema>;

export interface SourceFilter {
  query?: string;
  kind?: SourceKind | null;
  /** `bundled`: came with the cards of the path and the user added nothing to it. `own`: the rest. */
  scope?: 'own' | 'bundled' | null;
  includeArchived?: boolean;
  limit?: number;
  offset?: number;
}

export interface ExcerptInput {
  text: string;
  chapter: string;
  page: string;
  notes: string;
}

export interface TimestampInput {
  at: string;
  label: string;
  notes: string;
}

export interface AttachmentInput {
  kind: AttachmentKind;
  title: string;
  body: string;
  origin: AttachmentOrigin;
  originUrl: string;
}

export interface LinkInput {
  sourceId: number;
  itemId: number;
  excerptId?: number | null;
  timestampId?: number | null;
  page?: string;
  notes?: string;
}

export type SourcePart = 'excerpt' | 'timestamp' | 'attachment';

export function emptyLearningSource(kind: SourceKind = 'book'): LearningSourceInput {
  return {
    kind: sourceKindSchema.parse(kind),
    title: '',
    author: '',
    url: '',
    publisher: '',
    publishedOn: '',
    reliabilityNotes: '',
    mediaKind: '',
    summary: '',
    mainConcepts: [],
    personalNotes: '',
  };
}

export const listLearningSources = (filter: SourceFilter = {}) =>
  call('list_learning_sources', { filter }, z.array(sourceSummarySchema));
export const getLearningSource = (id: number) => call('get_learning_source', { id }, sourceDetailSchema);
export const createLearningSource = (input: LearningSourceInput) =>
  call('create_learning_source', { input }, sourceDetailSchema);
export const updateLearningSource = (id: number, input: LearningSourceInput) =>
  call('update_learning_source', { id, input }, sourceDetailSchema);
export const setSourceArchived = (id: number, archived: boolean) =>
  call('set_source_archived', { id, archived }, sourceDetailSchema);
export const addSourceExcerpt = (sourceId: number, input: ExcerptInput) =>
  call('add_source_excerpt', { sourceId, input }, sourceDetailSchema);
export const addVideoTimestamp = (sourceId: number, input: TimestampInput) =>
  call('add_video_timestamp', { sourceId, input }, sourceDetailSchema);
export const addSourceAttachment = (sourceId: number, input: AttachmentInput) =>
  call('add_source_attachment', { sourceId, input }, sourceDetailSchema);
export const setSourcePartArchived = (part: SourcePart, id: number, archived: boolean) =>
  call('set_source_part_archived', { part, id, archived }, sourceDetailSchema);
export const linkSourceToItem = (input: LinkInput) => call('link_source_to_item', { input }, sourceDetailSchema);
export const openSourceUrl = (sourceId: number, timestampId?: number | null) =>
  call('open_source_url', { sourceId, timestampId: timestampId ?? null }, z.object({ seekHint: z.string().nullable() }));

// ---------- card extraction ----------

export const candidateSchema = z.object({
  id: z.number().int(),
  sourceId: z.number().int(),
  originKind: z.enum(['concept', 'excerpt', 'timestamp', 'manual']),
  excerptId: z.number().int().nullable(),
  timestampId: z.number().int().nullable(),
  originLabel: z.string(),
  title: z.string(),
  body: z.string(),
  status: z.enum(['pending', 'approved', 'rejected']),
  itemId: z.number().int().nullable(),
  itemTitle: z.string().nullable(),
  createdAt: z.string(),
  decidedAt: z.string().nullable(),
  /** Suggestions that prefill the card editor (video consolidation). */
  suggestedDomainId: z.string().nullable().default(null),
  suggestedTypeKey: z.string().nullable().default(null),
  videoSessionId: z.number().int().nullable().default(null),
});
export type Candidate = z.infer<typeof candidateSchema>;

export const generateResultSchema = z.object({
  created: z.number().int(),
  missing: z.array(z.string()),
  candidates: z.array(candidateSchema),
});

export interface ManualCandidateInput {
  sourceId: number;
  title: string;
  excerptId?: number | null;
  timestampId?: number | null;
}

export const generateCandidates = (sourceId: number) => call('generate_candidates', { sourceId }, generateResultSchema);
export const listCandidates = (sourceId: number) => call('list_candidates', { sourceId }, z.array(candidateSchema));
export const addManualCandidate = (input: ManualCandidateInput) => call('add_manual_candidate', { input }, candidateSchema);
export const prepareCardFromCandidate = (candidateId: number, domainId: string, cardTypeId: number) =>
  call('prepare_card_from_candidate', { candidateId, domainId, cardTypeId }, itemInputSchema);
export const approveCandidate = (candidateId: number, input: ItemInput) =>
  call('approve_candidate', { candidateId, input }, itemDetailSchema);
export const setCandidateRejected = (candidateId: number, rejected: boolean) =>
  call('set_candidate_rejected', { candidateId, rejected }, candidateSchema);
