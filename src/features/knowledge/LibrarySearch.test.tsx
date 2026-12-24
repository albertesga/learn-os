import { clearMocks } from '@tauri-apps/api/mocks';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '@/app/App';
import { emptyItem } from '@/lib/ipc/knowledge';
import { installKnowledgeBackend } from '@/test/fakeKnowledge';
import { openScreen } from '@/test/openScreen';

afterEach(() => clearMocks());

type Backend = ReturnType<typeof installKnowledgeBackend>;

/** Seeds cards through the fake IPC, like the real app would have them stored. */
async function seed(backend: Backend) {
  const { invoke } = await import('@tauri-apps/api/core');
  const ice = { ...emptyItem('english', 1), title: 'Break the ice', tags: ['social'] };
  ice.examples = [{ id: null, kind: 'sentence', text: 'A joke to melt the frost', translation: '' }];
  await invoke('create_knowledge_item', { input: ice });
  await invoke('create_knowledge_item', { input: { ...emptyItem('history', 2), title: 'Batalla de Maratón', tags: ['grecia'] } });
  void backend;
}

const results = () => screen.findByRole('list', { name: 'Tarjetas' });

describe('búsqueda y organización', () => {
  it('busca sin acentos y resalta la coincidencia en el fragmento', async () => {
    const backend = installKnowledgeBackend();
    await seed(backend);
    render(<App />);
    await openScreen('Biblioteca');
    await screen.findByRole('heading', { name: 'Tus tarjetas' });
    await userEvent.type(screen.getByLabelText('Buscar en la biblioteca'), 'maraton');
    await waitFor(async () => expect(within(await results()).queryByText('Break the ice')).toBeNull());
    expect(within(await results()).getByRole('button', { name: /Batalla de Maratón/ })).toBeInTheDocument();

    await userEvent.clear(screen.getByLabelText('Buscar en la biblioteca'));
    await userEvent.type(screen.getByLabelText('Buscar en la biblioteca'), 'frost');
    const mark = await screen.findByText('frost', { selector: 'mark' });
    expect(mark.closest('[data-testid="snippet"]')).toHaveTextContent('A joke to melt the frost');
  });

  it('filtra por etiqueta y muestra favoritas y recientes', async () => {
    const backend = installKnowledgeBackend();
    await seed(backend);
    render(<App />);
    await openScreen('Biblioteca');
    await screen.findByRole('heading', { name: 'Tus tarjetas' });
    await userEvent.click(screen.getByText('Filtrar'));
    await userEvent.selectOptions(await screen.findByLabelText('Etiqueta'), 'grecia');
    await waitFor(async () => expect(within(await results()).queryByText('Break the ice')).toBeNull());
    expect(backend.calls.at(-1)!.args).toMatchObject({ query: { tags: ['grecia'] } });

    await userEvent.click(within(await results()).getByText('Batalla de Maratón'));
    await userEvent.click(await screen.findByRole('button', { name: /Marcar favorita/ }));
    expect(await screen.findByRole('button', { name: /Favorita/ })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(within(screen.getByRole('main')).getByRole('button', { name: /Biblioteca/ }));
    await userEvent.click(await screen.findByRole('tab', { name: 'Favoritas' }));
    await waitFor(async () => expect(within(await results()).getAllByRole('listitem')).toHaveLength(1));
    await userEvent.click(screen.getByRole('tab', { name: 'Recientes' }));
    await waitFor(async () => expect(within(await results()).getAllByRole('listitem')).toHaveLength(2));
  });

  it('explora por área y por tema, y las tarjetas sin estudiar dicen «Sin empezar»', async () => {
    const backend = installKnowledgeBackend();
    await seed(backend);
    render(<App />);
    await openScreen('Biblioteca');
    const history = await screen.findByRole('button', { name: /^Historia, 1 tarjeta/ });
    expect(screen.queryByLabelText('Tema')).toBeNull();
    await userEvent.click(history);
    expect(history).toHaveAttribute('aria-pressed', 'true');
    await waitFor(async () => expect(within(await results()).queryByText('Break the ice')).toBeNull());
    expect(within(await results()).getByRole('button', { name: /Batalla de Maratón/ })).toHaveTextContent('Sin empezar');
    expect(backend.calls.filter((c) => c.cmd === 'search_knowledge').at(-1)!.args).toMatchObject({ query: { domainIds: ['history'] } });
    await userEvent.click(history);
    await waitFor(async () => expect(within(await results()).getByText('Break the ice')).toBeInTheDocument());
  });

  it('Favoritas vacía explica cómo se llena', async () => {
    const backend = installKnowledgeBackend();
    await seed(backend);
    render(<App />);
    await openScreen('Biblioteca');
    await userEvent.click(await screen.findByRole('tab', { name: 'Favoritas' }));
    expect(await screen.findByRole('heading', { name: 'Aún no tienes favoritas' })).toBeInTheDocument();
    expect(screen.getByText(/pulsa la estrella/)).toBeInTheDocument();
  });

  it('crea temas anidados, los asigna desde el editor y filtra por tema', async () => {
    const backend = installKnowledgeBackend();
    await seed(backend);
    render(<App />);
    await openScreen('Biblioteca');
    await userEvent.click(await screen.findByRole('button', { name: 'Gestionar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Temas y colecciones' }));
    const topics = await screen.findByRole('region', { name: 'Temas' });
    await userEvent.type(within(topics).getByLabelText('Nuevo tema'), 'Grecia');
    await userEvent.click(within(topics).getByRole('button', { name: 'Crear tema' }));
    await within(topics).findByText('Grecia', { selector: 'li span' });
    await userEvent.type(within(topics).getByLabelText('Nuevo tema'), 'Guerras médicas');
    await userEvent.selectOptions(within(topics).getByLabelText('Dentro de (tema)'), 'Grecia');
    await userEvent.click(within(topics).getByRole('button', { name: 'Crear tema' }));
    await within(topics).findByText('Guerras médicas', { selector: 'li span' });
    expect(backend.topics.at(-1)).toMatchObject({ name: 'Guerras médicas', parentId: backend.topics[0]!.id });

    await userEvent.click(within(screen.getByRole('main')).getByRole('button', { name: /Biblioteca/ }));
    await userEvent.click(within(await results()).getByText('Batalla de Maratón'));
    await userEvent.click(await screen.findByRole('button', { name: /Editar/ }));
    await userEvent.click(await screen.findByLabelText('Grecia › Guerras médicas'));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(await screen.findByText(/Temas: Grecia › Guerras médicas/)).toBeInTheDocument();
  });

  it('renombra etiquetas', async () => {
    const backend = installKnowledgeBackend();
    await seed(backend);
    render(<App />);
    await openScreen('Biblioteca');
    await userEvent.click(await screen.findByRole('button', { name: 'Gestionar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Temas y colecciones' }));
    const tags = await screen.findByRole('region', { name: 'Etiquetas' });
    await within(tags).findByText('grecia (1)');
    await userEvent.selectOptions(within(tags).getByLabelText('Etiqueta'), 'grecia');
    await userEvent.type(within(tags).getByLabelText('Nuevo nombre'), 'Grecia antigua');
    await userEvent.click(within(tags).getByRole('button', { name: 'Renombrar' }));
    expect(await within(tags).findByText('Grecia antigua (1)')).toBeInTheDocument();
  });
});
