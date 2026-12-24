import type { Documentary } from '@/lib/ipc/documentaries';
import { emptyLearningSource, type LearningSourceInput } from '@/lib/ipc/sources';
import type { DomainPath } from '@/lib/ipc/starterPack';
import type { VideoSourceInput } from '@/lib/ipc/video';
import { topicGroups } from '@/features/path/topic';
import { plain } from '@/lib/text';

export const KIND_LABELS: Record<Documentary['kind'], string> = { documentary: 'Documental', lecture: 'Conferencia', talk: 'Charla' };

/** Minutes between pauses: a short video needs them closer. A convention; it can be changed in the session. */
export const pauseMinutes = (minutes: number, usual: number | null) => (minutes < 20 ? 5 : (usual ?? 10));

export const durationText = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${m} min`;
};

/** The documentary as a video source of the library: only its data and its link. */
export function toSource(d: Documentary): { input: LearningSourceInput; video: VideoSourceInput } {
  return {
    input: { ...emptyLearningSource('video'), title: d.title, author: d.channel, url: d.url, mediaKind: d.kind },
    video: { videoKind: d.kind, location: 'web', localPath: '', duration: String(d.minutes * 60), language: d.language },
  };
}

export interface Shelf {
  /** Block of the path; null when the domain has none. */
  era: string | null;
  items: Documentary[];
}

/** Documentaries of a domain in the order of its path, by block. Each one goes with its first topic. */
export function shelves(path: DomainPath, items: Documentary[], query = ''): Shelf[] {
  const q = plain(query.trim());
  const titles = new Map(path.modules.map((m) => [m.key, m.title]));
  const found = items.filter(
    (d) => d.domainId === path.domainId && (!q || plain([d.title, d.channel, d.about, ...d.modules.map((m) => titles.get(m) ?? '')].join(' ')).includes(q)),
  );
  return topicGroups(path)
    .map((g) => ({ era: g.era, items: g.topics.flatMap((t) => found.filter((d) => d.modules[0] === t.module.key)) }))
    .filter((s) => s.items.length > 0);
}
