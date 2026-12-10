import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { afterEach, expect, it } from 'vitest';
import { searchKnowledge, snippetParts, updateTopic } from './organization';

afterEach(() => clearMocks());

it('snippetParts separa coincidencias sin interpretar HTML', () => {
  expect(snippetParts('a joke to \u0002frost\u0003 <b>x</b>')).toEqual([
    { text: 'a joke to ', match: false },
    { text: 'frost', match: true },
    { text: ' <b>x</b>', match: false },
  ]);
});

it('searchKnowledge envía la consulta y valida la respuesta', async () => {
  let received: unknown;
  mockIPC((_cmd, args) => {
    received = args;
    return { total: 0, items: [] };
  });
  await expect(searchKnowledge({ text: 'roma', statuses: ['practiced'] })).resolves.toEqual({ total: 0, items: [] });
  expect(received).toMatchObject({ query: { text: 'roma', statuses: ['practiced'] } });
});

it('updateTopic distingue mover a la raíz (null) de no cambiar el padre', async () => {
  const calls: unknown[] = [];
  mockIPC((_cmd, args) => {
    calls.push(args);
    return { id: 1, parentId: null, name: 'Roma', domainId: null, description: '', archived: false, itemCount: 0 };
  });
  await updateTopic(1, { parentId: null });
  await updateTopic(1, { name: 'Roma' });
  expect(calls[0]).toMatchObject({ update: { parentId: null } });
  expect((calls[1] as { update: object }).update).not.toHaveProperty('parentId');
});
