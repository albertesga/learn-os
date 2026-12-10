import { z } from 'zod';
import { call } from './core';
import { statusSchema } from './knowledge';
import type { SearchQuery } from './organization';

export const IMPORT_FORMATS = ['markdown', 'csv', 'json'] as const;
export type ImportFormat = (typeof IMPORT_FORMATS)[number];
export const IMPORT_FORMAT_LABELS: Record<ImportFormat, string> = {
  markdown: 'Markdown',
  csv: 'CSV',
  json: 'JSON (LEARN OS)',
};

export const decisionSchema = z.enum(['create', 'skip']);
export type Decision = z.infer<typeof decisionSchema>;

export const duplicateKindSchema = z.enum(['exact', 'possible', 'in_file']);
export type DuplicateKind = z.infer<typeof duplicateKindSchema>;
export const DUPLICATE_LABELS: Record<DuplicateKind, string> = {
  exact: 'Duplicado',
  possible: 'Posible duplicado',
  in_file: 'Repetida en el archivo',
};

export const previewCardSchema = z.object({
  index: z.number().int(),
  position: z.string(),
  title: z.string(),
  domainId: z.string(),
  cardTypeLabel: z.string(),
  newCardType: z.boolean(),
  status: statusSchema,
  declaredStatus: z.string().nullable(),
  duplicate: z
    .object({
      kind: duplicateKindSchema,
      itemId: z.number().int().nullable(),
      title: z.string(),
      position: z.string().nullable(),
    })
    .nullable(),
  defaultDecision: decisionSchema,
  warnings: z.array(z.string()),
  evidenceCount: z.number().int(),
  applicationCount: z.number().int(),
});
export type PreviewCard = z.infer<typeof previewCardSchema>;

export const importPreviewSchema = z.object({
  previewId: z.string(),
  fileName: z.string(),
  format: z.enum(IMPORT_FORMATS),
  cards: z.array(previewCardSchema),
  errors: z.array(z.object({ position: z.string(), message: z.string() })),
  warnings: z.array(z.string()),
});
export type ImportPreview = z.infer<typeof importPreviewSchema>;

export const importSummarySchema = z.object({
  importId: z.number().int(),
  created: z.number().int(),
  skippedDuplicate: z.number().int(),
  skippedUser: z.number().int(),
  errors: z.number().int(),
  itemIds: z.array(z.number().int()),
});
export type ImportSummary = z.infer<typeof importSummarySchema>;

export const importMetaSchema = z.object({
  id: z.number().int(),
  format: z.string(),
  fileName: z.string(),
  importedAt: z.string(),
  summary: z.record(z.string(), z.unknown()),
});
export type ImportMeta = z.infer<typeof importMetaSchema>;

export const importRecordSchema = z.object({
  id: z.number().int(),
  importId: z.number().int(),
  format: z.string(),
  fileName: z.string(),
  importedAt: z.string(),
  position: z.string(),
  rawText: z.string(),
  outcome: z.enum(['created', 'skipped_duplicate', 'skipped_user', 'error']),
  itemId: z.number().int().nullable(),
  message: z.string(),
});
export type ImportRecord = z.infer<typeof importRecordSchema>;

export const duplicateMatchSchema = z.object({
  itemId: z.number().int(),
  title: z.string(),
  domainId: z.string(),
  cardTypeLabel: z.string(),
  exact: z.boolean(),
});
export type DuplicateMatch = z.infer<typeof duplicateMatchSchema>;

export const exportResultSchema = z.object({ path: z.string(), itemCount: z.number().int() });
export type ExportResult = z.infer<typeof exportResultSchema>;

/** Opens the native file dialog (from Rust) and returns the preview, or null if cancelled. */
export const pickImportFile = (format: ImportFormat) =>
  call('pick_import_file', { format }, importPreviewSchema.nullable());
export const commitImport = (previewId: string, decisions: { index: number; decision: Decision }[]) =>
  call('commit_import', { previewId, decisions }, importSummarySchema);
export const cancelImport = (previewId: string) => call('cancel_import', { previewId }, z.null());
export const listImports = () => call('list_imports', {}, z.array(importMetaSchema));
export const getImportRecord = (id: number) => call('get_import_record', { id }, importRecordSchema);
export const checkDuplicates = (title: string, domainId: string, cardTypeId: number, excludeId?: number | null) =>
  call('check_duplicates', { title, domainId, cardTypeId, excludeId: excludeId ?? null }, z.array(duplicateMatchSchema));
/** Opens the native save dialog (from Rust) and writes the JSON export, or null if cancelled. */
export const exportKnowledge = (filters?: SearchQuery | null) =>
  call('export_knowledge', { filters: filters ?? null }, exportResultSchema.nullable());

export const MARKDOWN_TEMPLATE = `# Break the ice
dominio: english
tipo: idiom
etiquetas: social, trabajo
fuente: Charla TED
tipo_fuente: video
minuto: 12:30
campo.spanish_meaning: romper el hielo

## Definición
Empezar una conversación en una situación tensa.

## Ejemplos
- He told a joke to break the ice.

# Batalla de Maratón
dominio: Historia
tipo: Acontecimiento

## Fecha
490 a.C.

## Causas
- Revuelta jónica
`;

export const CSV_TEMPLATE = `title,domain,type,field:spanish_meaning,tags,examples,source,source_type
break the ice,english,idiom,romper el hielo,social|trabajo,He told a joke to break the ice.,Charla TED,video
`;
