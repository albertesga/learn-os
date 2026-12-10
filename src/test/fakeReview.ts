import type { CardMemory, QueueItem, ReviewQueue, ReviewSettings } from '@/lib/ipc/review';
import { fakePrompt } from './fakePrompts';

export const fakeSettings = (over: Partial<ReviewSettings> = {}): ReviewSettings => ({
  maxReviewsPerDay: 100,
  maxMinutesPerDay: 30,
  newPerDay: 10,
  windows: [],
  desiredRetention: 0.9,
  maxIntervalDays: 365,
  relearnMinutes: 10,
  defaultSecondsPerReview: 20,
  domainPriority: {},
  utcOffsetMinutes: 0,
  ...over,
});

export const fakeQueueItem = (over: Partial<QueueItem> = {}): QueueItem => ({
  prompt: fakePrompt(),
  itemTitle: 'to make ends meet',
  domainId: 'english',
  isNew: false,
  dueAt: '2026-12-09T00:00:00.000Z',
  overdueRatio: 1.2,
  modelRetrievability: 0.85,
  ...over,
});

export const fakeQueue = (over: Partial<ReviewQueue> = {}): ReviewQueue => ({
  items: [fakeQueueItem()],
  deferred: [],
  deferredCounts: [],
  postponed: [],
  dueTotal: 1,
  newAvailable: 0,
  newPaused: false,
  remainingReviews: 99,
  remainingMinutes: 29,
  catchUpDays: null,
  doneToday: { reviews: 0, newIntroduced: 0, minutes: 0 },
  window: { inside: true, hasWindows: false, nextStart: null },
  explanation: null,
  settings: fakeSettings(),
  ...over,
});

export const fakeMemory = (over: Partial<CardMemory> = {}): CardMemory => ({
  prompts: [
    {
      prompt: fakePrompt(),
      phase: 'review',
      reps: 3,
      lapses: 1,
      lastReviewedAt: '2026-12-08T10:00:00.000Z',
      lastRating: 3,
      lastRatingLabel: 'Bien',
      intervalDays: 6,
      dueAt: '2026-12-14T00:00:00.000Z',
      modelRetrievability: 0.91,
    },
  ],
  milestones: [
    { key: 'first_review', label: 'Primer repaso', reached: true },
    { key: 'long_interval', label: 'Acierto tras intervalo largo', reached: false },
  ],
  priority: 1,
  policy: { domainId: 'english', cardTypeKey: 'expression', requiredStates: ['meaning_recall'], longIntervalDays: 7, needsApplication: true },
  note: 'Indicadores basados en tu historial.',
  ...over,
});
