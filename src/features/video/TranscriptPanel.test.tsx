import { clearMocks, mockConvertFileSrc } from '@tauri-apps/api/mocks';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from '@/app/App';
import { NOT_HANDLED } from '@/test/fakeBackend';
import { installSourcesBackend } from '@/test/fakeSources';

afterEach(() => clearMocks());
beforeEach(() => mockConvertFileSrc('macos'));

let picked: { fileName: string; text: string } | null = null;
const extra = (cmd: string) => (cmd === 'pick_transcript_file' ? picked : NOT_HANDLED);

async function openPlayer() {
  render(<App />);
  await screen.findByRole('heading', { name: 'Biblioteca' });
  await userEvent.click(screen.getByRole('button', { name: 'Fuentes' }));
  await screen.findByRole('heading', { name: 'Fuentes' });
  await userEvent.click(screen.getByRole('button', { name: /Nueva fuente/ }));
  await userEvent.selectOptions(screen.getByLabelText('Tipo de fuente'), 'video');
  await userEvent.type(screen.getByLabelText('Título'), 'Roma');
  await userEvent.type(screen.getByLabelText('URL'), 'https://vimeo.com/1');
  await userEvent.click(screen.getByRole('button', { name: 'Crear fuente' }));
  await screen.findByRole('heading', { level: 1, name: 'Roma' });
  await userEvent.click(screen.getByRole('button', { name: /Ver vídeo/ }));
  return screen.findByRole('region', { name: 'Transcripción' });
}

async function paste(panel: HTMLElement, text: string) {
  await userEvent.click(within(panel).getByRole('button', { name: 'Añadir transcripción' }));
  await userEvent.click(screen.getByLabelText('Texto de la transcripción'));
  await userEvent.paste(text);
  await userEvent.click(screen.getByRole('button', { name: 'Guardar transcripción' }));
  return within(panel).findByRole('list', { name: 'Segmentos de la transcripción' });
}

