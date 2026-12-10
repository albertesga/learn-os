import { z } from 'zod';
import { call } from './core';

export const STATUSES = [
  'captured',
  'needs_organization',
  'understanding',
  'practiced',
  'retrieved',
  'applied',
  'consolidating',
  'consolidated',
] as const;
export const statusSchema = z.enum(STATUSES);
export type KnowledgeStatus = z.infer<typeof statusSchema>;

export const STATUS_LABELS: Record<KnowledgeStatus, string> = {
  captured: 'Capturado',
  needs_organization: 'Necesita organización',
  understanding: 'En comprensión',
  practiced: 'Practicado',
  retrieved: 'Recuperado',
  applied: 'Aplicado',
  consolidating: 'Consolidando',
  consolidated: 'Consolidado',
};

export const fieldKindSchema = z.enum(['text', 'long_text', 'list', 'url', 'historical_date', 'rating', 'choice']);
export type FieldKind = z.infer<typeof fieldKindSchema>;

export const fieldDefSchema = z.object({
  key: z.string(),
  label: z.string(),
  kind: fieldKindSchema,
  options: z.array(z.string()).optional(),
  archived: z.boolean().optional(),
});
export type FieldDef = z.infer<typeof fieldDefSchema>;

export const cardTypeSchema = z.object({
  id: z.number().int(),
  domainId: z.string().nullable(),
  key: z.string(),
  label: z.string(),
  fields: z.array(fieldDefSchema),
  isBuiltin: z.boolean(),
  archived: z.boolean(),
});
export type CardType = z.infer<typeof cardTypeSchema>;

export const exampleKindSchema = z.enum(['example', 'counterexample', 'sentence', 'own']);
export const questionKindSchema = z.enum(['question', 'practice_task']);
export const sourceKindSchema = z.enum([
  'book',
  'video',
  'article',
  'website',
  'podcast',
  'course',
  'conversation',
  'personal',
  'other',
]);
export type SourceKind = z.infer<typeof sourceKindSchema>;
export const SOURCE_KIND_LABELS: Record<SourceKind, string> = {
  book: 'Libro',
  video: 'Vídeo',
  article: 'Artículo',
  website: 'Web',
  podcast: 'Podcast',
  course: 'Curso',
  conversation: 'Conversación',
  personal: 'Personal',
  other: 'Otra',
};

export const sourceInputSchema = z.object({
  kind: sourceKindSchema,
  title: z.string(),
  author: z.string(),
  url: z.string(),
  publisher: z.string(),
  publishedOn: z.string(),
  reliabilityNotes: z.string(),
});
export type SourceInput = z.infer<typeof sourceInputSchema>;

export const sourceSchema = sourceInputSchema.extend({ id: z.number().int(), createdAt: z.string() });
export type Source = z.infer<typeof sourceSchema>;

const nullableId = z.number().int().nullish();

export const exampleInputSchema = z.object({
  id: nullableId,
  kind: exampleKindSchema,
  text: z.string(),
  translation: z.string(),
});
export type ExampleInput = z.infer<typeof exampleInputSchema>;

export const questionInputSchema = z.object({
  id: nullableId,
  kind: questionKindSchema,
  prompt: z.string(),
  answer: z.string(),
});
export type QuestionInput = z.infer<typeof questionInputSchema>;

export const citationInputSchema = z.object({
  id: nullableId,
  sourceId: nullableId,
  newSource: sourceInputSchema.nullish(),
  page: z.string(),
  timestampSeconds: z.number().int().nullish(),
  excerpt: z.string(),
  capturedAt: z.string().nullish(),
  notes: z.string(),
  excerptId: nullableId,
  timestampId: nullableId,
});
export type CitationInput = z.infer<typeof citationInputSchema>;

