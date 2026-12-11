import { z } from 'zod';
import { call } from './core';
import { domainAnalyticsSchema } from './analytics';
import { localOffsetMinutes } from './review';

const findingSchema = z.object({
  ruleId: z.string(),
  domainId: z.string().nullable(),
  text: z.string(),
  data: z.string(),
  reference: z.string().nullable(),
});
export type Finding = z.infer<typeof findingSchema>;

const timelineEventSchema = z.object({
  date: z.string(),
  origin: z.enum(['derived', 'manual']),
  title: z.string(),
  domainId: z.string().nullable(),
  note: z.string(),
  milestoneId: z.number().nullable(),
});
export type TimelineEvent = z.infer<typeof timelineEventSchema>;

export const reportSchema = z.object({
  kind: z.enum(['monthly', 'yearly']),
  periodStart: z.string(),
  periodEnd: z.string(),
  activity: z.object({
    planned: z.number(),
    completed: z.number(),
    skippedOrDeferred: z.number(),
    focusSessions: z.number(),
    videoSessions: z.number(),
    reviews: z.number(),
    applications: z.number(),
    captured: z.number(),
  }),
  domains: z.array(domainAnalyticsSchema),
  statusReached: z.array(z.object({ domainId: z.string(), status: z.string(), count: z.number() })),
  applications: z.array(
    z.object({ itemId: z.number(), itemTitle: z.string(), domainId: z.string(), kind: z.string(), description: z.string(), occurredOn: z.string() }),
  ),
  goals: z.object({
    active: z.number(),
    achieved: z.number(),
    paused: z.number(),
    achievedInPeriod: z.array(z.object({ id: z.number(), title: z.string(), domainId: z.string() })),
  }),
  findings: z.object({ attention: z.array(findingSchema), suggestions: z.array(findingSchema) }),
  milestones: z.array(timelineEventSchema),
  yearly: z
    .object({
      capturedByMonth: z.array(z.object({ month: z.number(), domainId: z.string(), count: z.number() })),
      strongestRetention: z.array(z.object({ itemId: z.number(), title: z.string(), domainId: z.string(), intervalDays: z.number() })),
      englishSelfAssessments: z.array(z.object({ date: z.string(), domainId: z.string(), skillKey: z.string().nullable(), level: z.string() })),
      connectionsCreated: z.number(),
    })
    .nullable(),
});
export type Report = z.infer<typeof reportSchema>;

const storedSchema = z.object({ id: z.number(), generatedAt: z.string(), report: reportSchema });
export type StoredReport = z.infer<typeof storedSchema>;

const summarySchema = z.object({
  id: z.number(),
  kind: z.enum(['monthly', 'yearly']),
  periodStart: z.string(),
  periodEnd: z.string(),
  generatedAt: z.string(),
});
export type ReportSummary = z.infer<typeof summarySchema>;

const off = () => ({ utcOffsetMinutes: localOffsetMinutes() });

export const generateReport = (kind: 'monthly' | 'yearly', year: number, month?: number | null) =>
  call('generate_report', { kind, year, month: month ?? null, ...off() }, storedSchema);
export const listReports = () => call('list_reports', {}, z.array(summarySchema));
export const getReport = (id: number) => call('get_report', { id }, storedSchema);
export const listTimeline = (from?: string | null, to?: string | null) =>
  call('list_timeline', { from: from ?? null, to: to ?? null }, z.array(timelineEventSchema));
export const addMilestone = (input: { occurredOn: string; title: string; domainId?: string | null; note?: string; supersedesId?: number | null }) =>
  call('add_milestone', { occurredOn: input.occurredOn, title: input.title, domainId: input.domainId ?? null, note: input.note ?? '', supersedesId: input.supersedesId ?? null }, z.number());
