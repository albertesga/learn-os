import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';
import { clockPosition } from '@/lib/domain/video';
import type { LearningSourceInput } from '@/lib/ipc/sources';
import {
  addVideoMarker,
  createVideoSource,
  getVideoPlayer,
  updateVideoSource,
  type MarkerKind,
  type VideoPlayer,
  type VideoSourceInput,
} from '@/lib/ipc/video';
import { SOURCES_KEY } from '@/features/sources/useSources';

export const VIDEO_KEY = ['video'] as const;
const playerKey = (id: number) => [...VIDEO_KEY, 'player', id] as const;

export const useVideoPlayer = (id: number | null) =>
  useQuery({ queryKey: playerKey(id ?? 0), queryFn: () => getVideoPlayer(id!), enabled: id != null });

function usePlayerMutation<V>(fn: (v: V) => Promise<VideoPlayer>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (p) => {
      qc.setQueryData(playerKey(p.source.id), p);
      void qc.invalidateQueries({ queryKey: SOURCES_KEY });
    },
  });
}

export const useCreateVideoSource = () =>
  usePlayerMutation(({ input, video }: { input: LearningSourceInput; video: VideoSourceInput }) => createVideoSource(input, video));
export const useUpdateVideoSource = () =>
  usePlayerMutation(({ id, input, video }: { id: number; input: LearningSourceInput; video: VideoSourceInput }) =>
    updateVideoSource(id, input, video),
  );
export const useAddMarker = () =>
  usePlayerMutation(({ sourceId, kind, at, label, notes }: { sourceId: number; kind: MarkerKind; at: string; label?: string; notes?: string }) =>
    addVideoMarker(sourceId, kind, at, label ?? '', notes ?? ''),
  );

/**
 * Viewing clock for videos the app cannot read the position from (YouTube iframe, other platforms,
 * videos opened outside): the user starts, pauses and adjusts it. Time is measured with Date.now()
 * so a throttled interval does not drift.
 */
export function useViewingClock() {
  const [anchor, setAnchor] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (startedAt == null) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [startedAt]);

  const position = startedAt == null ? anchor : clockPosition(anchor, Math.max(0, now - startedAt));
  const start = useCallback(() => {
    const t = Date.now();
    setNow(t);
    setStartedAt((s) => s ?? t);
  }, []);
  const pause = useCallback(() => {
    if (startedAt == null) return;
    setAnchor((a) => clockPosition(a, Date.now() - startedAt));
    setStartedAt(null);
  }, [startedAt]);
  const set = useCallback((seconds: number) => {
    const t = Date.now();
    setAnchor(Math.max(0, Math.floor(seconds)));
    setNow(t);
    setStartedAt((s) => (s == null ? null : t));
  }, []);
  return { position, running: startedAt != null, start, pause, set };
}
