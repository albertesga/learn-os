import type { SkillDue, SkillPlan, SkillQueue } from '@/lib/ipc/skills';

export const fakeSettings = () => ({ maxPerDay: 3, failFactor: 0.5, partialFactor: 0.75, ladder: [1, 3, 7, 14, 30], suggestAfter: 2, suggestRatio: 0.8 });

export const fakePlan = (over: Partial<SkillPlan> = {}): SkillPlan => ({
  id: 1,
  skillKey: 'speaking',
  skillLabel: 'Speaking',
  domainId: 'english',
  goal: 'contar mi fin de semana 2 minutos sin parar',
  frequencyPerWeek: 3,
  difficulty: 2,
  assessmentKey: 'en_oral_rubric',
  methodKeys: ['en_speaking'],
  targetRepetitions: null,
  referenceAttemptId: null,
  status: 'active',
  repetitionsDone: 0,
  lastAttemptId: null,
  lastOutcome: null,
  lastPracticedAt: null,
  nextDueAt: '2026-12-10T00:00:00.000Z',
  nextReason: 'Sin prácticas todavía: pendiente hoy',
  createdAt: '2026-12-10T10:00:00.000Z',
  updatedAt: '2026-12-10T10:00:00.000Z',
  ...over,
});

export const fakeDue = (over: Partial<SkillDue> = {}): SkillDue => ({
  kind: 'plan',
  planId: 1,
  promptId: null,
  itemId: null,
  title: 'Speaking · english',
  skillKey: 'speaking',
  skillLabel: 'Speaking',
  domainId: 'english',
  methodKeys: ['en_speaking'],
  assessmentKey: 'en_oral_rubric',
  goal: 'contar mi fin de semana 2 minutos sin parar',
  difficulty: 2,
  dueAt: '2026-12-10T00:00:00.000Z',
  overdueRatio: 1.4,
  reason: 'Última práctica: fallo hace 3 días. Plan de 3 por semana, intervalo calculado: 2 d',
  lastAttemptId: null,
  repetitionsDone: null,
  targetRepetitions: null,
  ...over,
});

export const fakeSkillQueue = (over: Partial<SkillQueue> = {}): SkillQueue => ({
  today: [fakeDue()],
  deferred: [],
  suggestions: [],
  doneToday: 0,
  remaining: 3,
  explanation: null,
  settings: fakeSettings(),
  ...over,
});