export const itemInputSchema = z.object({
  title: z.string(),
  domainId: z.string(),
  cardTypeId: z.number().int(),
  subcategoryOptionId: nullableId,
  tags: z.array(z.string()),
  shortDefinition: z.string(),
  explanation: z.string(),
  ownExplanation: z.string(),
  context: z.string(),
  notes: z.string(),
  relatedConcepts: z.array(z.string()),
  typeFields: z.record(z.string(), z.unknown()),
  personalExample: z.string(),
  realWorldApplication: z.string(),
  writingApplication: z.string(),
  speakingApplication: z.string(),
  relatedSkills: z.array(z.string()),
  difficulty: z.number().int().nullish(),
  confidence: z.number().int().nullish(),
  nextReviewAt: z.string().nullish(),
  examples: z.array(exampleInputSchema),
  questions: z.array(questionInputSchema),
  citations: z.array(citationInputSchema),
  relatedItemIds: z.array(z.number().int()),
  topicIds: z.array(z.number().int()),
  collectionIds: z.array(z.number().int()),
});
export type ItemInput = z.infer<typeof itemInputSchema>;

export const citationSchema = z.object({
  id: z.number().int(),
  source: sourceSchema,
  page: z.string(),
  timestampSeconds: z.number().int().nullable(),
  excerpt: z.string(),
  capturedAt: z.string().nullable(),
  notes: z.string(),
  createdAt: z.string(),
  removedAt: z.string().nullable(),
  excerptId: z.number().int().nullish(),
  timestampId: z.number().int().nullish(),
});
export type Citation = z.infer<typeof citationSchema>;

export const retrievalOutcomeSchema = z.enum(['success', 'partial', 'fail']);
export type RetrievalOutcome = z.infer<typeof retrievalOutcomeSchema>;

export const evidenceSchema = z.object({
  id: z.number().int(),
  kind: z.enum(['practice', 'retrieval']),
  outcome: retrievalOutcomeSchema.nullable(),
  notes: z.string(),
  occurredAt: z.string(),
  origin: z.string(),
  correctsId: z.number().int().nullable(),
  corrected: z.boolean(),
  createdAt: z.string(),
});
export type Evidence = z.infer<typeof evidenceSchema>;

export const applicationKindSchema = z.enum(['personal', 'real_world', 'writing', 'speaking', 'other']);
export type ApplicationKind = z.infer<typeof applicationKindSchema>;
export const APPLICATION_KIND_LABELS: Record<ApplicationKind, string> = {
  personal: 'Personal',
  real_world: 'Mundo real',
  writing: 'Escritura',
  speaking: 'Conversación',
  other: 'Otra',
};

export const applicationSchema = z.object({
  id: z.number().int(),
  kind: applicationKindSchema,
  description: z.string(),
  occurredOn: z.string(),
  correctsId: z.number().int().nullable(),
  corrected: z.boolean(),
  createdAt: z.string(),
});
export type Application = z.infer<typeof applicationSchema>;

export const statusOptionSchema = z.object({
  status: statusSchema,
  label: z.string(),
  allowed: z.boolean(),
  missing: z.array(z.string()),
});
export type StatusOption = z.infer<typeof statusOptionSchema>;

export const relatedItemSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  domainId: z.string(),
  status: statusSchema,
});

export const itemDetailSchema = z.object({
  id: z.number().int(),
  uid: z.string(),
  content: itemInputSchema,
  cardType: cardTypeSchema,
  status: statusSchema,
  reviewState: z.string(),
  lastReviewedAt: z.string().nullable(),
  isFavorite: z.boolean(),
  currentVersion: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
  archivedAt: z.string().nullable(),
  citations: z.array(citationSchema),
  related: z.array(relatedItemSchema),
  evidence: z.array(evidenceSchema),
  applications: z.array(applicationSchema),
  statusOptions: z.array(statusOptionSchema),
  capturedFrom: z.object({ captureId: z.number().int(), createdAt: z.string() }).nullish(),
});
export type ItemDetail = z.infer<typeof itemDetailSchema>;

export const itemSummarySchema = z.object({
  id: z.number().int(),
  uid: z.string(),
  title: z.string(),
  shortDefinition: z.string(),
  domainId: z.string(),
  cardTypeId: z.number().int(),
  cardTypeLabel: z.string(),
  status: statusSchema,
  isFavorite: z.boolean(),
  nextReviewAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  archivedAt: z.string().nullable(),
});
export type ItemSummary = z.infer<typeof itemSummarySchema>;

