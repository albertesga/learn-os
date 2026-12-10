import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  completeVideoFollowUp,
  confirmVideoConcepts,
  generateVideoCandidates,
  getVideoConsolidation,
  getVideoFollowUp,
  listDueVideoFollowUps,
  listPendingVerification,
  listVideoSessions,
  scheduleVideoFollowUp,
  verifyVideoNote,
  type Consolidation,
  type FollowUpWhen,
} from '@/lib/ipc/videoConsolidation';
import { VIDEO_SESSION_KEY } from './useVideoSessions';

export const CONSOLIDATION_KEY = [...VIDEO_SESSION_KEY, 'consolidation'] as const;
const key = (id: number) => [...CONSOLIDATION_KEY, id] as const;

export const useConsolidation = (sessionId: number) => useQuery({ queryKey: key(sessionId), queryFn: () => getVideoConsolidation(sessionId) });
export const useDueFollowUps = () => useQuery({ queryKey: [...VIDEO_SESSION_KEY, 'due'], queryFn: listDueVideoFollowUps });
export const usePendingVerification = () => useQuery({ queryKey: [...VIDEO_SESSION_KEY, 'verify'], queryFn: listPendingVerification });
export const useVideoHistory = () => useQuery({ queryKey: [...VIDEO_SESSION_KEY, 'history'], queryFn: () => listVideoSessions() });
export const useFollowUp = (id: number) => useQuery({ queryKey: [...VIDEO_SESSION_KEY, 'follow-up', id], queryFn: () => getVideoFollowUp(id), retry: false });

function useConsolidationWrite<I>(fn: (input: I) => Promise<Consolidation>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (c) => {
      qc.setQueryData(key(c.session.id), c);
      void qc.invalidateQueries({ queryKey: [...VIDEO_SESSION_KEY, 'history'] });
      void qc.invalidateQueries({ queryKey: [...VIDEO_SESSION_KEY, 'due'] });
    },
  });
}
export const useConfirmConcepts = () => useConsolidationWrite(({ sessionId, concepts }: { sessionId: number; concepts: string[] }) => confirmVideoConcepts(sessionId, concepts));
export const useGenerateCandidates = () => useConsolidationWrite(generateVideoCandidates);
export const useScheduleFollowUp = () => useConsolidationWrite(({ sessionId, when }: { sessionId: number; when: FollowUpWhen }) => scheduleVideoFollowUp(sessionId, when));

export const useVerifyNote = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: verifyVideoNote,
    onSuccess: () => void qc.invalidateQueries({ queryKey: VIDEO_SESSION_KEY }),
  });
};

export const useCompleteFollowUp = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, answers }: { id: number; answers: { noteId: number; answer: string }[] }) => completeVideoFollowUp(id, answers),
    onSuccess: () => void qc.invalidateQueries({ queryKey: VIDEO_SESSION_KEY }),
  });
};
