import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  archiveRetrievalPrompt,
  createRetrievalPrompt,
  listRetrievalPrompts,
  regenerateRetrievalPrompts,
  updateRetrievalPrompt,
  type PromptInput,
} from '@/lib/ipc/retrieval';

export const PROMPTS_KEY = ['retrieval-prompts'] as const;
const key = (itemId: number) => [...PROMPTS_KEY, itemId] as const;

export const useRetrievalPrompts = (itemId: number) =>
  useQuery({ queryKey: key(itemId), queryFn: () => listRetrievalPrompts(itemId) });

function useInvalidating<V>(itemId: number, fn: (v: V) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: key(itemId) }) });
}

export const useCreatePrompt = (itemId: number) => useInvalidating(itemId, (input: PromptInput) => createRetrievalPrompt(itemId, input));
export const useUpdatePrompt = (itemId: number) =>
  useInvalidating(itemId, (v: { id: number; input: PromptInput }) => updateRetrievalPrompt(v.id, v.input));
export const useArchivePrompt = (itemId: number) => useInvalidating(itemId, (id: number) => archiveRetrievalPrompt(id));
export const useRegeneratePrompts = (itemId: number) => useInvalidating(itemId, () => regenerateRetrievalPrompts(itemId));