describe('transcripciones', () => {
  beforeEach(() => {
    picked = null;
  });

  it('sin transcripción lo indica y no intenta descargarla', async () => {
    const backend = installSourcesBackend(extra);
    const panel = await openPlayer();
    expect(within(panel).getByText(/Sin transcripción\. Pega una/)).toBeInTheDocument();
    expect(backend.src.videoCalls.filter((c) => c.cmd.includes('transcript')).map((c) => c.cmd)).toEqual(['get_transcripts']);
  });

  it('pega una transcripción con hablantes, muestra el origen y los segmentos', async () => {
    const backend = installSourcesBackend(extra);
    const panel = await openPlayer();
    const list = await paste(panel, '[0:05] Ana: Hola\n[0:09] Luis: ¿Qué tal?');
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('0:05');
    expect(items[0]).toHaveTextContent('Ana: Hola');
    expect(within(panel).getByText(/Aportado por mí/)).toBeInTheDocument();
    expect(backend.src.videoCalls.find((c) => c.cmd === 'add_transcript')!.args.input).toMatchObject({ origin: 'user_provided' });
  });

  it('importa un archivo y rellena el texto antes de guardar', async () => {
    picked = { fileName: 'clase.srt', text: '[0:01] Hola' };
    installSourcesBackend(extra);
    const panel = await openPlayer();
    await userEvent.click(within(panel).getByRole('button', { name: 'Añadir transcripción' }));
    await userEvent.click(screen.getByRole('button', { name: /Importar archivo/ }));
    expect(await screen.findByDisplayValue('[0:01] Hola')).toBeInTheDocument();
    expect(screen.getByLabelText('Título')).toHaveValue('clase.srt');
  });

  it('pide la URL si el origen es una fuente lícita', async () => {
    installSourcesBackend(extra);
    const panel = await openPlayer();
    await userEvent.click(within(panel).getByRole('button', { name: 'Añadir transcripción' }));
    await userEvent.click(screen.getByLabelText('Texto de la transcripción'));
    await userEvent.paste('[0:01] Hola');
    await userEvent.selectOptions(screen.getByLabelText('Origen del texto'), 'lawful_source');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar transcripción' }));
    expect(await screen.findByText('Indica la URL de la fuente lícita')).toBeInTheDocument();
  });

  it('muestra los huecos como «Sin transcripción» sin crear segmentos', async () => {
    installSourcesBackend(extra);
    const panel = await openPlayer();
    const list = await paste(panel, '[0:00-2:00] Uno\n[3:10] Dos');
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    expect(within(list).getByText('Sin transcripción (2:00–3:10)')).toBeInTheDocument();
    expect(within(list).getAllByRole('checkbox')).toHaveLength(2);
  });

  it('resalta el segmento de la posición actual y salta al pulsarlo', async () => {
    installSourcesBackend(extra);
    const panel = await openPlayer();
    const list = await paste(panel, '[0:05] Uno\n[0:09] Dos');
    await userEvent.type(screen.getByLabelText('Ajustar a'), '0:07');
    await userEvent.click(screen.getByRole('button', { name: 'Ajustar' }));
    const items = within(list).getAllByRole('listitem');
    expect(items[0]).toHaveAttribute('aria-current', 'true');
    expect(items[1]).not.toHaveAttribute('aria-current');
    await userEvent.click(within(items[1]!).getByRole('button', { name: 'Ir a 0:09' }));
    expect(within(list).getAllByRole('listitem')[1]).toHaveAttribute('aria-current', 'true');
  });

  it('las líneas sin marca se muestran sin tiempo y no se pueden usar para saltar', async () => {
    installSourcesBackend(extra);
    const panel = await openPlayer();
    const list = await paste(panel, '[0:05] Con marca\nSin marca');
    const items = within(list).getAllByRole('listitem');
    expect(items[1]).toHaveTextContent('--:--');
    expect(within(items[1]!).queryByRole('button')).not.toBeInTheDocument();
  });

  it('crea una propuesta desde segmentos contiguos y la cita conserva el tiempo y la fuente', async () => {
    const backend = installSourcesBackend(extra);
    const panel = await openPlayer();
    const list = await paste(panel, '[12:30] Cruzó el Rubicón.\n[12:41] Y empezó la guerra.\n[13:00] Final.');
    await userEvent.click(within(list).getByLabelText('Seleccionar segmento 1'));
    await userEvent.click(within(list).getByLabelText('Seleccionar segmento 2'));
    await userEvent.click(within(panel).getByRole('button', { name: /Crear propuesta de tarjeta/ }));
    expect(await within(panel).findByText(/Propuesta creada/)).toBeInTheDocument();
    expect(backend.src.videoCalls.find((c) => c.cmd === 'create_excerpt_from_segments')!.args.ordinals).toEqual([0, 1]);
    // Ninguna tarjeta se ha creado: solo hay una propuesta pendiente.
    expect(backend.src.candidates.filter((c) => c.status === 'pending')).toHaveLength(1);

    await userEvent.click(screen.getByRole('button', { name: /Volver/ }));
    await userEvent.click(await screen.findByRole('tab', { name: /Citas/ }));
    const cites = await screen.findByRole('list', { name: 'Citas' });
    expect(cites).toHaveTextContent('Cruzó el Rubicón. Y empezó la guerra.');
    expect(cites).toHaveTextContent('12:30–13:00');
    expect(within(cites).getByRole('button', { name: /Abrir en 12:30/ })).toBeInTheDocument();
  });

  it('rechaza segmentos no contiguos', async () => {
    installSourcesBackend(extra);
    const panel = await openPlayer();
    const list = await paste(panel, '[0:01] Uno\n[0:02] Dos\n[0:03] Tres');
    await userEvent.click(within(list).getByLabelText('Seleccionar segmento 1'));
    await userEvent.click(within(list).getByLabelText('Seleccionar segmento 3'));
    await userEvent.click(within(panel).getByRole('button', { name: /Crear propuesta de tarjeta/ }));
    expect(await within(panel).findByText('Selecciona segmentos contiguos')).toBeInTheDocument();
  });
});
