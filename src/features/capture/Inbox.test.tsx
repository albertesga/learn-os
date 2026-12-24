import { clearMocks } from '@tauri-apps/api/mocks';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '@/app/App';
import { installCaptureBackend } from '@/test/fakeCapture';
import { openScreen } from '@/test/openScreen';
import { isCaptureShortcut } from './QuickCapture';

afterEach(() => clearMocks());

async function start() {
  const backend = installCaptureBackend();
  render(<App />);
  await openScreen('Biblioteca');
  await screen.findByRole('heading', { name: 'Tus tarjetas' });
  return backend;
}

async function quickCapture(content: string, opts: { kind?: RegExp; url?: string; minute?: string } = {}) {
  fireEvent.keyDown(window, { key: 'K', metaKey: true, shiftKey: true });
  const dialog = await screen.findByRole('dialog', { name: 'Captura rápida' });
  if (opts.kind) await userEvent.click(within(dialog).getByRole('button', { name: opts.kind }));
  if (opts.url) await userEvent.type(within(dialog).getByLabelText('URL'), opts.url);
  if (opts.minute) await userEvent.type(within(dialog).getByLabelText('Minuto'), opts.minute);
  await userEvent.type(within(dialog).getByLabelText('Contenido'), content);
  await userEvent.keyboard('{Meta>}{Enter}{/Meta}');
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Captura rápida' })).not.toBeInTheDocument());
}

const openInbox = async () => {
  await openScreen('Biblioteca', 'Por ordenar');
  return screen.findByRole('heading', { level: 1, name: 'Por ordenar' });
};

