import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  changeItemStatus,
  createCardType,
  createKnowledgeItem,
  getItemVersion,
  getKnowledgeItem,
  listCardTypes,
  listItemVersions,
  listKnowledgeItems,
  listStatusHistory,
  recordApplication,
  recordEvidence,
  restoreItemVersion,
  setItemArchived,
  updateCardType,
  updateKnowledgeItem,
  type ApplicationInput,
  type CardTypeInput,
  type EvidenceInput,
  type ItemDetail,
  type ItemInput,
  type KnowledgeStatus,
  type ListFilter,
} from '@/lib/ipc/knowledge';

export const KNOWLEDGE_KEY = ['knowledge'] as const;
const itemKey = (id: number) => [...KNOWLEDGE_KEY, 'item', id] as const;

export const useCardTypes = (domainId?: string | null) =>
  useQuery({ queryKey: [...KNOWLEDGE_KEY, 'types', domainId ?? null], queryFn: () => listCardTypes(domainId) });

export const useKnowledgeItems = (filter: ListFilter) =>
  useQuery({ queryKey: [...KNOWLEDGE_KEY, 'list', filter], queryFn: () => listKnowledgeItems(filter) });

export const useKnowledgeItem = (id: number) => useQuery({ queryKey: itemKey(id), queryFn: () => getKnowledgeItem(id) });

export const useItemVersions = (id: number) =>
  useQuery({ queryKey: [...itemKey(id), 'versions'], queryFn: () => listItemVersions(id) });

export const useItemVersion = (id: number, versionNo: number | null) =>
  useQuery({
    queryKey: [...itemKey(id), 'version', versionNo],
    queryFn: () => getItemVersion(id, versionNo ?? 0),
    enabled: versionNo !== null,
  });

export const useStatusHistory = (id: number) =>
  useQuery({ queryKey: [...itemKey(id), 'status-history'], queryFn: () => listStatusHistory(id) });

/** Every card mutation returns the fresh detail; caches of lists and history are refreshed. */
function useItemMutation<V>(fn: (v: V) => Promise<ItemDetail>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async (detail) => {
      qc.setQueryData(itemKey(detail.id), detail);
      await qc.invalidateQueries({ queryKey: KNOWLEDGE_KEY });
    },
  });
}

export const useCreateItem = () => useItemMutation((input: ItemInput) => createKnowledgeItem(input));
export const useUpdateItem = () =>
  useItemMutation((v: { id: number; expectedVersion: number; input: ItemInput }) =>
    updateKnowledgeItem(v.id, v.expectedVersion, v.input),
  );
export const useArchiveItem = () =>
  useItemMutation((v: { id: number; archived: boolean }) => setItemArchived(v.id, v.archived));
export const useRestoreVersion = () =>
  useItemMutation((v: { id: number; versionNo: number; expectedVersion: number }) =>
    restoreItemVersion(v.id, v.versionNo, v.expectedVersion),
  );
export const useRecordEvidence = () => useItemMutation((input: EvidenceInput) => recordEvidence(input));
export const useRecordApplication = () => useItemMutation((input: ApplicationInput) => recordApplication(input));
export const useChangeStatus = () =>
  useItemMutation((v: { id: number; to: KnowledgeStatus; reason?: string }) => changeItemStatus(v.id, v.to, v.reason));

export function useSaveCardType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id?: number; input: CardTypeInput }) =>
      v.id === undefined ? createCardType(v.input) : updateCardType(v.id, v.input),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...KNOWLEDGE_KEY, 'types'] }),
  });
}
