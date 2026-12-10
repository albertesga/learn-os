import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addSourceAttachment,
  addSourceExcerpt,
  addVideoTimestamp,
  createLearningSource,
  getLearningSource,
  linkSourceToItem,
  listLearningSources,
  openSourceUrl,
  setSourceArchived,
  setSourcePartArchived,
  updateLearningSource,
  type AttachmentInput,
  type ExcerptInput,
  type LearningSourceInput,
  type LinkInput,
  type SourceDetail,
  type SourceFilter,
  type SourcePart,
  type TimestampInput,
} from '@/lib/ipc/sources';
import { KNOWLEDGE_KEY } from '@/features/knowledge/useKnowledge';

export const SOURCES_KEY = ['sources'] as const;
const detailKey = (id: number) => [...SOURCES_KEY, 'detail', id] as const;

export const useLearningSources = (filter: SourceFilter) =>
  useQuery({ queryKey: [...SOURCES_KEY, 'list', filter], queryFn: () => listLearningSources(filter) });

export const useLearningSource = (id: number | null) =>
  useQuery({ queryKey: detailKey(id ?? 0), queryFn: () => getLearningSource(id!), enabled: id != null });

/** Every source mutation returns the fresh detail: store it and refresh lists (and cards for links). */
function useSourceMutation<V>(fn: (v: V) => Promise<SourceDetail>, touchesCards = false) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (d) => {
      qc.setQueryData(detailKey(d.source.id), d);
      void qc.invalidateQueries({ queryKey: [...SOURCES_KEY, 'list'] });
      void qc.invalidateQueries({ queryKey: [...KNOWLEDGE_KEY, 'sources'] });
      if (touchesCards) void qc.invalidateQueries({ queryKey: KNOWLEDGE_KEY });
    },
  });
}

export const useCreateSource = () => useSourceMutation((input: LearningSourceInput) => createLearningSource(input));
export const useUpdateSource = () =>
  useSourceMutation(({ id, input }: { id: number; input: LearningSourceInput }) => updateLearningSource(id, input));
export const useArchiveSource = () =>
  useSourceMutation(({ id, archived }: { id: number; archived: boolean }) => setSourceArchived(id, archived));
export const useAddExcerpt = () =>
  useSourceMutation(({ sourceId, input }: { sourceId: number; input: ExcerptInput }) => addSourceExcerpt(sourceId, input));
export const useAddTimestamp = () =>
  useSourceMutation(({ sourceId, input }: { sourceId: number; input: TimestampInput }) => addVideoTimestamp(sourceId, input));
export const useAddAttachment = () =>
  useSourceMutation(({ sourceId, input }: { sourceId: number; input: AttachmentInput }) =>
    addSourceAttachment(sourceId, input),
  );
export const useArchivePart = () =>
  useSourceMutation(({ part, id, archived }: { part: SourcePart; id: number; archived: boolean }) =>
    setSourcePartArchived(part, id, archived),
  );
export const useLinkSource = () => useSourceMutation((input: LinkInput) => linkSourceToItem(input), true);

export const useOpenSource = () =>
  useMutation({
    mutationFn: ({ sourceId, timestampId }: { sourceId: number; timestampId?: number | null }) =>
      openSourceUrl(sourceId, timestampId),
  });