describe('captura rápida y bandeja', () => {
  it('reconoce el atajo ⌘⇧K y Ctrl+Shift+K', () => {
    expect(isCaptureShortcut({ key: 'K', metaKey: true, ctrlKey: false, shiftKey: true })).toBe(true);
    expect(isCaptureShortcut({ key: 'k', metaKey: false, ctrlKey: true, shiftKey: true })).toBe(true);
    expect(isCaptureShortcut({ key: 'k', metaKey: true, ctrlKey: false, shiftKey: false })).toBe(false);
  });

  it('captura en segundos desde otra sección sin salir de ella', async () => {
    const backend = await start();
    await userEvent.click(screen.getByRole('button', { name: 'Practicar' }));
    await quickCapture('serendipity');
    expect(await screen.findByText('Guardado en Biblioteca, Por ordenar')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Practicar' })).toHaveAttribute('aria-current', 'page');
    expect(backend.calls.find((c) => c.cmd === 'create_capture')!.args.input).toMatchObject({ content: 'serendipity', kind: 'text', domainId: null });
    await openScreen('Biblioteca');
    expect(await screen.findByLabelText('1 pendientes')).toBeInTheDocument();
  });

  it('no guarda sin contenido', async () => {
    const backend = await start();
    await userEvent.click(screen.getByRole('button', { name: 'Capturar' }));
    const dialog = await screen.findByRole('dialog', { name: 'Captura rápida' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));
    expect(within(dialog).getByText('Escribe el contenido de la captura')).toBeInTheDocument();
    expect(backend.calls.some((c) => c.cmd === 'create_capture')).toBe(false);
  });

  it('separa capturas de tarjetas y convierte vocabulario en tarjeta revisada', async () => {
    const backend = await start();
    await quickCapture('serendipity', { kind: /^Vocabulario$/ });
    await quickCapture('Otra cosa');
    await openInbox();
    const list = screen.getByRole('list', { name: 'Capturas' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(within(list).getAllByText(/Falta: dominio, fuente, título/)).toHaveLength(2);

    await userEvent.click(within(list).getByText('serendipity'));
    await userEvent.click(await screen.findByRole('button', { name: /Convertir en tarjeta/ }));
    expect(screen.getByLabelText('Dominio de la tarjeta')).toHaveValue('english');
    await userEvent.click(screen.getByRole('button', { name: 'Abrir editor' }));
    expect(await screen.findByRole('heading', { name: 'Nueva tarjeta desde captura' })).toBeInTheDocument();
    expect(screen.getByLabelText('Título')).toHaveValue('serendipity');
    await userEvent.click(screen.getByRole('button', { name: 'Crear tarjeta' }));
    expect(await screen.findByText('Procesada', { exact: false })).toBeInTheDocument();
    expect(backend.cap.links).toHaveLength(1);

    // With cards it can only be archived, and it cannot go back to the inbox by postponing.
    expect(screen.queryByRole('button', { name: /Eliminar/ })).not.toBeInTheDocument();
    expect(screen.getByText(/no se puede eliminar, solo archivar/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Archivar/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Posponer/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'serendipity' }));
    expect(await screen.findByText(/Creada desde captura/)).toBeInTheDocument();
  });

  it('cancelar la conversión no crea tarjeta', async () => {
    const backend = await start();
    await quickCapture('Idea suelta');
    await openInbox();
    await userEvent.click(screen.getByText('Idea suelta'));
    await userEvent.click(await screen.findByRole('button', { name: /Convertir en tarjeta/ }));
    expect(screen.getByRole('button', { name: 'Abrir editor' })).toBeDisabled();
    await userEvent.selectOptions(screen.getByLabelText('Dominio de la tarjeta'), 'history');
    await userEvent.click(screen.getByRole('button', { name: 'Abrir editor' }));
    await screen.findByRole('heading', { name: 'Nueva tarjeta desde captura' });
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(backend.cap.links).toHaveLength(0);
    expect(await screen.findByText(/Pendiente/)).toBeInTheDocument();
  });

  it('crea una fuente de vídeo desde la captura con su marca', async () => {
    const backend = await start();
    await quickCapture('Batalla de Actium', { kind: /Referencia de vídeo/, url: 'https://youtu.be/abc', minute: '12:30' });
    expect(backend.calls.find((c) => c.cmd === 'create_capture')!.args.input).toMatchObject({ url: 'https://youtu.be/abc', timestamp: '12:30' });
    await openInbox();
    await userEvent.click(screen.getByText('Batalla de Actium'));
    await userEvent.click(await screen.findByRole('button', { name: /Crear fuente/ }));
    expect(await screen.findByRole('button', { name: /Ver fuente/ })).toBeInTheDocument();
    const source = [...backend.src.sources.values()][0]!;
    expect(source.source.kind).toBe('video');
    expect(source.timestamps[0]!.seconds).toBe(750);
  });

  it('posponer, archivar y eliminar', async () => {
    const backend = await start();
    await quickCapture('Para luego');
    await openInbox();
    await userEvent.click(screen.getByText('Para luego'));
    await userEvent.click(await screen.findByRole('button', { name: /Posponer/ }));
    expect(await screen.findByText(/^Pospuesta/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Volver a pendientes/ }));
    await userEvent.click(await screen.findByRole('button', { name: /Archivar/ }));
    await userEvent.click(await screen.findByRole('button', { name: /Restaurar/ }));
    await userEvent.click(await screen.findByRole('button', { name: /Eliminar/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Sí, eliminar' }));
    await screen.findByRole('heading', { level: 1, name: 'Por ordenar' });
    expect(backend.cap.captures.size).toBe(0);
  });

  it('detecta duplicados por URL y los fusiona', async () => {
    const backend = await start();
    await quickCapture('A', { kind: /^URL$/, url: 'https://youtu.be/abc' });
    await quickCapture('B', { kind: /^URL$/, url: 'https://youtu.be/abc/' });
    await openInbox();
    const region = await screen.findByRole('region', { name: 'Posibles duplicados' });
    await userEvent.click(within(region).getByRole('button', { name: /Revisar y fusionar/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Fusionar capturas' });
    await userEvent.click(within(dialog).getByRole('button', { name: /Fusionar 1/ }));
    expect(await screen.findByText(/— Fusionado: B/)).toBeInTheDocument();
    const merged = [...backend.cap.captures.values()].find((c) => c.content === 'B')!;
    expect(merged.status).toBe('merged');
  });
});
