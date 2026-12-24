import { clearMocks } from '@tauri-apps/api/mocks';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '@/app/App';
import { installKnowledgeBackend } from '@/test/fakeKnowledge';
import { openScreen } from '@/test/openScreen';

afterEach(() => clearMocks());

const openLibrary = async () => {
  render(<App />);
  await openScreen('Biblioteca');
  return screen.findByRole('heading', { name: 'Tus tarjetas' });
};

async function createIdiom() {
  await userEvent.click(screen.getByRole('button', { name: /Nueva tarjeta/ }));
  await screen.findByRole('heading', { name: 'Nueva tarjeta' });
  await userEvent.type(screen.getByLabelText('Título'), 'Break the ice');
  await userEvent.selectOptions(await screen.findByLabelText('Tipo de tarjeta'), await screen.findByRole('option', { name: 'Idiom' }));
  await userEvent.type(await screen.findByLabelText('Significado en español'), 'romper el hielo');
  await userEvent.selectOptions(screen.getByLabelText('Registro / formalidad'), 'informal');
  await userEvent.type(screen.getByLabelText('Etiquetas'), 'social, work');
  await userEvent.click(screen.getByRole('button', { name: /Añadir ejemplo/ }));
  await userEvent.type(screen.getByLabelText('Ejemplo 1'), 'He told a joke to break the ice.');
  await userEvent.selectOptions(screen.getByLabelText('Tipo de fuente'), 'video');
  await userEvent.type(screen.getByLabelText('Título de la fuente'), 'Charla TED');
  await userEvent.type(screen.getByLabelText('Minuto del vídeo'), '12:30');
  await userEvent.click(screen.getByRole('button', { name: /Añadir referencia/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Crear tarjeta' }));
  return screen.findByRole('heading', { level: 1, name: 'Break the ice' });
}

describe('biblioteca de conocimiento', () => {
  it('crea una tarjeta de inglés con campos del tipo, ejemplo y referencia', async () => {
    const backend = installKnowledgeBackend();
    await openLibrary();
    expect(await screen.findByText('Tu biblioteca está vacía')).toBeInTheDocument();
    await createIdiom();

    const sent = backend.calls.find((c) => c.cmd === 'create_knowledge_item')!.args.input as Record<string, unknown>;
    expect(sent).toMatchObject({
      title: 'Break the ice',
      domainId: 'english',
      cardTypeId: 1,
      tags: ['social', 'work'],
      typeFields: { spanish_meaning: 'romper el hielo', register: 'informal' },
      examples: [{ kind: 'example', text: 'He told a joke to break the ice.' }],
      citations: [{ newSource: { kind: 'video', title: 'Charla TED' }, timestampSeconds: 750 }],
    });
    expect(screen.getByText('Informal')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Procedencia' }));
    expect(screen.getByText(/Vídeo: Charla TED/)).toBeInTheDocument();
    expect(screen.getByText(/12:30/)).toBeInTheDocument();

    await userEvent.click(within(screen.getByRole('main')).getByRole('button', { name: /Biblioteca/ }));
    const list = await screen.findByRole('list', { name: 'Tarjetas' });
    expect(within(list).getByText('Break the ice')).toBeInTheDocument();
    expect(within(list).getByText('Sin empezar')).toBeInTheDocument();
  });

  it('muestra errores de validación del backend', async () => {
    installKnowledgeBackend();
    await openLibrary();
    await userEvent.click(screen.getByRole('button', { name: /Nueva tarjeta/ }));
    await userEvent.click(await screen.findByRole('button', { name: 'Crear tarjeta' }));
    expect(await screen.findAllByText('El título es obligatorio')).not.toHaveLength(0);
  });

  it('no deja consolidar sin evidencia y explica qué falta', async () => {
    installKnowledgeBackend();
    await openLibrary();
    await createIdiom();
    const status = screen.getByRole('region', { name: 'Estado' });
    await userEvent.selectOptions(within(status).getByLabelText('Cambiar a'), 'consolidated');
    expect(within(status).getByText('Registra al menos una aplicación')).toBeInTheDocument();
    expect(within(status).getByRole('button', { name: 'Aplicar' })).toBeDisabled();

    // A recorded retrieval enables "Recuperado".
    await userEvent.click(screen.getByRole('tab', { name: 'Evidencia y aplicaciones' }));
    await userEvent.click(screen.getByRole('button', { name: 'Registrar' }));
    await screen.findByText(/Recuperación acertado/);
    await userEvent.selectOptions(within(status).getByLabelText('Cambiar a'), 'retrieved');
    await userEvent.click(within(status).getByRole('button', { name: 'Aplicar' }));
    expect(await within(status).findByText('Recuperado')).toBeInTheDocument();
  });

  it('registra aplicaciones y conserva versiones al editar y restaurar', async () => {
    const backend = installKnowledgeBackend();
    await openLibrary();
    await createIdiom();
    await userEvent.click(screen.getByRole('tab', { name: 'Evidencia y aplicaciones' }));
    await userEvent.type(screen.getByLabelText('Qué hiciste'), 'Lo usé en una reunión');
    await userEvent.click(screen.getByRole('button', { name: 'Registrar aplicación' }));
    expect(await screen.findByText(/Lo usé en una reunión/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Editar/ }));
    const def = await screen.findByLabelText('Definición breve');
    await userEvent.type(def, 'Romper el hielo');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    await screen.findByText('Romper el hielo');
    expect(backend.calls.find((c) => c.cmd === 'update_knowledge_item')!.args.expectedVersion).toBe(1);

    await userEvent.click(screen.getByRole('tab', { name: 'Historial' }));
    await userEvent.click(await screen.findByRole('button', { name: /v1 · Creación/ }));
    await userEvent.click(await screen.findByRole('button', { name: 'Restaurar esta versión' }));
    await screen.findByText(/versión 3/);
    expect(backend.items.get(1)!.detail.content.shortDefinition).toBe('');
  });

  it('crea un tipo de tarjeta propio', async () => {
    const backend = installKnowledgeBackend();
    await openLibrary();
    await userEvent.click(screen.getByRole('button', { name: 'Gestionar' }));
    await userEvent.click(screen.getByRole('button', { name: /Tipos de tarjeta/ }));
    await userEvent.click(await screen.findByRole('button', { name: /Nuevo tipo/ }));
    await userEvent.type(screen.getByLabelText('Nombre del tipo'), 'Argumento filosófico');
    await userEvent.click(screen.getByRole('button', { name: /Añadir campo/ }));
    await userEvent.type(screen.getByLabelText('Campo 1'), 'Premisas');
    await userEvent.selectOptions(screen.getByLabelText('Clase del campo 1'), 'list');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar tipo' }));
    expect(await screen.findByText('Argumento filosófico')).toBeInTheDocument();
    expect(backend.calls.find((c) => c.cmd === 'create_card_type')!.args.input).toMatchObject({
      label: 'Argumento filosófico',
      fields: [{ label: 'Premisas', kind: 'list' }],
    });
  });
});

describe('aviso de duplicados', () => {
  it('avisa al escribir un título existente y permite guardar igualmente', async () => {
    const backend = installKnowledgeBackend();
    await openLibrary();
    await createIdiom();
    await userEvent.click(within(screen.getByRole('main')).getByRole('button', { name: /Biblioteca/ }));
    await userEvent.click(await screen.findByRole('button', { name: /Nueva tarjeta/ }));
    await userEvent.type(await screen.findByLabelText('Título'), 'break the  ice');
    await userEvent.selectOptions(await screen.findByLabelText('Tipo de tarjeta'), await screen.findByRole('option', { name: 'Idiom' }));
    expect(await screen.findByText(/Ya existe una tarjeta con este título en el mismo dominio y tipo/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Crear tarjeta' }));
    await screen.findByRole('heading', { level: 1, name: 'break the ice' });
    expect(backend.items.size).toBe(2);
  });
});
