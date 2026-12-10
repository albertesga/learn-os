import { z } from 'zod';
import { call } from './core';

export const EVIDENCE_STRENGTHS = ['strong', 'moderate', 'limited', 'practical_heuristic', 'experimental'] as const;
export const evidenceStrengthSchema = z.enum(EVIDENCE_STRENGTHS);
export type EvidenceStrength = z.infer<typeof evidenceStrengthSchema>;

export const STRENGTH_LABELS: Record<EvidenceStrength, string> = {
  strong: 'Evidencia fuerte',
  moderate: 'Evidencia moderada',
  limited: 'Evidencia limitada / emergente',
  practical_heuristic: 'Heurística práctica',
  experimental: 'Función experimental',
};

export const STRENGTH_HELP: Record<EvidenceStrength, string> = {
  strong: 'Respaldada por revisiones o metaanálisis consistentes.',
  moderate: 'Respaldo real pero más acotado (materiales, poblaciones o moderadores).',
  limited: 'Pocos estudios, estudios aún sin verificar o evidencia indirecta.',
  practical_heuristic: 'Práctica razonable sin estudios verificados específicos.',
  experimental: 'Función en prueba; resultados heterogéneos o desconocidos.',
};

export const verificationSchema = z.enum(['verified', 'metadata_only', 'unverified']);
export type Verification = z.infer<typeof verificationSchema>;
export const VERIFICATION_LABELS: Record<Verification, string> = {
  verified: 'Verificada',
  metadata_only: 'Solo metadatos',
  unverified: 'No verificada',
};

export const interactionSchema = z.enum(['recall', 'cloze', 'choice', 'ordering', 'structured', 'multi_response', 'oral', 'log']);
export type Interaction = z.infer<typeof interactionSchema>;
export const INTERACTION_LABELS: Record<Interaction, string> = {
  recall: 'Recuperación',
  cloze: 'Completar en contexto',
  choice: 'Elección',
  ordering: 'Ordenar',
  structured: 'Tarea estructurada',
  multi_response: 'Varias respuestas',
  oral: 'Oral cronometrada',
  log: 'Registro',
};

const referenceLinkSchema = z.object({ referenceId: z.string(), supports: z.string() });
export type ReferenceLink = z.infer<typeof referenceLinkSchema>;

export const evidenceReferenceSchema = z.object({
  id: z.string(),
  authors: z.string(),
  year: z.number().int(),
  title: z.string(),
  venue: z.string(),
  doi: z.string(),
  url: z.string(),
  studyType: z.string(),
  population: z.string(),
  summary: z.string(),
  verification: verificationSchema,
  verifiedOn: z.string().nullable(),
  notes: z.string(),
});
export type EvidenceReference = z.infer<typeof evidenceReferenceSchema>;

const techniqueSchema = z.object({
  key: z.string(),
  label: z.string(),
  description: z.string(),
  evidenceStrength: evidenceStrengthSchema,
  evidenceStatement: z.string(),
  populationLimitations: z.string(),
  references: z.array(referenceLinkSchema),
});
export type Technique = z.infer<typeof techniqueSchema>;

const taskFieldSchema = z.object({ key: z.string(), label: z.string(), kind: z.enum(['text', 'long_text', 'list']) });
export type TaskField = z.infer<typeof taskFieldSchema>;

export const methodParamsSchema = z.object({
  promptField: z.array(z.string()).optional(),
  answerField: z.array(z.string()).optional(),
  targetField: z.array(z.string()).optional(),
  modelFields: z.array(z.string()).optional(),
  fields: z.array(taskFieldSchema).optional(),
  mode: z.string().optional(),
  options: z.number().int().optional(),
  dateField: z.string().optional(),
  minItems: z.number().int().optional(),
  maxItems: z.number().int().optional(),
  minResponses: z.number().int().optional(),
  responseLabel: z.string().optional(),
  seconds: z.number().int().optional(),
  itemOptional: z.boolean().optional(),
  repeatable: z.boolean().optional(),
  repeatAfterDays: z.number().int().optional(),
  requireField: z.string().optional(),
  showExamples: z.boolean().optional(),
  cardType: z.string().optional(),
});
export type MethodParams = z.infer<typeof methodParamsSchema>;

export const practiceMethodSchema = z.object({
  key: z.string(),
  engineId: z.string(),
  label: z.string(),
  description: z.string(),
  instructions: z.string(),
  interaction: interactionSchema,
  contentTypes: z.array(z.string()),
  contentTypeLabels: z.array(z.object({ key: z.string(), label: z.string() })),
  techniques: z.array(z.string()),
  dimensionKey: z.string(),
  assessmentKey: z.string(),
  reviewCompatible: z.boolean(),
  evidenceStrength: evidenceStrengthSchema,
  evidenceStatement: z.string(),
  populationLimitations: z.string(),
  implementationNotes: z.string(),
  params: methodParamsSchema,
  references: z.array(referenceLinkSchema),
});
export type PracticeMethod = z.infer<typeof practiceMethodSchema>;

const criterionSchema = z.object({ key: z.string(), label: z.string() });
export const assessmentSchema = z.object({
  key: z.string(),
  engineId: z.string(),
  label: z.string(),
  kind: z.enum(['self_rating', 'auto_check', 'rubric', 'reference_scales']),
  description: z.string(),
  criteria: z.array(criterionSchema),
});
export type Assessment = z.infer<typeof assessmentSchema>;

export const dimensionSchema = z.object({ key: z.string(), engineId: z.string(), label: z.string(), description: z.string() });
export type Dimension = z.infer<typeof dimensionSchema>;

const templateSchema = z.object({
  key: z.string(),
  engineId: z.string(),
  label: z.string(),
  description: z.string(),
  steps: z.array(z.object({ method: z.string(), minutes: z.number().int() })),
});
export type SessionTemplate = z.infer<typeof templateSchema>;

const engineSchema = z.object({
  id: z.string(),
  domainId: z.string().nullable(),
  label: z.string(),
  description: z.string(),
  portfolioCardTypes: z.array(z.string()),
});
export type Engine = z.infer<typeof engineSchema>;

export const domainRegistrySchema = z.object({
  domainId: z.string(),
  engine: engineSchema,
  isGeneric: z.boolean(),
  components: z.array(z.object({ key: z.string(), label: z.string(), description: z.string() })),
  techniques: z.array(techniqueSchema),
  methods: z.array(practiceMethodSchema),
  coreMethods: z.array(practiceMethodSchema),
  templates: z.array(templateSchema),
  assessments: z.array(assessmentSchema),
  dimensions: z.array(dimensionSchema),
  references: z.array(evidenceReferenceSchema),
});
export type DomainRegistry = z.infer<typeof domainRegistrySchema>;

export function getMethodologyRegistry(domainId: string): Promise<DomainRegistry> {
  return call('get_methodology_registry', { domainId }, domainRegistrySchema);
}

export function listEvidenceReferences(): Promise<EvidenceReference[]> {
  return call('list_evidence_references', {}, z.array(evidenceReferenceSchema));
}