export const versionMetaSchema = z.object({
  versionNo: z.number().int(),
  changeKind: z.string(),
  createdAt: z.string(),
});
export type VersionMeta = z.infer<typeof versionMetaSchema>;

export const itemSnapshotSchema = versionMetaSchema.extend({
  payload: z.object({
    schema: z.number().int(),
    status: statusSchema,
    content: itemInputSchema,
    citations: z.array(citationSchema),
    importRecordId: z.number().int().optional(),
  }),
});
export type ItemSnapshot = z.infer<typeof itemSnapshotSchema>;

export const statusChangeSchema = z.object({
  id: z.number().int(),
  fromStatus: z.string().nullable(),
  toStatus: z.string(),
  reason: z.string(),
  createdAt: z.string(),
});
export type StatusChange = z.infer<typeof statusChangeSchema>;

export interface CardTypeInput {
  domainId: string | null;
  label: string;
  fields: FieldDef[];
}

export interface ListFilter {
  domainId?: string | null;
  includeArchived?: boolean;
  limit?: number;
  offset?: number;
}

export interface EvidenceInput {
  itemId: number;
  kind: 'practice' | 'retrieval';
  outcome?: RetrievalOutcome | null;
  notes: string;
  occurredAt: string;
  correctsId?: number | null;
}

export interface ApplicationInput {
  itemId: number;
  kind: ApplicationKind;
  description: string;
  occurredOn: string;
  correctsId?: number | null;
}

export function emptyItem(domainId: string, cardTypeId: number): ItemInput {
  return {
    title: '',
    domainId,
    cardTypeId,
    subcategoryOptionId: null,
    tags: [],
    shortDefinition: '',
    explanation: '',
    ownExplanation: '',
    context: '',
    notes: '',
    relatedConcepts: [],
    typeFields: {},
    personalExample: '',
    realWorldApplication: '',
    writingApplication: '',
    speakingApplication: '',
    relatedSkills: [],
    difficulty: null,
    confidence: null,
    nextReviewAt: null,
    examples: [],
    questions: [],
    citations: [],
    relatedItemIds: [],
    topicIds: [],
    collectionIds: [],
  };
}

export const listCardTypes = (domainId?: string | null) =>
  call('list_card_types', { domainId: domainId ?? null }, z.array(cardTypeSchema));
export const createCardType = (input: CardTypeInput) => call('create_card_type', { input }, cardTypeSchema);
export const updateCardType = (id: number, input: CardTypeInput) =>
  call('update_card_type', { id, input }, cardTypeSchema);

export const listKnowledgeItems = (filter: ListFilter = {}) =>
  call('list_knowledge_items', { filter }, z.array(itemSummarySchema));
export const getKnowledgeItem = (id: number) => call('get_knowledge_item', { id }, itemDetailSchema);
export const createKnowledgeItem = (input: ItemInput) => call('create_knowledge_item', { input }, itemDetailSchema);
export const updateKnowledgeItem = (id: number, expectedVersion: number, input: ItemInput) =>
  call('update_knowledge_item', { id, expectedVersion, input }, itemDetailSchema);
export const setItemArchived = (id: number, archived: boolean) =>
  call('set_item_archived', { id, archived }, itemDetailSchema);

export const listItemVersions = (id: number) => call('list_item_versions', { id }, z.array(versionMetaSchema));
export const getItemVersion = (id: number, versionNo: number) =>
  call('get_item_version', { id, versionNo }, itemSnapshotSchema);
export const restoreItemVersion = (id: number, versionNo: number, expectedVersion: number) =>
  call('restore_item_version', { id, versionNo, expectedVersion }, itemDetailSchema);

export const listSources = (query?: string, limit = 20) =>
  call('list_sources', { query: query ?? null, limit }, z.array(sourceSchema));
export const recordEvidence = (input: EvidenceInput) => call('record_evidence', { input }, itemDetailSchema);
export const recordApplication = (input: ApplicationInput) => call('record_application', { input }, itemDetailSchema);
export const changeItemStatus = (id: number, to: KnowledgeStatus, reason?: string) =>
  call('change_item_status', { id, to, reason: reason ?? null }, itemDetailSchema);
export const listStatusHistory = (id: number) => call('list_status_history', { id }, z.array(statusChangeSchema));
