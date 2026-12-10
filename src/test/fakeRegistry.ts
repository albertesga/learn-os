import type { DomainRegistry, PracticeMethod } from '@/lib/ipc/methodology';

export function method(over: Partial<PracticeMethod> & Pick<PracticeMethod, 'key' | 'engineId' | 'label'>): PracticeMethod {
  return {
    description: '',
    instructions: 'Instrucciones',
    interaction: 'recall',
    contentTypes: ['word'],
    contentTypeLabels: [{ key: 'word', label: 'Palabra' }],
    techniques: ['retrieval'],
    dimensionKey: 'en_receptive',
    assessmentKey: 'self_recall',
    reviewCompatible: true,
    evidenceStrength: 'strong',
    evidenceStatement: 'Recuperación con evidencia fuerte.',
    populationLimitations: '',
    implementationNotes: '',
    params: {},
    references: [],
    ...over,
  };
}

const core = [
  method({ key: 'ge_recall', engineId: 'generic', label: 'Recuperación', dimensionKey: 'ge_recall', contentTypes: ['*'], contentTypeLabels: [{ key: '*', label: 'Cualquier tarjeta' }] }),
  method({
    key: 'ge_self_explanation',
    engineId: 'generic',
    label: 'Autoexplicación',
    interaction: 'structured',
    dimensionKey: 'ge_understanding',
    assessmentKey: 'ge_explanation_rubric',
    evidenceStrength: 'moderate',
    contentTypes: ['*'],
    contentTypeLabels: [{ key: '*', label: 'Cualquier tarjeta' }],
    params: { fields: [{ key: 'explanation', label: 'Explicación con mis palabras', kind: 'long_text' }] },
  }),
];

const base = {
  components: [{ key: 'retrieval', label: 'Actividad de recuperación', description: '' }],
  techniques: [
    { key: 'retrieval', label: 'Práctica de recuperación', description: '', evidenceStrength: 'strong' as const, evidenceStatement: 'Fuerte', populationLimitations: '', references: [{ referenceId: 'WEBB-2020', supports: 'x' }] },
  ],
  assessments: [
    { key: 'self_recall', engineId: 'generic', label: 'Autoevaluación de recuperación', kind: 'self_rating' as const, description: '', criteria: [] },
    { key: 'auto_check', engineId: 'generic', label: 'Corrección automática', kind: 'auto_check' as const, description: '', criteria: [] },
    {
      key: 'ge_explanation_rubric',
      engineId: 'generic',
      label: 'Rúbrica de explicación',
      kind: 'rubric' as const,
      description: '',
      criteria: [
        { key: 'own_words', label: 'Lo explico con mis palabras' },
        { key: 'why', label: 'Explico por qué' },
      ],
    },
  ],
  references: [
    { id: 'WEBB-2020', authors: 'Webb, S., et al.', year: 2020, title: 'How effective are intentional vocabulary-learning activities?', venue: 'The Modern Language Journal', doi: '10.1111/modl.12671', url: '', studyType: 'meta_analysis', population: 'Aprendices de lenguas', summary: 'Recuerdo de significado y forma por separado.', verification: 'verified' as const, verifiedOn: '2026-12-10', notes: '' },
    { id: 'ZHANG-2025', authors: 'Zhang, Y., et al.', year: 2025, title: 'Active learning strategies in video learning', venue: 'Educational Research Review', doi: '10.1016/j.edurev.2025.100708', url: '', studyType: 'meta_analysis', population: 'Pendiente de verificar.', summary: 'Hallazgos pendientes.', verification: 'metadata_only' as const, verifiedOn: '2026-12-10', notes: '' },
  ],
};

export function englishRegistry(): DomainRegistry {
  return {
    ...base,
    domainId: 'english',
    engine: { id: 'english', domainId: 'english', label: 'Motor de Inglés', description: 'Receptivo y productivo separados.', portfolioCardTypes: [] },
    isGeneric: false,
    methods: [
      method({ key: 'en_meaning_recall', engineId: 'english', label: 'Recuperación de significado (inglés → español)', populationLimitations: 'Parte de la evidencia procede de alumnado escolar.', references: [{ referenceId: 'WEBB-2020', supports: 'Recuerdo de significado' }], params: { promptField: ['t.english_text', 'title'], answerField: ['t.spanish_meaning'] } }),
      method({ key: 'en_listening', engineId: 'english', label: 'Listening: identificar expresiones', interaction: 'structured', evidenceStrength: 'limited', dimensionKey: 'en_listening', assessmentKey: 'ge_explanation_rubric', references: [{ referenceId: 'ZHANG-2025', supports: 'Vídeo activo' }] }),
    ],
    coreMethods: core,
    templates: [{ key: 'en_vocab_session', engineId: 'english', label: 'Vocabulario: significado y forma', description: '', steps: [{ method: 'en_meaning_recall', minutes: 8 }] }],
    dimensions: [
      { key: 'en_receptive', engineId: 'english', label: 'Conocimiento receptivo', description: '' },
      { key: 'en_productive', engineId: 'english', label: 'Conocimiento productivo', description: '' },
      { key: 'en_listening', engineId: 'english', label: 'Comprensión oral', description: '' },
      { key: 'ge_recall', engineId: 'generic', label: 'Recuerdo', description: '' },
      { key: 'ge_understanding', engineId: 'generic', label: 'Comprensión', description: '' },
    ],
  };
}

export function genericRegistry(domainId: string): DomainRegistry {
  return {
    ...base,
    domainId,
    engine: { id: 'generic', domainId: null, label: 'Motor genérico', description: 'Núcleo común.', portfolioCardTypes: [] },
    isGeneric: true,
    methods: core,
    coreMethods: [],
    templates: [],
    dimensions: [
      { key: 'ge_recall', engineId: 'generic', label: 'Recuerdo', description: '' },
      { key: 'ge_understanding', engineId: 'generic', label: 'Comprensión', description: '' },
    ],
  };
}
