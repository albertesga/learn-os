import type { DailyPlan, PlanBlock, Recommendation, Recommendations } from '@/lib/ipc/planning';

export const fakeBlock = (over: Partial<PlanBlock> = {}): PlanBlock => ({
  id: 'review:english:0',
  kind: 'review',
  domainId: 'english',
  domainName: 'Inglés',
  minutes: 20,
  entryKind: 'focus',
  title: 'Repasar 14 tarjetas de Inglés',
  linkedKind: null,
  linkedId: null,
  reasons: [
    { rule: 'due_reviews', text: '14 repasos pendientes en Inglés (≈ 5 min).' },
    { rule: 'domain_weight', text: 'Inglés recibe 20 min por sus minutos semanales pendientes.' },
  ],
  ...over,
});

export const fakePlan = (over: Partial<DailyPlan> = {}): DailyPlan => ({
  date: '2026-12-10',
  status: 'ready',
  budgetMinutes: 60,
  plannedMinutes: 35,
  blocks: [fakeBlock(), fakeBlock({ id: 'skill:english:0', kind: 'skill', entryKind: 'practice', minutes: 15, title: 'Practicar Speaking (Inglés)', linkedKind: 'skill_plan', linkedId: 3 })],
  notes: ['Sobran 25 min: no hay más material pendiente que proponer hoy.'],
  light: false,
  ...over,
});

export const fakeRec = (over: Partial<Recommendation> = {}): Recommendation => ({
  ruleKey: 'overdue_review',
  ruleName: 'Repasos vencidos',
  condition: 'Hay repasos con fecha anterior a hoy.',
  subjectKind: 'review',
  subjectId: 'all',
  title: 'Tienes 30 repasos vencidos',
  why: [{ rule: 'overdue_review', text: '30 repasos vencidos; el más antiguo lleva 9 días.' }],
  action: { screen: 'review', label: 'Abrir repaso', targetId: null, targetIds: [] },
  fingerprint: 'abc',
  ...over,
});

export const fakeRecs = (items: Recommendation[] = [fakeRec()], more = 0): Recommendations => ({ items, more, total: items.length + more });
