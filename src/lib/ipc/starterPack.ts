import { z } from 'zod';
import { call } from './core';
import { importPreviewSchema, importSummarySchema, type Decision } from './import';

export const moduleStatusSchema = z.object({
  key: z.string(),
  order: z.number().int(),
  title: z.string(),
  level: z.string().nullable(),
  era: z.string().nullable(),
  description: z.string(),
  base: z.boolean(),
  cardCount: z.number().int(),
  imported: z.boolean(),
  topicId: z.number().int().nullable(),
  statusCounts: z.record(z.string(), z.number().int()),
  pendingNew: z.number().int(),
  remembered: z.number().int(),
  affinity: z.array(z.object({ label: z.string(), importance: z.number().int() })),
  belowLevel: z.boolean(),
});
export type ModuleStatus = z.infer<typeof moduleStatusSchema>;

export const nextModuleSchema = z.object({
  key: z.string(),
  title: z.string(),
  rule: z.enum(['in_progress', 'base', 'affinity', 'order']),
  reason: z.string(),
});
export type NextModule = z.infer<typeof nextModuleSchema>;

export const domainPathSchema = z.object({
  domainId: z.string(),
  name: z.string(),
  modules: z.array(moduleStatusSchema),
  next: nextModuleSchema.nullable(),
  completed: z.boolean(),
});
export type DomainPath = z.infer<typeof domainPathSchema>;

export const starterPathSchema = z.object({
  packId: z.string(),
  packVersion: z.string(),
  libraryEmpty: z.boolean(),
  domains: z.array(domainPathSchema),
});
export type StarterPath = z.infer<typeof starterPathSchema>;

export const moduleCardSchema = z.object({
  uid: z.string(),
  title: z.string(),
  cardType: z.string(),
  definition: z.string(),
  questionCount: z.number().int(),
});
export type ModuleCard = z.infer<typeof moduleCardSchema>;

/** Whole pack: no domain and no keys; a domain: domainId only; modules: domainId + keys. */
export interface StarterSelection {
  domainId?: string | null;
  moduleKeys?: string[];
}

export const getStarterPath = () => call('starter_path_get', {}, starterPathSchema);
export const getModuleCards = (domainId: string, moduleKey: string) =>
  call('starter_module_cards', { domainId, moduleKey }, z.array(moduleCardSchema));
export const previewStarterImport = (s: StarterSelection) =>
  call('starter_pack_preview', { selection: { domainId: s.domainId ?? null, moduleKeys: s.moduleKeys ?? [] } }, importPreviewSchema);
export const commitStarterImport = (previewId: string, decisions: { index: number; decision: Decision }[]) =>
  call('starter_pack_import', { previewId, decisions }, importSummarySchema);
export const cancelStarterImport = (previewId: string) => call('starter_pack_cancel', { previewId }, z.null());
