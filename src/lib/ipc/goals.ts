import { z } from 'zod';
import { call } from './core';
import { localOffsetMinutes } from './review';

export const measureKindSchema = z.enum(['cards_created', 'cards_status', 'practice_successes', 'manual_checks']);
export type MeasureKind = z.infer<typeof measureKindSchema>;

export const MEASURE_LABELS: Record<MeasureKind, string> = {
  cards_created: 'Tarjetas creadas',
  cards_status: 'Tarjetas que alcanzan un estado',
  practice_successes: 'Prácticas con resultado correcto',
  manual_checks: 'Comprobaciones manuales',
};

export const GOAL_STATUS_LABELS = {
  active: 'Activo',
  paused: 'En pausa',
  achieved: 'Logrado',
  abandoned: 'Abandonado',
} as const;
export type GoalStatus = keyof typeof GOAL_STATUS_LABELS;

export const PRIORITY_LABELS = { 1: 'Baja', 2: 'Normal', 3: 'Alta' } as const;

const measureSchema = z.object({
  cardTypeKey: z.string().nullable().optional(),
  topicId: z.number().int().nullable().optional(),
  minStatus: z.string().nullable().optional(),
  methodKey: z.string().nullable().optional(),
  linkedCards: z.boolean().optional(),
});
export type Measure = z.infer<typeof measureSchema>;

const deadlineSchema = z.discriminatedUnion('state', [
  z.object({ state: z.literal('none') }),
  z.object({ state: z.literal('pace'), perWeek: z.number(), daysLeft: z.number().int() }),
  z.object({ state: z.literal('passed') }),
  z.object({ state: z.literal('achieved') }),
]);

export const goalSchema = z.object({
  id: z.number().int(),
  domainId: z.string(),
  title: z.string(),
  startLevel: z.string(),
  targetValue: z.number().int(),
  unit: z.string(),
  deadlineOn: z.string().nullable(),
  priority: z.number().int(),
  status: z.enum(['active', 'paused', 'achieved', 'abandoned']),
  measureKind: measureKindSchema,
  measure: measureSchema,
  startedOn: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  milestones: z.array(
    z.object({
      id: z.number().int(),
      title: z.string(),
      targetValue: z.number().int().nullable(),
      doneAt: z.string().nullable(),
      reached: z.boolean(),
    }),
  ),
  cardIds: z.array(z.number().int()),
  skillKeys: z.array(z.string()),
  checks: z.array(
    z.object({
      id: z.number().int(),
      occurredOn: z.string(),
      note: z.string(),
      rubricRatio: z.number().nullable(),
      voidsId: z.number().int().nullable(),
      voided: z.boolean(),
      createdAt: z.string(),
    }),
  ),
  progress: z.object({ current: z.number().int(), target: z.number().int(), explanation: z.string() }),
  deadline: deadlineSchema,
});
export type Goal = z.infer<typeof goalSchema>;

export const goalTemplateSchema = z.object({
  key: z.string(),
  domainId: z.string(),
  title: z.string(),
  unit: z.string(),
  targetValue: z.number().int(),
  measureKind: measureKindSchema,
  cardTypeKey: z.string().nullable(),
  minStatus: z.string().nullable(),
  skillKey: z.string().nullable(),
  methodKey: z.string().nullable(),
  topicId: z.number().int().nullable(),
  activeGoalId: z.number().int().nullable(),
});
export type GoalTemplate = z.infer<typeof goalTemplateSchema>;

const historySchema = z.array(
  z.object({ id: z.number().int(), createdAt: z.string(), snapshot: z.record(z.string(), z.unknown()) }),
);

export interface GoalInput {
  domainId: string;
  title: string;
  startLevel: string;
  targetValue: number;
  unit: string;
  deadlineOn: string | null;
  priority: number;
  measureKind: MeasureKind;
  measure: Measure;
  startedOn?: string | null;
  milestones: { id?: number | null; title: string; targetValue: number | null }[];
  cardIds: number[];
  skillKeys: string[];
}

const off = () => ({ utcOffsetMinutes: localOffsetMinutes() });

export const listGoals = (domainId?: string | null, status?: GoalStatus | null) =>
  call('list_goals', { domainId: domainId ?? null, status: status ?? null, ...off() }, z.array(goalSchema));
export const saveGoal = (id: number | null, input: GoalInput) =>
  call('save_goal', { id, input, ...off() }, goalSchema);
export const setGoalStatus = (id: number, status: GoalStatus) =>
  call('set_goal_status', { id, status, ...off() }, goalSchema);
export const setMilestoneDone = (milestoneId: number, done: boolean) =>
  call('set_milestone_done', { milestoneId, done, ...off() }, goalSchema);
export const addGoalCheck = (goalId: number, note: string, rubricRatio?: number | null) =>
  call('add_goal_check', { goalId, occurredOn: null, note, rubricRatio: rubricRatio ?? null, ...off() }, goalSchema);
export const voidGoalCheck = (checkId: number) => call('void_goal_check', { checkId, ...off() }, goalSchema);
export const getGoalHistory = (goalId: number) => call('get_goal_history', { goalId }, historySchema);
export const listGoalTemplates = (domainId?: string | null) =>
  call('list_goal_templates', { domainId: domainId ?? null }, z.array(goalTemplateSchema));
