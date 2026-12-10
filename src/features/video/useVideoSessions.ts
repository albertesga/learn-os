import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addVideoNote,
  finishVideoSession,
  getOpenVideoSession,
  getVideoSession,
  getVideoSetup,
  recordVideoActivity,
  resolveVideoPrompt,
  saveActivitySelfCheck,
  setPredictionOutcome,
  setVideoNoteArchived,
  setVideoPauseMode,
  startVideoSession,
  videoSessionEvent,
  type VideoSession,
} from '@/lib/ipc/videoSessions';

export const VIDEO_SESSION_KEY = ['video-session'] as const;
const sessionKey = (id: number) => [...VIDEO_SESSION_KEY, 'session', id] as const;

export const useVideoSetup = (domainId: string | null) =>
  useQuery({ queryKey: [...VIDEO_SESSION_KEY, 'setup', domainId], queryFn: () => getVideoSetup(domainId!), enabled: domainId !== null });
export const useOpenVideoSession = () => useQuery({ queryKey: [...VIDEO_SESSION_KEY, 'open'], queryFn: getOpenVideoSession });
export const useVideoSession = (id: number) => useQuery({ queryKey: sessionKey(id), queryFn: () => getVideoSession(id) });

function useSessionWrite<I>(fn: (input: I) => Promise<VideoSession>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (s) => {
      qc.setQueryData(sessionKey(s.id), s);
      void qc.invalidateQueries({ queryKey: [...VIDEO_SESSION_KEY, 'open'] });
    },
  });
}

export const useStartVideoSession = () => useSessionWrite(startVideoSession);
export const useVideoEvent = () =>
  useSessionWrite(({ id, event, position }: { id: number; event: 'pause' | 'resume'; position: number }) => videoSessionEvent(id, event, position));
export const usePauseMode = () =>
  useSessionWrite(({ id, interval, keys, position }: { id: number; interval: number | null; keys: string[] | null; position: number }) =>
    setVideoPauseMode(id, interval, keys, position),
  );
export const useResolvePrompt = () =>
  useSessionWrite(({ id, position, action }: { id: number; position: number; action: 'skip' | 'snooze' }) => resolveVideoPrompt(id, position, action));
export const useAddNote = () => useSessionWrite(({ id, ...input }: { id: number; at: string; kind: 'note' | 'question' | 'concept' | 'verify'; body: string }) => addVideoNote(id, input));
export const useArchiveNote = () => useSessionWrite(({ noteId, archived }: { noteId: number; archived: boolean }) => setVideoNoteArchived(noteId, archived));
export const useFinishSession = () =>
  useSessionWrite(({ id, reflection, position }: { id: number; reflection: string; position: number | null }) => finishVideoSession(id, reflection, position));

function useActivityWrite<I, R>(fn: (input: I) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => void qc.invalidateQueries({ queryKey: [...VIDEO_SESSION_KEY, 'session'] }),
  });
}
export const useRecordActivity = () => useActivityWrite(recordVideoActivity);
export const useSelfCheck = () =>
  useActivityWrite(({ activityId, ...check }: { activityId: number; criteria: string[]; recall: 'main' | 'partial' | 'none' | null }) =>
    saveActivitySelfCheck(activityId, check),
  );
export const usePredictionOutcome = () =>
  useActivityWrite(({ activityId, outcome }: { activityId: number; outcome: 'correct' | 'partial' | 'wrong' }) => setPredictionOutcome(activityId, outcome));
