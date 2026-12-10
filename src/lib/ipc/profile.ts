import { z } from 'zod';
import { call } from './core';

export const sessionTypeSchema = z.enum(['focus', 'video', 'walk_talk']);
export type SessionType = z.infer<typeof sessionTypeSchema>;

const issueSchema = z.object({ path: z.string(), message: z.string() });
export type Issue = z.infer<typeof issueSchema>;

export const domainOptionSchema = z.object({
  id: z.number().int(),
  groupKey: z.string(),
  key: z.string(),
  label: z.string(),
  isBuiltin: z.boolean(),
});
export type DomainOption = z.infer<typeof domainOptionSchema>;

export const learningDomainSchema = z.object({
  id: z.string(),
  name: z.string(),
  isBuiltin: z.boolean(),
  options: z.array(domainOptionSchema),
});
export type LearningDomain = z.infer<typeof learningDomainSchema>;

export const domainConfigSchema = z.object({
  domainId: z.string(),
  isSelected: z.boolean(),
  priorityRank: z.number().int().nullable(),
  interestLevel: z.number().int(),
  perceivedLevel: z.number().int().nullable(),
  desiredOutcome: z.string(),
  weeklyMinutes: z.number().int(),
  preferredFormat: sessionTypeSchema,
  studyMaterial: z.string(),
  selectedOptions: z.array(z.object({ optionId: z.number().int(), importance: z.number().int().nullable() })),
});
export type DomainConfig = z.infer<typeof domainConfigSchema>;

export const levelGoalSchema = z.object({
  domainId: z.string(),
  skillKey: z.string().nullable(),
  framework: z.string().nullable(),
  currentLevel: z.string().nullable(),
  targetLevel: z.string().nullable(),
});
export type LevelGoal = z.infer<typeof levelGoalSchema>;

export const availabilityDaySchema = z.object({
  dayOfWeek: z.number().int(),
  isStudyDay: z.boolean(),
  availableMinutes: z.number().int(),
});
export type AvailabilityDay = z.infer<typeof availabilityDaySchema>;

export const sessionPreferenceSchema = z.object({
  sessionType: sessionTypeSchema,
  enabled: z.boolean(),
  defaultMinutes: z.number().int(),
  preferredDays: z.array(z.number().int()),
  defaultActivity: z.string(),
  sources: z.array(z.string()),
});
export type SessionPreference = z.infer<typeof sessionPreferenceSchema>;

export const learningBudgetSchema = z.object({
  dailyMinutes: z.number().int(),
  sessionsPerWeek: z.number().int(),
  weeklyMinutes: z.number().int(),
  reviewSharePct: z.number().int(),
  maxNewConcepts: z.number().int(),
});
export type LearningBudget = z.infer<typeof learningBudgetSchema>;

export const profileDataSchema = z.object({
  profile: z.object({
    nickname: z.string(),
    uiLanguage: z.string(),
    preferredTimeSlots: z.array(z.string()),
  }),
  domainConfigs: z.array(domainConfigSchema),
  goals: z.array(levelGoalSchema),
  availability: z.array(availabilityDaySchema),
  sessions: z.array(sessionPreferenceSchema),
  budget: learningBudgetSchema,
});
export type ProfileData = z.infer<typeof profileDataSchema>;

export const learningProfileSchema = z.object({
  data: profileDataSchema,
  catalog: z.array(learningDomainSchema),
  onboardingStep: z.number().int(),
  onboardingCompletedAt: z.string().nullable(),
});
export type LearningProfile = z.infer<typeof learningProfileSchema>;

export const saveResultSchema = z.object({ profile: learningProfileSchema, warnings: z.array(issueSchema) });
export type SaveResult = z.infer<typeof saveResultSchema>;

export const snapshotMetaSchema = z.object({
  id: z.number().int(),
  createdAt: z.string(),
  schemaVersion: z.number().int(),
});

export interface SaveProfileInput {
  data: ProfileData;
  completedStep: number;
  complete: boolean;
}

export const getLearningProfile = () => call('get_learning_profile', {}, learningProfileSchema);

export const saveLearningProfile = (input: SaveProfileInput) =>
  call('save_learning_profile', { input }, saveResultSchema);

export const createCustomDomain = (name: string) =>
  call('create_custom_domain', { input: { name } }, learningDomainSchema);

export const addDomainOption = (domainId: string, groupKey: string, label: string) =>
  call('add_domain_option', { input: { domainId, groupKey, label } }, domainOptionSchema);

export const listProfileSnapshots = (limit = 50) =>
  call('list_profile_snapshots', { limit }, z.array(snapshotMetaSchema));
