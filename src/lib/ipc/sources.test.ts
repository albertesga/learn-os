import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { afterEach, expect, it } from 'vitest';
import { addVideoTimestamp, emptyLearningSource, getLearningSource, openSourceUrl } from './sources';

afterEach(() => clearMocks());

const detail = {
  source: { ...emptyLearningSource('video'), title: 'Roma', id: 1, createdAt: 'x', updatedAt: null, archivedAt: null },
  excerpts: [],
  timestamps: [{ id: 2, seconds: 750, display: '12:30', label: 'Actium', notes: '', createdAt: 'x', archivedAt: null }],
  attachments: [],
  linkedItems: [],
  missingTranscript: true,
  supportsSeek: true,
};

it('getLearningSource valida la ficha', async () => {
  mockIPC(() => detail);
  await expect(getLearningSource(1)).resolves.toMatchObject({ missingTranscript: true });
});

it('addVideoTimestamp envía la marca tal cual la escribe el usuario', async () => {
  let received: unknown;
  mockIPC((_c, args) => {
    received = args;
    return detail;
  });
  await addVideoTimestamp(1, { at: '12:30', label: 'Actium', notes: '' });
  expect(received).toMatchObject({ sourceId: 1, input: { at: '12:30' } });
});

it('openSourceUrl devuelve la pista de minuto', async () => {
  let cmd = '';
  mockIPC((c) => {
    cmd = c;
    return { seekHint: 'Ve al minuto 12:30' };
  });
  await expect(openSourceUrl(1, 2)).resolves.toEqual({ seekHint: 'Ve al minuto 12:30' });
  expect(cmd).toBe('open_source_url');
});
