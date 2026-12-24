import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SOURCES_KEY, useLearningSources } from '@/features/sources/useSources';
import { useVideoHistory } from '@/features/video/useConsolidation';
import { VIDEO_SESSION_KEY } from '@/features/video/useVideoSessions';
import { listDocumentaries, openDocumentaryPage, type Documentary } from '@/lib/ipc/documentaries';
import { createVideoSource } from '@/lib/ipc/video';
import { getVideoSetup, startVideoSession } from '@/lib/ipc/videoSessions';
import { linkOf, pauseMinutes, toSource } from './documentary';

export const useSavedVideoSources = () => useLearningSources({ kind: 'video', limit: 500 });
const ACTIVITIES = ['pause_recall', 'predict'];

export const useDocumentaries = () => useQuery({ queryKey: ['documentaries'], queryFn: listDocumentaries, staleTime: Infinity });

export const useOpenPage = () => useMutation({ mutationFn: (d: Documentary) => openDocumentaryPage(d.key) });

/** Links of the videos in the library and, of them, the ones already watched to the end of a session. */
export function useSavedVideos() {
  const sources = useSavedVideoSources();
  const history = useVideoHistory();
  const done = new Set(history.data?.filter((r) => r.status === 'completed').map((r) => r.sourceId));
  return {
    ready: sources.isSuccess,
    idByUrl: new Map(sources.data?.map((s) => [s.url, s.id])),
    watched: new Set(sources.data?.filter((s) => done.has(s.id)).map((s) => s.url)),
  };
}

/** Saves the documentary as a video source, if it is not one yet, and starts a session with its questions. */
export function useWatchDocumentary() {
  const qc = useQueryClient();
  const { idByUrl } = useSavedVideos();
  return useMutation({
    mutationFn: async (d: Documentary) => {
      const { input, video } = toSource(d);
      const sourceId = idByUrl.get(linkOf(d)) ?? (await createVideoSource(input, video)).source.id;
      const setup = await getVideoSetup(d.domainId);
      const session = await startVideoSession({
        sourceId,
        domainId: d.domainId,
        objective: d.questions.join('\n'),
        pauseIntervalMinutes: pauseMinutes(d.minutes, setup.pauseIntervalMinutes),
        activityKeys: setup.types.map((t) => t.key).filter((k) => ACTIVITIES.includes(k)),
      });
      return { sessionId: session.id, sourceId };
    },
    // Also after a failure: the source may have been saved before the session was refused.
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: SOURCES_KEY });
      void qc.invalidateQueries({ queryKey: VIDEO_SESSION_KEY });
    },
  });
}
