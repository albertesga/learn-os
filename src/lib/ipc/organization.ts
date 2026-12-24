import { z } from 'zod';
import { call } from './core';
import { itemSummarySchema, type KnowledgeStatus, type SourceKind } from './knowledge';

export const treeNodeSchema = z.object({
  id: z.number().int(),
  parentId: z.number().int().nullable(),
  name: z.string(),
  domainId: z.string().nullish(),
  description: z.string(),
  archived: z.boolean(),
  itemCount: z.number().int(),
});
export type TreeNode = z.infer<typeof treeNodeSchema>;

export const tagSchema = z.object({ id: z.number().int(), name: z.string(), itemCount: z.number().int() });
export type Tag = z.infer<typeof tagSchema>;

export const searchHitSchema = itemSummarySchema.extend({ snippet: z.string().nullable() });
export type SearchHit = z.infer<typeof searchHitSchema>;
export const searchResultSchema = z.object({ total: z.number().int(), items: z.array(searchHitSchema) });
export type SearchResult = z.infer<typeof searchResultSchema>;

export type SortBy = 'relevance' | 'updated' | 'created' | 'title' | 'next_review' | 'historical_date';

export interface SearchQuery {
  text?: string;
  domainIds?: string[];
  cardTypeIds?: number[];
  statuses?: KnowledgeStatus[];
  tags?: string[];
  topicId?: number | null;
  collectionId?: number | null;
  createdFrom?: string | null;
  createdTo?: string | null;
  sourceKinds?: SourceKind[];
  reviewFrom?: string | null;
  reviewTo?: string | null;
  overdueBefore?: string | null;
  favoritesOnly?: boolean;
  includeArchived?: boolean;
  sort?: SortBy;
  limit?: number;
  offset?: number;
}

export interface NodeInput {
  name: string;
  parentId?: number | null;
  domainId?: string | null;
  description?: string;
}

export interface NodeUpdate {
  name?: string;
  /** null moves the node to the root; omit to keep the parent. */
  parentId?: number | null;
  description?: string;
  archived?: boolean;
}

/** Snippet delimiters used by the backend (control characters never present in user text). */
export const HIGHLIGHT_START = '\u0002';
export const HIGHLIGHT_END = '\u0003';

/** Splits a snippet into plain and highlighted parts, so it can be rendered as text (no HTML). */
export function snippetParts(snippet: string): { text: string; match: boolean }[] {
  const parts: { text: string; match: boolean }[] = [];
  for (const chunk of snippet.split(HIGHLIGHT_START)) {
    const end = chunk.indexOf(HIGHLIGHT_END);
    if (end === -1) {
      if (chunk) parts.push({ text: chunk, match: false });
    } else {
      parts.push({ text: chunk.slice(0, end), match: true });
      if (chunk.slice(end + 1)) parts.push({ text: chunk.slice(end + 1), match: false });
    }
  }
  return parts;
}

export const searchKnowledge = (query: SearchQuery) => call('search_knowledge', { query }, searchResultSchema);

/** Cards of a domain in three parts that never overlap: remembered, in progress and not started (the rest). */
export const libraryAreaSchema = z.object({
  domainId: z.string(),
  name: z.string(),
  total: z.number().int(),
  remembered: z.number().int(),
  inProgress: z.number().int(),
});
export type LibraryArea = z.infer<typeof libraryAreaSchema>;
export const listLibraryAreas = () => call('list_library_areas', {}, z.array(libraryAreaSchema));

export const listTopics = (includeArchived = false) => call('list_topics', { includeArchived }, z.array(treeNodeSchema));
export const createTopic = (input: NodeInput) => call('create_topic', { input }, treeNodeSchema);
export const updateTopic = (id: number, update: NodeUpdate) => call('update_topic', { id, update }, treeNodeSchema);

export const listCollections = (includeArchived = false) =>
  call('list_collections', { includeArchived }, z.array(treeNodeSchema));
export const createCollection = (input: NodeInput) => call('create_collection', { input }, treeNodeSchema);
export const updateCollection = (id: number, update: NodeUpdate) =>
  call('update_collection', { id, update }, treeNodeSchema);
export const setCollectionItems = (collectionId: number, itemIds: number[]) =>
  call('set_collection_items', { collectionId, itemIds }, z.array(itemSummarySchema));

export const listTags = () => call('list_tags', {}, z.array(tagSchema));
export const renameTag = (id: number, name: string) => call('rename_tag', { id, name }, z.array(tagSchema));
export const mergeTags = (sourceId: number, targetId: number) =>
  call('merge_tags', { sourceId, targetId }, z.array(tagSchema));

export const setItemFavorite = (id: number, favorite: boolean) =>
  call('set_item_favorite', { id, favorite }, itemSummarySchema);
export const listRecentItems = (limit = 20) => call('list_recent_items', { limit }, z.array(itemSummarySchema));
