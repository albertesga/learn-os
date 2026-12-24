import { z } from 'zod';
import { call } from './core';

export const documentarySchema = z.object({
  key: z.string(),
  domainId: z.string(),
  kind: z.enum(['documentary', 'lecture', 'talk']),
  title: z.string(),
  channel: z.string(),
  url: z.string(),
  language: z.enum(['es', 'en']),
  minutes: z.number().int(),
  about: z.string(),
  questions: z.array(z.string()),
  modules: z.array(z.string()),
});
export type Documentary = z.infer<typeof documentarySchema>;

export const documentaryCatalogSchema = z.object({ checkedOn: z.string(), items: z.array(documentarySchema) });
export type DocumentaryCatalog = z.infer<typeof documentaryCatalogSchema>;

export const listDocumentaries = () => call('documentaries_list', {}, documentaryCatalogSchema);
