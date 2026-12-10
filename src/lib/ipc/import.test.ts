import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { afterEach, expect, it } from 'vitest';
import { checkDuplicates, commitImport, exportKnowledge, pickImportFile } from './import';

afterEach(() => clearMocks());

it('pickImportFile devuelve null si se cancela el diálogo', async () => {
  mockIPC(() => null);
  await expect(pickImportFile('csv')).resolves.toBeNull();
});

it('pickImportFile valida la vista previa', async () => {
  mockIPC(() => ({ previewId: 'x', fileName: 'a.csv', format: 'csv', cards: [{ bad: true }], errors: [], warnings: [] }));
  await expect(pickImportFile('csv')).rejects.toBeTruthy();
});

it('commitImport y checkDuplicates envían los argumentos en camelCase', async () => {
  const calls: [string, unknown][] = [];
  mockIPC((cmd, args) => {
    calls.push([cmd, args]);
    if (cmd === 'commit_import')
      return { importId: 1, created: 1, skippedDuplicate: 0, skippedUser: 0, errors: 0, itemIds: [3] };
    if (cmd === 'export_knowledge') return null;
    return [];
  });
  await commitImport('p1', [{ index: 0, decision: 'skip' }]);
  await checkDuplicates('Hola', 'english', 2);
  await exportKnowledge();
  expect(calls[0]).toEqual(['commit_import', { previewId: 'p1', decisions: [{ index: 0, decision: 'skip' }] }]);
  expect(calls[1]).toEqual(['check_duplicates', { title: 'Hola', domainId: 'english', cardTypeId: 2, excludeId: null }]);
  expect(calls[2]).toEqual(['export_knowledge', { filters: null }]);
});
