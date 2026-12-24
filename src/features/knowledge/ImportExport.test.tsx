import { clearMocks } from '@tauri-apps/api/mocks';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '@/app/App';
import type { ImportPreview } from '@/lib/ipc/import';
import { installKnowledgeBackend } from '@/test/fakeKnowledge';
import { openScreen } from '@/test/openScreen';

afterEach(() => clearMocks());

const PREVIEW: ImportPreview = {
  previewId: 'p1',
  fileName: 'idioms.csv',
  format: 'csv',
  warnings: [],
  errors: [{ position: 'fila 3', message: 'La fila no tiene título' }],
  cards: [
    {
      index: 0,
      position: 'fila 2',
      title: 'Spill the beans',
      domainId: 'english',
      cardTypeLabel: 'Idiom',
      newCardType: false,
      status: 'captured',
      declaredStatus: 'consolidated',
      duplicate: null,
      defaultDecision: 'create',
      warnings: ['El estado «Consolidado» no está respaldado por la evidencia del archivo; se importa como «Capturado»'],
      evidenceCount: 0,
      applicationCount: 0,
    },
    {
      index: 1,
      position: 'fila 4',
      title: 'Break the ice',
      domainId: 'english',
      cardTypeLabel: 'Idiom',
      newCardType: false,
      status: 'captured',
      declaredStatus: null,
      duplicate: { kind: 'exact', itemId: 99, title: 'break the ice', position: null },
      defaultDecision: 'skip',
      warnings: [],
      evidenceCount: 0,
      applicationCount: 0,
    },
  ],
};

async function openImport() {
  render(<App />);
  await openScreen('Biblioteca');
  await screen.findByRole('heading', { name: 'Tus tarjetas' });
  await userEvent.click(screen.getByRole('button', { name: 'Gestionar' }));
  await userEvent.click(screen.getByRole('button', { name: 'Importar y exportar' }));
  return screen.findByRole('heading', { name: 'Importar y exportar' });
}

describe('importar y exportar', () => {
  it('muestra la vista previa con errores, duplicados y avisos, y respeta las decisiones', async () => {
    const backend = installKnowledgeBackend();
    backend.imports.nextPreview = PREVIEW;
    await openImport();
    await userEvent.selectOptions(screen.getByLabelText('Formato'), 'csv');
    expect(screen.getByText(/La columna title es obligatoria/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Elegir archivo/ }));

    expect(await screen.findByText(/2 tarjetas válidas · 1 errores · se crearán 1/)).toBeInTheDocument();
    expect(screen.getByText(/fila 3: La fila no tiene título/)).toBeInTheDocument();
    expect(screen.getByText(/no está respaldado/)).toBeInTheDocument();
    const dupRow = screen.getByRole('row', { name: /Break the ice/ });
    expect(within(dupRow).getByText('Duplicado')).toBeInTheDocument();
    expect(within(dupRow).getByLabelText('Decisión para Break the ice')).toHaveValue('skip');

    await userEvent.selectOptions(screen.getByLabelText('Decisión para Spill the beans'), 'skip');
    await userEvent.selectOptions(screen.getByLabelText('Decisión para Spill the beans'), 'create');
    expect(backend.calls.some((c) => c.cmd === 'pick_import_file' && c.args.format === 'csv')).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'Importar 1 tarjetas' }));
    expect(await screen.findByText(/Importación completada: 1 creadas/)).toBeInTheDocument();
    const sent = backend.calls.find((c) => c.cmd === 'commit_import')!.args;
    expect(sent).toEqual({ previewId: 'p1', decisions: [{ index: 0, decision: 'create' }, { index: 1, decision: 'skip' }] });
  });

  it('cancelar la vista previa no importa nada', async () => {
    const backend = installKnowledgeBackend();
    backend.imports.nextPreview = PREVIEW;
    await openImport();
    await userEvent.click(screen.getByRole('button', { name: /Elegir archivo/ }));
    await screen.findByText(/Vista previa de «idioms.csv»/);
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(backend.calls.find((c) => c.cmd === 'cancel_import')?.args).toEqual({ previewId: 'p1' });
    expect(backend.calls.some((c) => c.cmd === 'commit_import')).toBe(false);
    expect(backend.items.size).toBe(0);
  });

  it('la tarjeta importada muestra su origen y el registro original en el historial', async () => {
    const backend = installKnowledgeBackend();
    backend.imports.nextPreview = { ...PREVIEW, errors: [], cards: [PREVIEW.cards[0]!] };
    await openImport();
    await userEvent.click(screen.getByRole('button', { name: /Elegir archivo/ }));
    await userEvent.click(await screen.findByRole('button', { name: 'Importar 1 tarjetas' }));
    await screen.findByText(/Importación completada/);
    await userEvent.click(screen.getByRole('button', { name: 'Volver' }));
    await userEvent.click(await screen.findByRole('button', { name: /Spill the beans/ }));
    await userEvent.click(await screen.findByRole('tab', { name: 'Historial' }));
    await userEvent.click(await screen.findByRole('button', { name: /v1 · Importación/ }));
    expect(await screen.findByText(/Importada de «idioms.csv» \(csv, fila 2\)/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ver registro original' }));
    expect(screen.getByText('raw Spill the beans')).toBeInTheDocument();
  });

  it('exporta la biblioteca a JSON', async () => {
    installKnowledgeBackend();
    await openImport();
    await userEvent.click(screen.getByRole('button', { name: /Toda la biblioteca/ }));
    expect(await screen.findByText(/0 tarjetas exportadas a \/tmp\/learn-os.json/)).toBeInTheDocument();
  });
});
