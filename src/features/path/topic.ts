import type { DomainPath, ModuleStatus } from '@/lib/ipc/starterPack';

export type TopicState = 'done' | 'started' | 'todo';

/** Done = every card of the topic was recalled; started = its cards are in the library and some were studied. */
export function topicState(m: ModuleStatus): TopicState {
  if (m.imported && m.cardCount > 0 && m.remembered >= m.cardCount) return 'done';
  return m.imported && (m.remembered > 0 || m.pendingNew < m.cardCount) ? 'started' : 'todo';
}

export const STATE_LABELS: Record<TopicState, string> = { done: 'recordado', started: 'en curso', todo: 'por empezar' };

export interface TopicGroup {
  era: string | null;
  topics: { module: ModuleStatus; title: string }[];
}

/** Topics of a domain grouped by era; the title loses the era prefix that the group already shows. */
export function topicGroups(path: DomainPath): TopicGroup[] {
  const groups: TopicGroup[] = [];
  for (const m of path.modules) {
    const last = groups.at(-1);
    const topic = { module: m, title: shortTitle(m) };
    if (last && last.era === m.era) last.topics.push(topic);
    else groups.push({ era: m.era, topics: [topic] });
  }
  return groups;
}

export const shortTitle = (m: Pick<ModuleStatus, 'title' | 'era'>) => (m.era && m.title.startsWith(`${m.era} · `) ? m.title.slice(m.era.length + 3) : m.title);

/** What a block shows when it is closed: how many cards were recalled and the levels its topics cover. */
export function groupSummary(g: TopicGroup): { remembered: number; total: number; done: number; level: string | null } {
  const modules = g.topics.map((t) => t.module);
  const levels = [...new Set(modules.flatMap((m) => m.level?.split('–') ?? []))].sort();
  return {
    remembered: modules.reduce((n, m) => n + Math.min(m.remembered, m.cardCount), 0),
    total: modules.reduce((n, m) => n + m.cardCount, 0),
    done: modules.filter((m) => topicState(m) === 'done').length,
    level: levels.length > 1 ? `${levels[0]}–${levels.at(-1)}` : (levels[0] ?? null),
  };
}
