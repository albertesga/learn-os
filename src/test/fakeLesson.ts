import type { DomainToday, FormatStatus, LessonRun, LessonSummary, Round, Step, Today } from '@/lib/ipc/lesson';
import type { DocumentaryCatalog } from '@/lib/ipc/documentaries';
import type { ModuleStatus, StarterPath } from '@/lib/ipc/starterPack';

export const fakeStep = (s: Partial<Step> = {}): Step => ({
  id: 's1',
  phase: 'recognise',
  format: 'choice',
  itemIds: [1],
  question: 'give up',
  detail: '',
  options: [
    { id: '1', text: 'rendirse' },
    { id: '2', text: 'buscar' },
    { id: '3', text: 'encender' },
  ],
  correct: ['1'],
  pairs: [],
  accepted: [],
  target: 'meaning',
  answer: 'rendirse',
  explanation: '',
  hints: [],
  speak: null,
  seconds: null,
  minResponses: 0,
  criteria: [],
  task: null,
  record: { kind: 'none' },
  ...s,
});

export const fakeDomainToday = (d: Partial<DomainToday> = {}): DomainToday => ({
  domainId: 'english',
  name: 'Inglés',
  moduleKey: 'en-01',
  moduleTitle: 'Phrasal verbs cotidianos',
  addsCards: 0,
  sizes: [
    { minutes: 5, newCards: 2, reviews: 3 },
    { minutes: 12, newCards: 4, reviews: 8 },
    { minutes: 20, newCards: 6, reviews: 14 },
  ],
  cards: 10,
  known: 6,
  ...d,
});

export const fakeToday = (t: Partial<Today> = {}): Today => ({
  status: 'ready',
  suggestedDomainId: 'english',
  reason: 'Es tu primera prioridad.',
  defaultMinutes: 12,
  spentMinutes: 0,
  newPaused: false,
  domains: [fakeDomainToday(), fakeDomainToday({ domainId: 'history', name: 'Historia', moduleKey: 'hi-01', moduleTitle: 'Primeras civilizaciones' })],
  ...t,
});

export const fakeRun = (r: Partial<LessonRun> = {}): LessonRun => ({
  sessionId: 7,
  domainId: 'english',
  domainName: 'Inglés',
  title: 'Phrasal verbs cotidianos',
  minutes: 12,
  addedCards: 0,
  note: null,
  steps: [fakeStep()],
  ...r,
});

export const fakeSummary = (s: Partial<LessonSummary> = {}): LessonSummary => ({
  minutes: 11,
  asked: 4,
  recalled: 3,
  newAsked: 0,
  newRecalled: 0,
  newCards: ['give up'],
  nextReview: null,
  goal: null,
  ...s,
});

export const fakeModule = (m: Partial<ModuleStatus> = {}): ModuleStatus => ({
  key: 'en-01',
  order: 1,
  title: 'Phrasal verbs cotidianos',
  level: 'A2',
  era: null,
  description: 'Verbos con partícula de cada día.',
  base: true,
  cardCount: 10,
  imported: false,
  topicId: null,
  statusCounts: {},
  pendingNew: 0,
  remembered: 0,
  affinity: [],
  belowLevel: false,
  ...m,
});

export const fakePath = (domains: StarterPath['domains'] = []): StarterPath => ({ packId: 'learn-os-starter', packVersion: '1', libraryEmpty: false, domains });

export interface LessonAnswers {
  today?: Today;
  run?: LessonRun;
  round?: Round;
  summary?: LessonSummary;
  formats?: FormatStatus[];
  path?: StarterPath;
  documentaries?: DocumentaryCatalog['items'];
}

/** Answers of the guided-session commands. `undefined` for the commands of other features. */
export function lessonAnswer(cmd: string, a: LessonAnswers = {}): unknown {
  switch (cmd) {
    case 'get_today':
      return a.today ?? fakeToday();
    case 'start_lesson':
      return a.run ?? fakeRun();
    case 'finish_lesson':
      return a.summary ?? fakeSummary();
    case 'close_abandoned_lesson':
      return false;
    case 'list_exercise_formats':
      return a.formats ?? [];
    case 'compose_round':
      return a.round ?? { format: 'choice', domainId: 'english', steps: [fakeStep()] };
    case 'check_answer':
      return 'correct';
    case 'starter_path_get':
      return a.path ?? fakePath();
    case 'documentaries_list':
      return { checkedOn: '2026-12-24', items: a.documentaries ?? [] };
    default:
      return undefined;
  }
}
