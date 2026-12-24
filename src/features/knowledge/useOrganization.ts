import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createCollection,
  createTopic,
  listCollections,
  listLibraryAreas,
  listRecentItems,
  listTags,
  listTopics,
  mergeTags,
  renameTag,
  searchKnowledge,
  setItemFavorite,
  updateCollection,
  updateTopic,
  type NodeInput,
  type NodeUpdate,
  type SearchQuery,
} from '@/lib/ipc/organization';
import { KNOWLEDGE_KEY } from './useKnowledge';

export const useSearch = (query: SearchQuery, enabled = true) =>
  useQuery({ queryKey: [...KNOWLEDGE_KEY, 'search', query], queryFn: () => searchKnowledge(query), enabled });
export const useRecent = () => useQuery({ queryKey: [...KNOWLEDGE_KEY, 'recent'], queryFn: () => listRecentItems(20) });
export const useLibraryAreas = () => useQuery({ queryKey: [...KNOWLEDGE_KEY, 'areas'], queryFn: listLibraryAreas });
export const useTopics = () => useQuery({ queryKey: [...KNOWLEDGE_KEY, 'topics'], queryFn: () => listTopics(false) });
export const useCollections = () => useQuery({ queryKey: [...KNOWLEDGE_KEY, 'collections'], queryFn: () => listCollections(false) });
export const useTags = () => useQuery({ queryKey: [...KNOWLEDGE_KEY, 'tags'], queryFn: listTags });

/** Organization changes can affect any list or card, so the whole knowledge cache is refreshed. */
function useKnowledgeMutation<V, R>(fn: (v: V) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: KNOWLEDGE_KEY }) });
}

export type TreeKind = 'topic' | 'collection';

export const useCreateNode = () =>
  useKnowledgeMutation((v: { kind: TreeKind; input: NodeInput }) => (v.kind === 'topic' ? createTopic(v.input) : createCollection(v.input)));
export const useUpdateNode = () =>
  useKnowledgeMutation((v: { kind: TreeKind; id: number; update: NodeUpdate }) =>
    v.kind === 'topic' ? updateTopic(v.id, v.update) : updateCollection(v.id, v.update),
  );
export const useRenameTag = () => useKnowledgeMutation((v: { id: number; name: string }) => renameTag(v.id, v.name));
export const useMergeTags = () => useKnowledgeMutation((v: { sourceId: number; targetId: number }) => mergeTags(v.sourceId, v.targetId));
export const useSetFavorite = () => useKnowledgeMutation((v: { id: number; favorite: boolean }) => setItemFavorite(v.id, v.favorite));
