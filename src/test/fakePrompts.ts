import type { RetrievalPrompt } from '@/lib/ipc/retrieval';

export function fakePrompt(over: Partial<RetrievalPrompt> = {}): RetrievalPrompt {
  return {
    id: 1,
    uid: 'abc',
    itemId: 1,
    templateKey: 'en_meaning',
    legacyQuestionId: null,
    knowledgeState: 'meaning_recall',
    questionType: 'short_answer',
    prompt: '¿Qué significa «to make ends meet»?',
    answer: 'llegar a fin de mes',
    options: [],
    context: {},
    scheduler: 'fsrs',
    userEdited: false,
    needsReview: false,
    origin: 'template',
    createdAt: '2026-12-10T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
    archivedAt: null,
    ...over,
  };
}
