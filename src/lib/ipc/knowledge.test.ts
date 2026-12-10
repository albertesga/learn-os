import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { afterEach, expect, it } from 'vitest';
import { createKnowledgeItem, emptyItem, listCardTypes, updateKnowledgeItem } from './knowledge';

afterEach(() => clearMocks());

it('listCardTypes valida la respuesta y envía el dominio', async () => {
  let received: unknown;
  mockIPC((_cmd, args) => {
    received = args;
    return [{ id: 1, domainId: null, key: 'note', label: 'Nota', fields: [], isBuiltin: true, archived: false }];
  });
  await expect(listCardTypes('english')).resolves.toHaveLength(1);
  expect(received).toMatchObject({ domainId: 'english' });
});

it('createKnowledgeItem rechaza respuestas con forma inesperada', async () => {
  mockIPC(() => ({ id: 'x' }));
  await expect(createKnowledgeItem(emptyItem('english', 1))).rejects.toMatchObject({ kind: 'internal' });
});

it('updateKnowledgeItem propaga el conflicto de versión', async () => {
  let received: unknown;
  mockIPC((_cmd, args) => {
    received = args;
    throw { kind: 'conflict', message: 'La tarjeta ha cambiado' };
  });
  await expect(updateKnowledgeItem(3, 2, emptyItem('english', 1))).rejects.toMatchObject({ kind: 'conflict' });
  expect(received).toMatchObject({ id: 3, expectedVersion: 2, input: { domainId: 'english' } });
});
