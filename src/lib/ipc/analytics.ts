import { z } from 'zod';
import { call } from './core';
import { localOffsetMinutes } from './review';

export const PERIODS = ['d7', 'd30', 'd90', 'm6', 'y1', 'all'] as const;
export type Period = (typeof PERIODS)[number];
export const PERIOD_LABELS: Record<Period, string> = {
  d7: '7 días',
  d30: '30 días',
  d90: '90 días',
  m6: '6 meses',
  y1: '1 año',
  all: 'Todo el tiempo',
};

export const KIND_LABELS = {
  consumption: 'Consumo',
  recall: 'Recuerdo',
  application: 'Aplicación',
  activity: 'Actividad',
} as const;
const kindSchema = z.enum(['consumption', 'recall', 'application', 'activity']);

export const TREND_LABELS = {
  insufficient: 'Datos insuficientes',
  no_detectable_change: 'Sin cambio detectable',
  improvement: 'Mejora',
  decline: 'Descenso',
} as const;

const intervalSchema = z.object({ low: z.number(), high: z.number() });
export const comparisonModel = z.object({
  currentSuccesses: z.number(),
  currentN: z.number(),
  previousSuccesses: z.number(),
  previousN: z.number(),
  currentRate: z.number().nullable(),
  previousRate: z.number().nullable(),
  absoluteChange: z.number().nullable(),
  differenceInterval: intervalSchema.nullable(),
  trend: z.enum(['insufficient', 'no_detectable_change', 'improvement', 'decline']),
  minObservations: z.number(),
});
export type Comparison = z.infer<typeof comparisonModel>;

const valueSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('count'),
    current: z.number(),
    previous: z.number().nullable(),
    absoluteChange: z.number().nullable(),
  }),
  z.object({ type: z.literal('proportion'), comparison: comparisonModel }),
  z.object({ type: z.literal('no_data') }),
]);

export const indicatorSchema = z.object({
  key: z.string(),
  label: z.string(),
  kind: kindSchema,
  unit: z.string(),
  description: z.string(),
  value: valueSchema,
});
export type Indicator = z.infer<typeof indicatorSchema>;

const windowsSchema = z.object({
  currentStart: z.number(),
  currentEnd: z.number(),
  previousStart: z.number().nullable(),
  previousEnd: z.number().nullable(),
  days: z.number().nullable(),
});

export const domainAnalyticsSchema = z.object({
  domainId: z.string(),
  domainName: z.string(),
  period: z.enum(PERIODS).nullable(),
  windows: windowsSchema,
  groups: z.array(z.object({ kind: kindSchema, title: z.string(), indicators: z.array(indicatorSchema) })),
  practiceByDimension: z.array(z.object({ dimensionKey: z.string(), label: z.string(), comparison: comparisonModel })),
  rubrics: z.array(
    z.object({
      dimensionKey: z.string(),
      dimensionLabel: z.string(),
      n: z.number(),
      bands: z.array(z.number()).length(5),
      median: z.number().nullable(),
    }),
  ),
  rubricNote: z.string(),
  limitations: z.array(z.string()),
});
export type DomainAnalytics = z.infer<typeof domainAnalyticsSchema>;

export const crossDomainSchema = z.object({
  period: z.enum(PERIODS),
  windows: windowsSchema,
  domains: z.array(domainAnalyticsSchema),
  shared: z.array(indicatorSchema),
  plannedVsCompleted: z.object({ planned: z.number(), completed: z.number(), skippedOrDeferred: z.number() }),
  goals: z.object({ active: z.number(), achieved: z.number(), paused: z.number() }),
});
export type CrossDomain = z.infer<typeof crossDomainSchema>;

export const dashboardSchema = z.object({
  today: z.string(),
  plan: z.array(
    z.object({
      id: z.number(),
      title: z.string(),
      kindLabel: z.string(),
      domainId: z.string().nullable(),
      minutes: z.number(),
      status: z.string(),
    }),
  ),
  planPlanned: z.number(),
  planCompleted: z.number(),
  overdueReviews: z.array(z.object({ domainId: z.string(), domainName: z.string(), count: z.number() })),
  availableSessions: z.array(z.object({ key: z.string(), label: z.string(), launchScreen: z.string(), launchable: z.boolean() })),
  activeGoals: z.array(z.object({ id: z.number(), title: z.string(), domainId: z.string() })),
  recentCards: z.array(z.object({ id: z.number(), title: z.string(), domainId: z.string(), createdAt: z.string() })),
  recentActivity: z.array(z.object({ kind: z.string(), domainId: z.string().nullable(), label: z.string(), at: z.string() })),
});
export type Dashboard = z.infer<typeof dashboardSchema>;

const off = () => ({ utcOffsetMinutes: localOffsetMinutes() });

export const getDashboard = () => call('analytics_dashboard', off(), dashboardSchema);
export const getDomainAnalytics = (domainId: string, period: Period) =>
  call('analytics_domain', { domainId, period, ...off() }, domainAnalyticsSchema);
export const getCrossDomain = (period: Period) =>
  call('analytics_cross_domain', { period, ...off() }, crossDomainSchema);
