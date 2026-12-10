import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { afterEach, describe, expect, it } from 'vitest';
import { fakePrompt } from '@/test/fakePrompts';
import {
  createRetrievalPrompt,
  defaultScheduler,
  KNOWLEDGE_STATES,
  listRetrievalPrompts,
  QUESTION_TYPES,
  schedulerAllowed,
} from './retrieval';

afterEach(() => clearMocks());

describe('retrieval prompts IPC', () => {
  it('valida las preguntas recibidas', async () => {
    mockIPC(() => [fakePrompt(), fakePrompt({ id: 2, knowledgeState: 'spoken_production', scheduler: 'skill', questionType: 'example_creation' })]);
    const list = await listRetrievalPrompts(1);
    expect(list).toHaveLength(2);
    expect(list[1]?.scheduler).toBe('skill');
  });

  it('rechaza un estado desconocido', async () => {
    mockIPC(() => [fakePrompt({ knowledgeState: 'mastery' as never })]);
    await expect(listRetrievalPrompts(1)).rejects.toMatchObject({ kind: 'internal' });
  });

  it('envía el id de tarjeta y la entrada al crear', async () => {
    const calls: unknown[] = [];
    mockIPC((cmd, args) => {
      calls.push({ cmd, args });
      return fakePrompt({ id: 9, origin: 'user', userEdited: true });
    });
    await createRetrievalPrompt(1, { knowledgeState: 'contextual_use', questionType: 'short_answer', prompt: '¿Cuándo?', answer: '', options: [] });
    expect(calls[0]).toMatchObject({ cmd: 'create_retrieval_prompt', args: { itemId: 1, input: { prompt: '¿Cuándo?' } } });
  });

  it('refleja la regla: FSRS solo con conocimiento declarativo', () => {
    expect(KNOWLEDGE_STATES).toHaveLength(7);
    expect(QUESTION_TYPES).toHaveLength(10);
    expect(schedulerAllowed('form_recall', 'fsrs')).toBe(true);
    for (const s of ['written_production', 'spoken_production', 'delayed_application'] as const) {
      expect(schedulerAllowed(s, 'fsrs')).toBe(false);
      expect(schedulerAllowed(s, 'skill')).toBe(true);
    }
    expect(defaultScheduler('spoken_production')).toBe('skill');
    expect(defaultScheduler('delayed_application')).toBe('none');
    expect(defaultScheduler('recognition')).toBe('fsrs');
  });
});
