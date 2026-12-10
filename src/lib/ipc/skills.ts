import { z } from 'zod';
import { call } from './core';
import { localOffsetMinutes } from './review';

export const practiceSkillSchema = z.object({
  key: z.string(),
  label: z.string(),
  description: z.string(),
  domains: z.array(z.string()),
  methodKeys: z.array(z.string()),
});
export type PracticeSkill = z.infer<typeof practiceSkillSchema>;

export const skillPlanSchema = z.object({
  id: z.number().int(),
  skillKey: z.string(),
  skillLabel: z.string(),
  domainId: z.string(),
  goal: z.string(),
  frequencyPerWeek: z.number().int(),
  difficulty: z.number().int(),
  assessmentKey: z.string(),
  methodKeys: z.array(z.string()),
  targetRepetitions: z.number().int().nullable(),
  referenceAttemptId: z.number().int().nullable(),
  status: z.enum(['active', 'paused', 'completed']),
  repetitionsDone: z.number().int(),
  lastAttemptId: z.number().int().nullable(),
  lastOutcome: z.string().nullable(),
  lastPracticedAt: z.string().nullable(),
  nextDueAt: z.string().nullable(),
  nextReason: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type SkillPlan = z.infer<typeof skillPlanSchema>;

export interface PlanInput {
  skillKey: string;
  domainId: string;
  goal: string;
  frequencyPerWeek: number;
  difficulty: number;
  assessmentKey: string;
  targetRepetitions?: number | null;
}

export const skillSettingsSchema = z.object({
  maxPerDay: z.number().int(),
  failFactor: z.number(),
  partialFactor: z.number(),
  ladder: z.array(z.number().int()),
  suggestAfter: z.number().int(),
  suggestRatio: z.number(),
});
export type SkillSettings = z.infer<typeof skillSettingsSchema>;

const skillDueSchema = z.object({
  kind: z.enum(['plan', 'prompt']),
  planId: z.number().int().nullable(),
  promptId: z.number().int().nullable(),
  itemId: z.number().int().nullable(),
  title: z.string(),
  skillKey: z.string().nullable(),
  skillLabel: z.string().nullable(),
  domainId: z.string(),
  methodKeys: z.array(z.string()),
  assessmentKey: z.string().nullable(),
  goal: z.string(),
  difficulty: z.number().int().nullable(),
  dueAt: z.string(),
  overdueRatio: z.number(),
  reason: z.string(),
  lastAttemptId: z.number().int().nullable(),
  repetitionsDone: z.number().int().nullable(),
  targetRepetitions: z.number().int().nullable(),
});
export type SkillDue = z.infer<typeof skillDueSchema>;

const skillQueueSchema = z.object({
  today: z.array(skillDueSchema),
  deferred: z.array(skillDueSchema),
  suggestions: z.array(
    z.object({
      planId: z.number().int(),
      title: z.string(),
      direction: z.enum(['up', 'down']),
      from: z.number().int(),
      to: z.number().int(),
      message: z.string(),
    }),
  ),
  doneToday: z.number().int(),
  remaining: z.number().int(),
  explanation: z.string().nullable(),
  settings: skillSettingsSchema,
});
export type SkillQueue = z.infer<typeof skillQueueSchema>;

const practiceLogSchema = z.object({
  id: z.number().int(),
  attemptId: z.number().int(),
  outcome: z.string(),
  rubricRatio: z.number().nullable(),
  difficulty: z.number().int().nullable(),
  occurredAt: z.string(),
  nextDueAt: z.string(),
  ladderStep: z.number().int().nullable(),
  reason: z.unknown(),
});
export type SkillPracticeLog = z.infer<typeof practiceLogSchema>;

const planHistorySchema = z.object({
  practices: z.array(practiceLogSchema),
  edits: z.array(z.object({ createdAt: z.string(), reason: z.string(), snapshot: z.record(z.string(), z.unknown()) })),
});

export const OUTCOME_LABELS: Record<string, string> = { success: 'Acierto', partial: 'Parcial', fail: 'Fallo' };

export const listPracticeSkills = () => call('list_practice_skills', {}, z.array(practiceSkillSchema));
export const listSkillPlans = (domainId?: string | null) => call('list_skill_plans', { domainId: domainId ?? null }, z.array(skillPlanSchema));
export const createSkillPlan = (input: PlanInput) => call('create_skill_plan', { input }, skillPlanSchema);
export const updateSkillPlan = (id: number, input: PlanInput) => call('update_skill_plan', { id, input }, skillPlanSchema);
export const setSkillPlanStatus = (id: number, status: 'active' | 'paused') => call('set_skill_plan_status', { id, status }, skillPlanSchema);
export const getSkillQueue = (domainId?: string | null) =>
  call('get_skill_queue', { domainId: domainId ?? null, utcOffsetMinutes: localOffsetMinutes() }, skillQueueSchema);
export const getSkillPlanHistory = (planId: number) => call('get_skill_plan_history', { planId }, planHistorySchema);
export const logPromptPractice = (promptId: number, attemptId: number) =>
  call('log_prompt_practice', { promptId, attemptId }, z.object({ nextDueAt: z.string(), intervalDays: z.number().int(), ladderStep: z.number().int() }));
export const getSkillSettings = () => call('get_skill_settings', {}, skillSettingsSchema);
export const updateSkillSettings = (settings: SkillSettings) => call('update_skill_settings', { settings }, skillSettingsSchema);
