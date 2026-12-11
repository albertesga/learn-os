import { z } from 'zod';
import { call } from './core';
import { localOffsetMinutes } from './review';

const reasonSchema = z.object({ rule: z.string(), text: z.string() });

export const planBlockSchema = z.object({
  id: z.string(),
  kind: z.enum(['review', 'new', 'skill']),
  domainId: z.string(),
  domainName: z.string(),
  minutes: z.number().int(),
  entryKind: z.string(),
  title: z.string(),
  linkedKind: z.string().nullable(),
  linkedId: z.number().int().nullable(),
  reasons: z.array(reasonSchema),
});
export type PlanBlock = z.infer<typeof planBlockSchema>;

export const planSchema = z.object({
  date: z.string(),
  status: z.enum(['ready', 'rest', 'no_profile']),
  budgetMinutes: z.number().int(),
  plannedMinutes: z.number().int(),
  blocks: z.array(planBlockSchema),
  notes: z.array(z.string()),
  light: z.boolean(),
});
export type DailyPlan = z.infer<typeof planSchema>;

export interface AcceptBlock {
  kindKey: string;
  domainId: string | null;
  title: string;
  minutes: number;
  linkedKind?: string | null;
  linkedId?: number | null;
  notes?: string;
}

export const recommendationSchema = z.object({
  ruleKey: z.string(),
  ruleName: z.string(),
  condition: z.string(),
  subjectKind: z.string(),
  subjectId: z.string(),
  title: z.string(),
  why: z.array(reasonSchema),
  action: z.object({
    screen: z.string(),
    label: z.string(),
    targetId: z.number().int().nullable(),
    targetIds: z.array(z.number().int()),
  }),
  fingerprint: z.string(),
});
export type Recommendation = z.infer<typeof recommendationSchema>;

export const recommendationsSchema = z.object({
  items: z.array(recommendationSchema),
  more: z.number().int(),
  total: z.number().int(),
});
export type Recommendations = z.infer<typeof recommendationsSchema>;

export interface FeedbackInput {
  ruleKey: string;
  subjectKind: string;
  subjectId: string;
  fingerprint: string;
  untilOn?: string | null;
}

const off = () => ({ utcOffsetMinutes: localOffsetMinutes() });

export const getDailyPlan = (date?: string) => call('get_daily_plan', { date: date ?? null, ...off() }, planSchema);
export const getLightPlan = (date?: string) => call('get_light_plan', { date: date ?? null, ...off() }, planSchema);
export const acceptPlanBlocks = (date: string, blocks: AcceptBlock[]) =>
  call('accept_plan_blocks', { date, blocks }, z.array(z.number().int()));
export const getRecommendations = (showAll = false) => call('get_recommendations', { showAll, ...off() }, recommendationsSchema);
export const dismissRecommendation = (input: FeedbackInput) => call('dismiss_recommendation', { input }, z.null());
export const snoozeRecommendation = (input: FeedbackInput) => call('snooze_recommendation', { input, ...off() }, z.null());
