import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { afterEach, expect, it } from 'vitest';
import { createCapture, deleteCapture, emptyCapture, mergeCaptures } from './capture';

afterEach(() => clearMocks());

const stored = {
  id: 1, uid: 'u', kind: 'text', content: 'serendipity', title: '', domainId: null, sourceId: null, sourceTitle: null,
  sourceNote: '', url: '', timestampSeconds: null, timestampDisplay: null, notes: '', examples: [], status: 'pending',
  postponedUntil: null, mergedIntoId: null, cardCount: 0, missing: ['domain', 'source', 'title'], createdAt: 'x', updatedAt: 'x',
};

it('createCapture envía solo lo escrito y valida la respuesta', async () => {
  let received: unknown;
  mockIPC((_c, args) => {
    received = args;
    return stored;
  });
  await expect(createCapture({ ...emptyCapture(), content: 'serendipity' })).resolves.toMatchObject({ status: 'pending' });
  expect(received).toMatchObject({ input: { content: 'serendipity', kind: 'text', domainId: null } });
});

it('deleteCapture propaga el rechazo cuando hay tarjetas', async () => {
  mockIPC(() => {
    throw { kind: 'validation', message: 'Esta captura generó tarjetas' };
  });
  await expect(deleteCapture(1)).rejects.toMatchObject({ kind: 'validation' });
});

it('mergeCaptures envía destino y origen', async () => {
  let received: unknown;
  mockIPC((_c, args) => {
    received = args;
    return { capture: stored, cards: [], duplicateIds: [], suggestedDomainId: null };
  });
  await mergeCaptures(1, [2, 3]);
  expect(received).toMatchObject({ targetId: 1, otherIds: [2, 3] });
});
