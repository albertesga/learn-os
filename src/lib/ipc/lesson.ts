import { z } from 'zod';
import { call } from './core';
import { localOffsetMinutes } from './review';

export const formatSchema = z.enum([
  'card', 'match', 'listen', 'dictation', 'order_words', 'translate', 'century', 'who', 'before', 'timeline',
  'device', 'true_false', 'minute', 'technique', 'punchlines', 'choice', 'gap', 'fix', 'recall', 'sentence',
  'say', 'speak',
]);
export type Format = z.infer<typeof formatSchema>;

const optionSchema = z.object({ id: z.string(), text: z.string() });
export type StepOption = z.infer<typeof optionSchema>;

const recordSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('none') }),
  z.object({ kind: z.literal('review'), promptId: z.number().int() }),
  z.object({ kind: z.literal('practice'), methodKey: z.string(), itemIds: z.array(z.number().int()), promptId: z.number().int().nullable() }),
]);

export const stepSchema = z.object({
  id: z.string(),
  phase: z.enum(['meet', 'recognise', 'recall', 'use']),
  format: formatSchema,
  /** When only one card is being asked, it goes first. */
  itemIds: z.array(z.number().int()),
  question: z.string(),
  detail: z.string(),
  options: z.array(optionSchema),
  /** Ids of the right options; in ordering formats, in the right order. */
  correct: z.array(z.string()),
  pairs: z.array(z.object({ itemId: z.number().int(), left: z.string(), right: z.string(), promptId: z.number().int().nullable() })),
  accepted: z.array(z.string()),
  target: z.enum(['meaning', 'term']).nullable(),
  answer: z.string(),
  explanation: z.string(),
  hints: z.array(z.string()),
  speak: z.string().nullable(),
  seconds: z.number().int().nullable(),
  minResponses: z.number().int(),
  criteria: z.array(z.object({ key: z.string(), label: z.string() })),
  /** Speaking task: the situation goes in `detail` and the model answer in `answer`. */
  task: z
    .object({
      points: z.array(z.string()),
      useful: z.array(z.string()),
      followUp: z.string(),
      prepareSeconds: z.number().int(),
      repeatSeconds: z.number().int(),
    })
    .nullable(),
  record: recordSchema,
});
export type Step = z.infer<typeof stepSchema>;
export type Phase = Step['phase'];

const sizeSchema = z.object({ minutes: z.number().int(), newCards: z.number().int(), reviews: z.number().int() });
export const domainTodaySchema = z.object({
  domainId: z.string(),
  name: z.string(),
  moduleKey: z.string().nullable(),
  moduleTitle: z.string().nullable(),
  addsCards: z.number().int(),
  sizes: z.array(sizeSchema),
  cards: z.number().int(),
  /** Cards already studied, to practise when nothing else can be asked today. */
  known: z.number().int(),
});
export type DomainToday = z.infer<typeof domainTodaySchema>;

export const todaySchema = z.object({
  status: z.enum(['ready', 'rest', 'no_profile']),
  suggestedDomainId: z.string().nullable(),
  reason: z.string(),
  defaultMinutes: z.number().int(),
  spentMinutes: z.number().int(),
  newPaused: z.boolean(),
  domains: z.array(domainTodaySchema),
});
export type Today = z.infer<typeof todaySchema>;

export const lessonRunSchema = z.object({
  sessionId: z.number().int(),
  domainId: z.string(),
  domainName: z.string(),
  title: z.string(),
  minutes: z.number().int(),
  addedCards: z.number().int(),
  note: z.string().nullable(),
  steps: z.array(stepSchema),
});
export type LessonRun = z.infer<typeof lessonRunSchema>;

export const lessonSummarySchema = z.object({
  minutes: z.number().int(),
  asked: z.number().int(),
  recalled: z.number().int(),
  /** Of them, the ones about cards met in this same session. */
  newAsked: z.number().int(),
  newRecalled: z.number().int(),
  newCards: z.array(z.string()),
  nextReview: z.object({ title: z.string(), dueAt: z.string() }).nullable(),
  goal: z.object({ title: z.string(), current: z.number().int(), target: z.number().int(), unit: z.string() }).nullable(),
});
export type LessonSummary = z.infer<typeof lessonSummarySchema>;

export const verdictSchema = z.enum(['correct', 'typo', 'wrong']);
export type Verdict = z.infer<typeof verdictSchema>;

const formatStatusSchema = z.object({
  key: formatSchema,
  domainId: z.string(),
  audio: z.boolean(),
  available: z.boolean(),
  missing: z.string().nullable(),
});
export type FormatStatus = z.infer<typeof formatStatusSchema>;

const roundSchema = z.object({ format: formatSchema, domainId: z.string(), steps: z.array(stepSchema) });
export type Round = z.infer<typeof roundSchema>;

export interface LessonInput {
  domainId: string;
  moduleKey?: string | null;
  minutes: number;
  /** The system has a local English voice. */
  audio: boolean;
  seed?: number;
}

const newSeed = () => Math.floor(Math.random() * 1_000_000);
const off = () => ({ utcOffsetMinutes: localOffsetMinutes() });

export const getToday = () => call('get_today', off(), todaySchema);
export const startLesson = (i: LessonInput) =>
  call('start_lesson', { input: { moduleKey: null, seed: newSeed(), ...i, ...off() } }, lessonRunSchema);
export const finishLesson = (sessionId: number) => call('finish_lesson', { sessionId, ...off() }, lessonSummarySchema);
/** Closes a guided session left open by an unexpected exit. */
export const closeAbandonedLesson = () => call('close_abandoned_lesson', {}, z.boolean());
const moduleAddedSchema = z.object({ created: z.number().int(), linked: z.number().int() });
export const addPathModule = (domainId: string, moduleKey: string) => call('add_path_module', { domainId, moduleKey }, moduleAddedSchema);
/** Adds every topic of the user's domains that is still missing, all or nothing. */
export const addAllPathModules = () => call('add_all_path_modules', {}, moduleAddedSchema);
export const checkAnswer = (itemId: number, accepted: string[], given: string) =>
  call('check_answer', { itemId, accepted, given }, verdictSchema);
export const listExerciseFormats = () => call('list_exercise_formats', {}, z.array(formatStatusSchema));
export const composeRound = (format: Format, domainId: string, seed = newSeed()) =>
  call('compose_round', { input: { format, domainId, count: null, seed } }, roundSchema);
