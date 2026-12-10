import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { afterEach, expect, it } from 'vitest';
import { addTranscript, createExcerptFromSegments, getTranscripts, pickTranscriptFile } from './transcripts';

afterEach(() => clearMocks());

const transcript = {
  attachmentId: 4,
  title: 'Clase',
  origin: 'user_provided',
  originUrl: '',
  createdAt: 'x',
  segments: [{ id: 1, ordinal: 0, startSeconds: 5, startDisplay: '0:05', endSeconds: 9, speaker: 'Ana', section: '', text: 'Hola' }],
  gaps: [{ fromSeconds: 120, toSeconds: 190, label: 'Sin transcripción (2:00–3:10)' }],
};

it('getTranscripts valida segmentos y huecos', async () => {
  mockIPC(() => [transcript]);
  const [t] = await getTranscripts(1);
  expect(t!.segments[0]).toMatchObject({ speaker: 'Ana', startDisplay: '0:05' });
  expect(t!.gaps[0]!.label).toContain('Sin transcripción');
});

it('rechaza un origen desconocido', async () => {
  mockIPC(() => [{ ...transcript, origin: 'scraped' }]);
  await expect(getTranscripts(1)).rejects.toMatchObject({ kind: 'internal' });
});

it('addTranscript envía el texto y el origen declarado', async () => {
  let received: unknown;
  mockIPC((_c, args) => {
    received = args;
    return transcript;
  });
  await addTranscript(1, { title: 'Clase', body: '[0:05] Ana: Hola', origin: 'user_provided', originUrl: '' });
  expect(received).toMatchObject({ sourceId: 1, input: { origin: 'user_provided', body: '[0:05] Ana: Hola' } });
});

it('createExcerptFromSegments envía los ordinales y devuelve la propuesta', async () => {
  let received: unknown;
  mockIPC((_c, args) => {
    received = args;
    return {
      excerptId: 9,
      candidate: { id: 2, sourceId: 1, originKind: 'excerpt', excerptId: 9, timestampId: null, originLabel: 'Cita', title: 'Hola', body: 'Hola', status: 'pending', itemId: null, itemTitle: null, createdAt: 'x', decidedAt: null },
    };
  });
  const r = await createExcerptFromSegments(4, [0, 1]);
  expect(received).toEqual({ attachmentId: 4, ordinals: [0, 1] });
  expect(r.candidate.status).toBe('pending');
});

it('pickTranscriptFile devuelve null al cancelar', async () => {
  mockIPC(() => null);
  await expect(pickTranscriptFile()).resolves.toBeNull();
});
