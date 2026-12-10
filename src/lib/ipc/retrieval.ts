import { z } from 'zod';
import { call } from './core';

export const KNOWLEDGE_STATES = [
  'recognition',
  'meaning_recall',
  'form_recall',
  'contextual_use',
  'written_production',
  'spoken_production',
  'delayed_application',
] as const;
export const knowledgeStateSchema = z.enum(KNOWLEDGE_STATES);
export type KnowledgeState = z.infer<typeof knowledgeStateSchema>;

export const KNOWLEDGE_STATE_LABELS: Record<KnowledgeState, string> = {
  recognition: 'Reconocimiento',
  meaning_recall: 'Recuerdo de significado',
  form_recall: 'Recuerdo de forma',
  contextual_use: 'Uso en contexto',
  written_production: 'Producción escrita',
  spoken_production: 'Producción oral',
  delayed_application: 'Aplicación diferida',
};

export const QUESTION_TYPES = [
  'free_recall',
  'short_answer',
  'multiple_choice',
  'cloze',
  'reverse_recall',
  'explanation',
  'comparison',
  'timeline_reconstruction',
  'argument_reconstruction',
  'example_creation',
] as const;
export const questionTypeSchema = z.enum(QUESTION_TYPES);
export type QuestionType = z.infer<typeof questionTypeSchema>;

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  free_recall: 'Recuerdo libre',
  short_answer: 'Respuesta corta',
  multiple_choice: 'Opción múltiple',
  cloze: 'Huecos',
  reverse_recall: 'Recuerdo inverso',
  explanation: 'Explicación',
  comparison: 'Comparación',
  timeline_reconstruction: 'Reconstrucción de cronología',
  argument_reconstruction: 'Reconstrucción de argumento',
  example_creation: 'Creación de ejemplos',
};

export const schedulerSchema = z.enum(['fsrs', 'skill', 'none']);
export type Scheduler = z.infer<typeof schedulerSchema>;

export const SCHEDULER_LABELS: Record<Scheduler, string> = {
  fsrs: 'Repaso espaciado (FSRS)',
  skill: 'Práctica de habilidades',
  none: 'Sin programar',
};

const DECLARATIVE: readonly KnowledgeState[] = ['recognition', 'meaning_recall', 'form_recall', 'contextual_use'];

/** Mirrors the backend rule (Rust is the source of truth): FSRS only for declarative knowledge. */
export const isDeclarative = (state: KnowledgeState) => DECLARATIVE.includes(state);
export const schedulerAllowed = (state: KnowledgeState, scheduler: Scheduler) => scheduler !== 'fsrs' || isDeclarative(state);
export const defaultScheduler = (state: KnowledgeState): Scheduler =>
  isDeclarative(state) ? 'fsrs' : state === 'delayed_application' ? 'none' : 'skill';

export const retrievalPromptSchema = z.object({
  id: z.number().int(),
  uid: z.string(),
  itemId: z.number().int(),
  templateKey: z.string().nullable(),
  legacyQuestionId: z.number().int().nullable(),
  knowledgeState: knowledgeStateSchema,
  questionType: questionTypeSchema,
  prompt: z.string(),
  answer: z.string(),
  options: z.array(z.string()),
  context: z.record(z.string(), z.unknown()),
  scheduler: schedulerSchema,
  userEdited: z.boolean(),
  needsReview: z.boolean(),
  origin: z.enum(['template', 'question', 'user']),
  createdAt: z.string(),
  updatedAt: z.string(),
  archivedAt: z.string().nullable(),
});
export type RetrievalPrompt = z.infer<typeof retrievalPromptSchema>;

export interface PromptInput {
  knowledgeState: KnowledgeState;
  questionType: QuestionType;
  prompt: string;
  answer: string;
  options: string[];
  scheduler?: Scheduler;
}

const promptTemplateSchema = z.object({
  key: z.string(),
  domainId: z.string().nullable(),
  cardTypeKeys: z.array(z.string()).nullable(),
  knowledgeState: knowledgeStateSchema,
  questionType: questionTypeSchema,
  promptPattern: z.string(),
  scheduler: schedulerSchema,
});
export type PromptTemplate = z.infer<typeof promptTemplateSchema>;

const prompts = z.array(retrievalPromptSchema);

export const listRetrievalPrompts = (itemId: number, includeArchived = false) =>
  call('list_retrieval_prompts', { itemId, includeArchived }, prompts);
export const createRetrievalPrompt = (itemId: number, input: PromptInput) =>
  call('create_retrieval_prompt', { itemId, input }, retrievalPromptSchema);
export const updateRetrievalPrompt = (id: number, input: PromptInput) =>
  call('update_retrieval_prompt', { id, input }, retrievalPromptSchema);
export const archiveRetrievalPrompt = (id: number) => call('archive_retrieval_prompt', { id }, z.null());
export const regenerateRetrievalPrompts = (itemId: number) => call('regenerate_retrieval_prompts', { itemId }, prompts);
export const listPromptTemplates = (domainId?: string | null) =>
  call('list_prompt_templates', { domainId: domainId ?? null }, z.array(promptTemplateSchema));
