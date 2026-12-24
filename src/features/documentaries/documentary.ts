import type { Documentary } from '@/lib/ipc/documentaries';
import { emptyLearningSource, type LearningSourceInput } from '@/lib/ipc/sources';
import type { DomainPath } from '@/lib/ipc/starterPack';
import type { VideoSourceInput } from '@/lib/ipc/video';
import { topicGroups } from '@/features/path/topic';
import { plain } from '@/lib/text';

export const KIND_LABELS: Record<Documentary['kind'], string> = { documentary: 'Documental', lecture: 'Conferencia', talk: 'Charla', lesson: 'Lección en vídeo' };

const LANGUAGE_LABELS = { es: null, ca: 'En catalán', en: 'En inglés' } as const;
export const languageLabel = (d: Documentary) => d.watch && LANGUAGE_LABELS[d.watch.language];

/** Minutes between pauses: a short video needs them closer. A convention; it can be changed in the session. */
export const pauseMinutes = (minutes: number | null, usual: number | null) => (minutes !== null && minutes < 20 ? 5 : (usual ?? 10));

const minutesText = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${m} min`;
};

/** «52 min», «6 capítulos de 52 min»… Null when its page does not say. */
export function durationText({ minutes, episodes }: Pick<Documentary, 'minutes' | 'episodes'>): string | null {
  if (episodes !== null && episodes > 1) return `${episodes} capítulos${minutes === null ? '' : ` de ${minutesText(minutes)}`}`;
  return minutes === null ? null : minutesText(minutes);
}

/** «Documental de Werner Herzog, 2010». */
export const creditText = (d: Documentary) => `${KIND_LABELS[d.kind]}${d.by ? ` de ${d.by}` : ''}${d.year ? `, ${d.year}` : ''}`;

/** Its free video; without one, its page. The catalog guarantees that one of them is there. */
export const linkOf = (d: Documentary) => d.watch?.url ?? d.filmaffinity?.url ?? '';

/** The documentary as a video source of the library: only its data and its link. */
export function toSource(d: Documentary): { input: LearningSourceInput; video: VideoSourceInput } {
  // The library has no kind for a short lesson.
  const kind = d.kind === 'lesson' ? 'other' : d.kind;
  return {
    input: { ...emptyLearningSource('video'), title: d.title, author: d.by ?? d.watch?.channel ?? '', url: linkOf(d), mediaKind: kind },
    video: { videoKind: kind, location: 'web', localPath: '', duration: d.minutes === null ? '' : String(d.minutes * 60), language: d.watch?.language ?? '' },
  };
}

export interface Shelf {
  /** Block of the path; null when the domain has none. */
  era: string | null;
  items: Documentary[];
}

/** Documentaries of a domain in the order of its path, by block. Each one goes with its first topic, the free ones first. */
export function shelves(path: DomainPath, items: Documentary[], query = ''): Shelf[] {
  // Every word counts, in any order.
  const words = plain(query).split(/\s+/).filter(Boolean);
  const titles = new Map(path.modules.map((m) => [m.key, m.title]));
  const found = items.filter((d) => {
    if (d.domainId !== path.domainId) return false;
    const text = plain([d.title, d.by ?? '', d.watch?.channel ?? '', d.about, ...d.modules.map((m) => titles.get(m) ?? '')].join(' '));
    return words.every((w) => text.includes(w));
  });
  return topicGroups(path)
    .map((g) => ({ era: g.era, items: g.topics.flatMap((t) => found.filter((d) => d.modules[0] === t.module.key).sort((a, b) => Number(!a.watch) - Number(!b.watch))) }))
    .filter((s) => s.items.length > 0);
}
