/** Pure helpers for the video player UI. Display-only: marks and chapters are stored by the backend. */

export interface ChapterLike {
  id: number;
  seconds: number;
  label: string;
}

/** The chapter in force at `seconds`: the last one starting at or before it (mirrors the backend rule). */
export function chapterAt<T extends ChapterLike>(chapters: readonly T[], seconds: number): T | null {
  let best: T | null = null;
  for (const c of chapters) {
    if (c.seconds <= seconds && (!best || c.seconds > best.seconds || (c.seconds === best.seconds && c.id > best.id))) best = c;
  }
  return best;
}

/** Position of the viewing clock: the anchor plus the time elapsed while it was running. */
export const clockPosition = (anchorSeconds: number, runningMs: number) => anchorSeconds + Math.floor(runningMs / 1000);

export const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2] as const;
export const SKIP_SECONDS = 10;

/** Index of the transcript segment in force at `position`: the last timed one that has started. */
export function currentSegmentIndex(starts: readonly (number | null)[], position: number): number | null {
  let best: number | null = null;
  starts.forEach((s, i) => {
    if (s != null && s <= position && (best == null || s >= (starts[best] ?? -1))) best = i;
  });
  return best;
}
