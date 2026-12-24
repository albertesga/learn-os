import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createGraphLink,
  getGraph,
  getGraphLinkHistory,
  removeGraphLink,
  updateGraphLink,
  type GraphFilter,
  type LinkInput,
  type LinkUpdate,
} from '@/lib/ipc/graph';

export const GRAPH_KEY = ['graph'] as const;

export const useGraph = (filter: GraphFilter, enabled = true) =>
  useQuery({ queryKey: [...GRAPH_KEY, 'data', filter], queryFn: () => getGraph(filter), staleTime: 0, enabled });
export const useLinkHistory = (id: number | null) =>
  useQuery({ queryKey: [...GRAPH_KEY, 'history', id], queryFn: () => getGraphLinkHistory(id as number), enabled: id !== null });

function useGraphMutation<V, R>(fn: (v: V) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => void qc.invalidateQueries({ queryKey: GRAPH_KEY }) });
}

export const useCreateLink = () => useGraphMutation((i: LinkInput) => createGraphLink(i));
export const useUpdateLink = () => useGraphMutation((v: { id: number; input: LinkUpdate }) => updateGraphLink(v.id, v.input));
export const useRemoveLink = () => useGraphMutation((id: number) => removeGraphLink(id));
