import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createExcerptFromSegments, addTranscript, getTranscripts, type TranscriptInput } from '@/lib/ipc/transcripts';
import { SOURCES_KEY } from '@/features/sources/useSources';

const key = (sourceId: number) => ['video', 'transcripts', sourceId] as const;

export const useTranscripts = (sourceId: number) => useQuery({ queryKey: key(sourceId), queryFn: () => getTranscripts(sourceId) });

export function useAddTranscript(sourceId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: TranscriptInput) => addTranscript(sourceId, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: key(sourceId) });
      void qc.invalidateQueries({ queryKey: SOURCES_KEY });
    },
  });
}

export function useExcerptFromSegments(sourceId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ attachmentId, ordinals }: { attachmentId: number; ordinals: number[] }) =>
      createExcerptFromSegments(attachmentId, ordinals),
    onSuccess: () => void qc.invalidateQueries({ queryKey: SOURCES_KEY }),
    meta: { sourceId },
  });
}
