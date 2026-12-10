import { clearMocks } from '@tauri-apps/api/mocks';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '@/app/App';
import { installSourcesBackend } from '@/test/fakeSources';

afterEach(() => clearMocks());

async function openSources() {
  render(<App />);
  await screen.findByRole('heading', { name: 'Biblioteca' });
  await userEvent.click(screen.getByRole('button', { name: 'Fuentes' }));
  return screen.findByRole('heading', { name: 'Fuentes' });
}

async function createVideo(url: string) {
  await userEvent.click(screen.getByRole('button', { name: /Nueva fuente/ }));
  await userEvent.selectOptions(screen.getByLabelText('Tipo de fuente'), 'video');
  await userEvent.selectOptions(screen.getByLabelText('Tipo de vídeo'), 'documentary');
  await userEvent.type(screen.getByLabelText('Título'), 'Roma');
  await userEvent.type(screen.getByLabelText('URL'), url);
  await userEvent.type(screen.getByLabelText('Conceptos principales'), 'Pax Romana{enter}cursus honorum');
  await userEvent.click(screen.getByRole('button', { name: 'Crear fuente' }));
  return screen.findByRole('heading', { level: 1, name: 'Roma' });
}

describe('fuentes de aprendizaje', () => {
  it('crea un documental con conceptos y varias marcas ordenadas', async () => {
    const backend = installSourcesBackend();
    await openSources();
    await createVideo('https://www.youtube.com/watch?v=abc');
    const created = backend.calls.find((c) => c.cmd === 'create_learning_source')!.args.input;
    expect(created).toMatchObject({ kind: 'video', mediaKind: 'documentary', mainConcepts: ['Pax Romana', 'cursus honorum'] });
    expect(screen.getByText('Pax Romana')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: /Marcas/ }));
    for (const [at, label] of [['1:02:03', 'Final'], ['12:30', 'Actium'], ['45', 'Inicio']]) {
      await userEvent.type(screen.getByLabelText('Minuto'), at!);
      await userEvent.type(screen.getByLabelText('Etiqueta'), label!);
      await userEvent.click(screen.getByRole('button', { name: /Añadir marca/ }));
      await screen.findByText(label!);
    }
    const items = within(screen.getByRole('list', { name: 'Marcas de tiempo' })).getAllByRole('listitem');
    expect(items.map((li) => li.textContent)).toEqual([expect.stringContaining('0:45'), expect.stringContaining('12:30'), expect.stringContaining('1:02:03')]);

    await userEvent.type(screen.getByLabelText('Minuto'), '12:75');
    await userEvent.click(screen.getByRole('button', { name: /Añadir marca/ }));
    expect(await screen.findByText(/Marca de tiempo no válida/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Abrir en 12:30' }));
    expect(backend.src.opened.at(-1)).toMatchObject({ timestampId: expect.any(Number) });
  });

  it('indica el minuto cuando la plataforma no admite saltar y avisa de que no hay transcripción', async () => {
    installSourcesBackend();
    await openSources();
    await createVideo('https://vimeo.com/1');
    await userEvent.click(screen.getByRole('tab', { name: /Marcas/ }));
    await userEvent.type(screen.getByLabelText('Minuto'), '12:30');
    await userEvent.click(screen.getByRole('button', { name: /Añadir marca/ }));
    await userEvent.click(await screen.findByRole('button', { name: 'Abrir en 12:30' }));
    expect(await screen.findByText('Ve al minuto 12:30')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: 'Adjuntos' }));
    expect(screen.getByText(/Sin transcripción/)).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Origen'), 'lawful_source');
    await userEvent.type(screen.getByLabelText('Texto'), 'Transcripción…');
    await userEvent.click(screen.getByRole('button', { name: /Guardar adjunto/ }));
    expect(await screen.findByText('Indica la URL de la fuente lícita')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Origen'), 'user_provided');
    await userEvent.click(screen.getByRole('button', { name: /Guardar adjunto/ }));
    expect(await within(await screen.findByRole('list', { name: 'Adjuntos' })).findByText(/Aportado por mí/)).toBeInTheDocument();
    expect(screen.queryByText(/Sin transcripción/)).not.toBeInTheDocument();
  });

  it('guarda citas de libro con capítulo y página', async () => {
    installSourcesBackend();
    await openSources();
    await userEvent.click(screen.getByRole('button', { name: /Nueva fuente/ }));
    await userEvent.type(screen.getByLabelText('Título'), 'SPQR');
    await userEvent.type(screen.getByLabelText('Autor'), 'Mary Beard');
    await userEvent.type(screen.getByLabelText('Resumen con tus palabras'), 'Mil años de Roma');
    await userEvent.click(screen.getByRole('button', { name: 'Crear fuente' }));
    await screen.findByRole('heading', { level: 1, name: 'SPQR' });
    expect(screen.queryByRole('tab', { name: /Marcas/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: /Citas/ }));
    await userEvent.type(screen.getByLabelText('Cita exacta'), 'Senatus populusque romanus');
    await userEvent.type(screen.getByLabelText('Capítulo'), '3');
    await userEvent.type(screen.getByLabelText('Página'), '112');
    await userEvent.click(screen.getByRole('button', { name: /Guardar cita/ }));
    expect(await screen.findByText('«Senatus populusque romanus»')).toBeInTheDocument();
    expect(screen.getByText(/Cap. 3 · p. 112/)).toBeInTheDocument();
  });

  it('rechaza URLs que no son web', async () => {
    installSourcesBackend();
    await openSources();
    await userEvent.click(screen.getByRole('button', { name: /Nueva fuente/ }));
    await userEvent.type(screen.getByLabelText('Título'), 'X');
    await userEvent.type(screen.getByLabelText('URL'), 'file:///etc/passwd');
    await userEvent.click(screen.getByRole('button', { name: 'Crear fuente' }));
    expect(await screen.findAllByText('Solo se admiten enlaces web (http o https)')).not.toHaveLength(0);
  });

  it('el editor de tarjeta enlaza una marca de la fuente', async () => {
    const backend = installSourcesBackend();
    await openSources();
    await createVideo('https://youtu.be/abc');
    await userEvent.click(screen.getByRole('tab', { name: /Marcas/ }));
    await userEvent.type(screen.getByLabelText('Minuto'), '12:30');
    await userEvent.type(screen.getByLabelText('Etiqueta'), 'Actium');
    await userEvent.click(screen.getByRole('button', { name: /Añadir marca/ }));
    await screen.findByText('Actium');

    await userEvent.click(screen.getByRole('button', { name: 'Biblioteca' }));
    await userEvent.click(await screen.findByRole('button', { name: /Nueva tarjeta/ }));
    await userEvent.type(screen.getByLabelText('Título'), 'Batalla de Actium');
    await userEvent.selectOptions(await screen.findByLabelText('Tipo de tarjeta'), await screen.findByRole('option', { name: 'Idiom' }));
    await userEvent.selectOptions(screen.getByLabelText('Fuente existente'), await screen.findByRole('option', { name: /Vídeo: Roma/ }));
    await userEvent.selectOptions(await screen.findByLabelText('Cita o marca de la fuente'), await screen.findByRole('option', { name: /Marca 12:30 Actium/ }));
    await userEvent.click(screen.getByRole('button', { name: /Añadir referencia/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Crear tarjeta' }));
    await screen.findByRole('heading', { level: 1, name: 'Batalla de Actium' });
    const sent = backend.calls.find((c) => c.cmd === 'create_knowledge_item')!.args.input as { citations: unknown[] };
    expect(sent.citations[0]).toMatchObject({ timestampSeconds: 750, timestampId: expect.any(Number), sourceId: expect.any(Number) });
  });
});
