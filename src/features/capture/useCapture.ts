import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createCapture,
  createKnowledgeItemFromCapture,
  createSourceFromCapture,
  deleteCapture,
  getCapture,
  listCaptureDuplicates,
  listCaptures,
  mergeCaptures,
  postponeCapture,
  reactivateCapture,
  setCaptureArchived,
  updateCapture,
  type CaptureInput,
  type InboxView,
} from '@/lib/ipc/capture';
import type { ItemInput } from '@/lib/ipc/knowledge';
import { KNOWLEDGE_KEY } from '@/features/knowledge/useKnowledge';
import { SOURCES_KEY } from '@/features/sources/useSources';

export const INBOX_KEY = ['inbox'] as const;

export const useInbox = (view: InboxView) => useQuery({ queryKey: [...INBOX_KEY, 'list', view], queryFn: () => listCaptures(view) });
export const useInboxCounts = () =>
  useQuery({ queryKey: [...INBOX_KEY, 'list', 'pending'], queryFn: () => listCaptures('pending'), select: (p) => p.counts });
export const useCaptureDetail = (id: number | null) =>
  useQuery({ queryKey: [...INBOX_KEY, 'detail', id ?? 0], queryFn: () => getCapture(id!), enabled: id != null });
export const useDuplicates = () => useQuery({ queryKey: [...INBOX_KEY, 'duplicates'], queryFn: listCaptureDuplicates });

function useInboxMutation<V, R>(fn: (v: V) => Promise<R>, also: readonly (readonly string[])[] = []) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: INBOX_KEY });
      for (const k of also) void qc.invalidateQueries({ queryKey: k });
    },
  });
}

export const useCreateCapture = () => useInboxMutation((input: CaptureInput) => createCapture(input));
export const useUpdateCapture = () =>
  useInboxMutation(({ id, input }: { id: number; input: CaptureInput }) => updateCapture(id, input));
export const usePostpone = () =>
  useInboxMutation(({ id, until }: { id: number; until: string | null }) => postponeCapture(id, until));
export const useReactivate = () => useInboxMutation((id: number) => reactivateCapture(id));
export const useArchiveCapture = () =>
  useInboxMutation(({ id, archived }: { id: number; archived: boolean }) => setCaptureArchived(id, archived));
export const useDeleteCapture = () => useInboxMutation((id: number) => deleteCapture(id));
export const useSourceFromCapture = () => useInboxMutation((id: number) => createSourceFromCapture(id), [SOURCES_KEY]);
export const useMergeCaptures = () =>
  useInboxMutation(({ targetId, otherIds }: { targetId: number; otherIds: number[] }) => mergeCaptures(targetId, otherIds));
export const useCardFromCapture = () =>
  useInboxMutation(
    ({ captureId, input }: { captureId: number; input: ItemInput }) => createKnowledgeItemFromCapture(captureId, input),
    [KNOWLEDGE_KEY, SOURCES_KEY],
  );
