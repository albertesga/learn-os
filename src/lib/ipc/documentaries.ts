import { z } from 'zod';
import { call } from './core';

export const documentarySchema = z.object({
  key: z.string(),
  domainId: z.string(),
  kind: z.enum(['documentary', 'lecture', 'talk', 'lesson']),
  title: z.string(),
  /** Director, creator or speaker. */
  by: z.string().nullable(),
  year: z.number().int().nullable(),
  /** Of the whole film, or of each episode of a series. */
  minutes: z.number().int().nullable(),
  episodes: z.number().int().nullable(),
  /** Where it can be watched for free; null when it cannot. */
  watch: z.object({ channel: z.string(), url: z.string(), language: z.enum(['es', 'ca', 'en']), until: z.string().nullable() }).nullable(),
  /** Its page in FilmAffinity; no rating while it has too few votes. */
  filmaffinity: z.object({ url: z.string(), rating: z.number().nullable(), votes: z.number().int().nullable() }).nullable(),
  about: z.string(),
  questions: z.array(z.string()),
  modules: z.array(z.string()),
});
export type Documentary = z.infer<typeof documentarySchema>;

export const documentaryCatalogSchema = z.object({ checkedOn: z.string(), items: z.array(documentarySchema) });
export type DocumentaryCatalog = z.infer<typeof documentaryCatalogSchema>;

export const listDocumentaries = () => call('documentaries_list', {}, documentaryCatalogSchema);

/** Opens its FilmAffinity page in the system browser. */
export const openDocumentaryPage = (key: string) => call('documentary_open_page', { key }, z.null());
