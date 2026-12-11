import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { DataHome } from './DataHome';

afterEach(() => clearMocks());

function setup(audioFiles = 3) {
  const calls: { cmd: string; args: Record<string, unknown> }[] = [];
  mockIPC((cmd, args) => {
    calls.push({ cmd, args: (args ?? {}) as Record<string, unknown> });
    switch (cmd) {
      case 'data_status':
        return { audioFiles, audioBytes: 2048, schemaVersion: 30 };
      case 'list_data_events':
        return [{ id: 1, kind: 'backup', detail: {}, createdAt: '2026-12-11T08:00:00Z' }];
      case 'backup_pick':
        return { fileName: 'b.learnosbackup', createdAt: '2026-12-10T10:00:00Z', appVersion: '0.1.0', schemaVersion: 30, files: 3, audioFiles: 2 };
      case 'backup_restore':
        return { manifest: { createdAt: 'x', schemaVersion: 30 }, preRestoreFile: 'before-restore.learnosbackup', audioFiles: 2 };
      case 'data_reset':
        return 'before-delete.learnosbackup';
      case 'data_export':
        return { fileName: 'x.json', bytes: 10 };
      default:
        return null;
    }
  });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <DataHome />
    </QueryClientProvider>,
  );
  return calls;
}

describe('DataHome', () => {
  it('never sends a file path: exports and backups are chosen in native dialogs', async () => {
    const calls = setup();
    await userEvent.click(await screen.findByRole('button', { name: 'JSON' }));
    await screen.findByText(/Exportado a x.json/);
    const exp = calls.find((c) => c.cmd === 'data_export');
    expect(Object.keys(exp?.args ?? {})).toEqual(['format']);
  });

  it('restoring needs a verified backup and the typed phrase', async () => {
    const calls = setup();
    await userEvent.click(await screen.findByRole('button', { name: 'Elegir copia…' }));
    expect(await screen.findByText(/Copia verificada/)).toBeInTheDocument();
    const restore = screen.getByRole('button', { name: 'Restaurar' });
    expect(restore).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Confirmación RESTAURAR'), 'RESTAURAR');
    await userEvent.click(restore);
    expect(await screen.findByText(/before-restore.learnosbackup/)).toBeInTheDocument();
    expect(calls.find((c) => c.cmd === 'backup_restore')?.args).toEqual({ confirmation: 'RESTAURAR' });
  });

  it('deleting everything is disabled until the exact phrase is typed and offers a safety copy', async () => {
    const calls = setup();
    const del = await screen.findByRole('button', { name: 'Borrar todo' });
    expect(del).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Confirmación BORRAR TODO'), 'borrar todo');
    expect(del).toBeDisabled();
    await userEvent.clear(screen.getByLabelText('Confirmación BORRAR TODO'));
    await userEvent.type(screen.getByLabelText('Confirmación BORRAR TODO'), 'BORRAR TODO');
    await userEvent.click(del);
    expect(await screen.findByText(/Copia previa: before-delete.learnosbackup/)).toBeInTheDocument();
    expect(calls.find((c) => c.cmd === 'data_reset')?.args).toEqual({ confirmation: 'BORRAR TODO', keepSafetyCopy: true });
  });

  it('audio deletion is unavailable when there is no audio', async () => {
    setup(0);
    expect(await screen.findByRole('button', { name: 'Borrar todo el audio' })).toBeDisabled();
  });
});
