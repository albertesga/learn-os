import { z } from 'zod';
import { call } from './core';
import { itemDetailSchema, itemInputSchema, type ItemInput } from './knowledge';

export const CAPTURE_KINDS = [
  'text',
  'vocabulary',
  'idea',
  'historical_event',
  'quote',
  'rhetorical_technique',
  'humor_observation',
  'question',
  'url',
  'book_reference',
  'video_reference',
  'personal_experience',
] as const;
export const captureKindSchema = z.enum(CAPTURE_KINDS);
export type CaptureKind = z.infer<typeof captureKindSchema>;

export const CAPTURE_KIND_LABELS: Record<CaptureKind, string> = {
  text: 'Texto',
  vocabulary: 'Vocabulario',
  idea: 'Idea',
  historical_event: 'Acontecimiento histórico',
  quote: 'Cita',
  rhetorical_technique: 'Técnica retórica',
  humor_observation: 'Observación de humor',
  question: 'Pregunta',
  url: 'URL',
  book_reference: 'Referencia de libro',
  video_reference: 'Referencia de vídeo',
  personal_experience: 'Experiencia personal',
};

export const captureStatusSchema = z.enum(['pending', 'postponed', 'processed', 'archived', 'merged']);
export type CaptureStatus = z.infer<typeof captureStatusSchema>;
export const missingSchema = z.enum(['domain', 'source', 'title']);
export const MISSING_LABELS: Record<z.infer<typeof missingSchema>, string> = {
  domain: 'dominio',
  source: 'fuente',
  title: 'título',
};

export const captureSchema = z.object({
  id: z.number().int(),
  uid: z.string(),
  kind: captureKindSchema,
  content: z.string(),
  title: z.string(),
  domainId: z.string().nullable(),
  sourceId: z.number().int().nullable(),
  sourceTitle: z.string().nullable(),
  sourceNote: z.string(),
  url: z.string(),
  timestampSeconds: z.number().int().nullable(),
  timestampDisplay: z.string().nullable(),
  notes: z.string(),
  examples: z.array(z.string()),
  status: captureStatusSchema,
  postponedUntil: z.string().nullable(),
  mergedIntoId: z.number().int().nullable(),
  cardCount: z.number().int(),
  missing: z.array(missingSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Capture = z.infer<typeof captureSchema>;

export const inboxCountsSchema = z.object({
  pending: z.number().int(),
  postponed: z.number().int(),
  processed: z.number().int(),
  archived: z.number().int(),
});
export type InboxCounts = z.infer<typeof inboxCountsSchema>;

export const capturePageSchema = z.object({ items: z.array(captureSchema), counts: inboxCountsSchema });
export type CapturePage = z.infer<typeof capturePageSchema>;

export const captureDetailSchema = z.object({
  capture: captureSchema,
  cards: z.array(z.object({ itemId: z.number().int(), title: z.string(), domainId: z.string(), createdAt: z.string() })),
  duplicateIds: z.array(z.number().int()),
  suggestedDomainId: z.string().nullable(),
});
export type CaptureDetail = z.infer<typeof captureDetailSchema>;

export interface CaptureInput {
  kind: CaptureKind;
  content: string;
  title: string;
  domainId: string | null;
  sourceId: number | null;
  sourceNote: string;
  url: string;
  timestamp: string | null;
  notes: string;
  examples: string[];
}

export type InboxView = 'pending' | 'postponed' | 'processed' | 'archived';

export function emptyCapture(kind: CaptureKind = 'text'): CaptureInput {
  return { kind, content: '', title: '', domainId: null, sourceId: null, sourceNote: '', url: '', timestamp: null, notes: '', examples: [] };
}

/** Editable fields of a stored capture. */
export function captureToInput(c: Capture): CaptureInput {
  return {
    kind: c.kind,
    content: c.content,
    title: c.title,
    domainId: c.domainId,
    sourceId: c.sourceId,
    sourceNote: c.sourceNote,
    url: c.url,
    timestamp: c.timestampDisplay,
    notes: c.notes,
    examples: c.examples,
  };
}

export const createCapture = (input: CaptureInput) => call('create_capture', { input }, captureSchema);
export const updateCapture = (id: number, input: CaptureInput) => call('update_capture', { id, input }, captureSchema);
export const listCaptures = (view: InboxView) => call('list_captures', { view, limit: 200, offset: 0 }, capturePageSchema);
export const getCapture = (id: number) => call('get_capture', { id }, captureDetailSchema);
export const postponeCapture = (id: number, until: string | null) => call('postpone_capture', { id, until }, captureSchema);
export const reactivateCapture = (id: number) => call('reactivate_capture', { id }, captureSchema);
export const setCaptureArchived = (id: number, archived: boolean) =>
  call('set_capture_archived', { id, archived }, captureSchema);
export const deleteCapture = (id: number) => call('delete_capture', { id }, z.null());
export const createSourceFromCapture = (id: number) => call('create_source_from_capture', { id }, captureDetailSchema);
export const listCaptureDuplicates = () => call('list_capture_duplicates', {}, z.array(z.array(z.number().int())));
export const mergeCaptures = (targetId: number, otherIds: number[]) =>
  call('merge_captures', { targetId, otherIds }, captureDetailSchema);
export const prepareCardFromCapture = (id: number, domainId?: string | null, cardTypeId?: number | null) =>
  call('prepare_card_from_capture', { id, domainId: domainId ?? null, cardTypeId: cardTypeId ?? null }, itemInputSchema);
export const createKnowledgeItemFromCapture = (captureId: number, input: ItemInput) =>
  call('create_knowledge_item_from_capture', { captureId, input }, itemDetailSchema);
