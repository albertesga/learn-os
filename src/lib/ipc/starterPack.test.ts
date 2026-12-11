import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { afterEach, expect, it } from 'vitest';
import { commitStarterImport, getStarterPath, previewStarterImport } from './starterPack';

afterEach(() => clearMocks());

it('getStarterPath valida la respuesta', async () => {
  mockIPC(() => ({ packId: 'core', packVersion: '1', libraryEmpty: true, domains: [{ bad: true }] }));
  await expect(getStarterPath()).rejects.toBeTruthy();
});

it('previewStarterImport y commitStarterImport envían los argumentos esperados', async () => {
  const calls: [string, unknown][] = [];
  mockIPC((cmd, args) => {
    calls.push([cmd, args]);
    if (cmd === 'starter_pack_preview') return { previewId: 'p', fileName: 'starter-pack/core', format: 'json', cards: [], errors: [], warnings: [] };
    return { importId: 1, created: 0, skippedDuplicate: 0, skippedUser: 0, errors: 0, itemIds: [] };
  });
  await previewStarterImport({ domainId: 'history', moduleKeys: ['hi-03-07'] });
  await previewStarterImport({});
  await commitStarterImport('p', [{ index: 0, decision: 'create' }]);
  expect(calls[0]).toEqual(['starter_pack_preview', { selection: { domainId: 'history', moduleKeys: ['hi-03-07'] } }]);
  expect(calls[1]).toEqual(['starter_pack_preview', { selection: { domainId: null, moduleKeys: [] } }]);
  expect(calls[2]).toEqual(['starter_pack_import', { previewId: 'p', decisions: [{ index: 0, decision: 'create' }] }]);
});
