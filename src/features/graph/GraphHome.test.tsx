import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Graph, GraphFilter } from '@/lib/ipc/graph';
import { fakeGraph } from '@/test/fakeGraph';
import { GraphHome } from './GraphHome';

// jsdom has no canvas: the canvas wrapper is replaced by a button that selects a node.
vi.mock('./GraphCanvas', () => ({
  GraphCanvas: ({ onSelect }: { onSelect: (k: string | null) => void }) => (
    <div data-testid="graph-canvas">
      <button onClick={() => onSelect('source:1')}>seleccionar fuente</button>
    </div>
  ),
}));

afterEach(() => clearMocks());

const catalog = [
  { id: 'history', name: 'Historia', isBuiltin: true, options: [] },
  { id: 'rhetoric', name: 'Retórica', isBuiltin: true, options: [] },
];

function setup(graph: Graph | ((filter: GraphFilter) => Graph) = fakeGraph(), topics: unknown[] = []) {
  const calls: { cmd: string; args: Record<string, unknown> }[] = [];
  mockIPC((cmd, args) => {
    calls.push({ cmd, args: (args ?? {}) as Record<string, unknown> });
    switch (cmd) {
      case 'get_learning_profile':
        return { catalog, onboardingCompletedAt: '2026-12-01T00:00:00Z', domains: [], goals: [], preferences: {}, availability: [], sessions: [], budget: null, nickname: '', uiLanguage: 'es', onboardingStep: 6 };
      case 'get_graph':
        return typeof graph === 'function' ? graph((args as { filter: GraphFilter }).filter) : graph;
      case 'list_topics':
        return topics;
      case 'list_card_types':
        return [];
      case 'search_knowledge':
        return { total: 1, items: [{ id: 9, uid: 'u', title: 'Anáfora', shortDefinition: '', domainId: 'rhetoric', cardTypeId: 1, cardTypeLabel: 'Técnica', status: 'captured', isFavorite: false, nextReviewAt: null, createdAt: '', updatedAt: '', archivedAt: null, snippet: null }] };
      case 'create_graph_link':
        return 5;
      case 'remove_graph_link':
        return null;
      default:
        return null;
    }
  });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <GraphHome />
    </QueryClientProvider>,
  );
  return calls;
}

describe('grafo', () => {
  it('seleccionar un nodo muestra sus relaciones marcando manual/derivada y entre dominios', async () => {
    setup();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'seleccionar fuente' }));
    const panel = screen.getByRole('complementary', { name: 'Detalle del nodo' });
    expect(within(panel).getByText('Cicerón en el Senado')).toBeInTheDocument();
    expect(within(panel).getByText(/Manual · entre dominios/)).toBeInTheDocument();
    expect(within(panel).getByText(/derivada: la tarjeta cita esta fuente/)).toBeInTheDocument();
  });

  it('solo las relaciones manuales se pueden editar o quitar', async () => {
    const calls = setup();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'seleccionar fuente' }));
    const panel = screen.getByRole('complementary', { name: 'Detalle del nodo' });
    expect(within(panel).getAllByRole('button', { name: 'Quitar' })).toHaveLength(1);
    await user.click(within(panel).getByRole('button', { name: 'Quitar' }));
    expect(calls.find((c) => c.cmd === 'remove_graph_link')?.args).toMatchObject({ id: 1 });
  });

  it('filtra por entre dominios y centra la vecindad enviando el filtro al backend', async () => {
    const calls = setup();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Filtrar' }));
    await user.click(screen.getByLabelText('Solo entre dominios'));
    await user.click(await screen.findByRole('button', { name: 'seleccionar fuente' }));
    await user.click(screen.getByRole('button', { name: 'Centrar vecindad' }));
    const last = [...calls].reverse().find((c) => c.cmd === 'get_graph');
    expect(last?.args).toMatchObject({ filter: { crossDomainOnly: true, center: { kind: 'source', id: 1 }, hops: 1 } });
  });

  it('la vista de lista muestra lo mismo como frases y las derivadas llevan su origen', async () => {
    setup();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Lista' }));
    const list = screen.getByRole('list', { name: 'Relaciones' });
    expect(within(list).getByText('Documental Imperio romano se usa en Ethos')).toBeInTheDocument();
    expect(within(list).getByText(/derivada: la tarjeta cita esta fuente/)).toBeInTheDocument();
  });

  it('crea una relación manual con explicación desde el nodo seleccionado', async () => {
    const calls = setup();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'seleccionar fuente' }));
    await user.click(screen.getByRole('button', { name: 'Nueva relación' }));
    await user.click(await screen.findByRole('button', { name: 'Anáfora' }));
    await user.type(screen.getByLabelText('Explicación (opcional)'), 'usa anáfora');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(calls.find((c) => c.cmd === 'create_graph_link')?.args).toMatchObject({
      input: { from: { kind: 'source', id: 1 }, to: { kind: 'card', id: 9 }, relationType: 'related_to', explanation: 'usa anáfora' },
    });
  });

  const big = fakeGraph({ nodes: [], edges: [], truncated: true, totalNodes: 812 });

  it('si no cabe todo se abre en un tema, que se puede cambiar', async () => {
    const topic = (id: number, name: string, itemCount: number) => ({ id, name, parentId: null, domainId: 'history', description: '', archived: false, itemCount });
    const calls = setup((f) => (f.center ? fakeGraph() : big), [topic(4, 'Roma', 6), topic(5, 'Grecia', 9)]);
    expect(await screen.findByTestId('graph-canvas')).toBeInTheDocument();
    const centers = () => calls.filter((c) => c.cmd === 'get_graph').map((c) => (c.args.filter as GraphFilter).center);
    expect(centers().at(-1)).toEqual({ kind: 'topic', id: 5 });
    await userEvent.selectOptions(screen.getByLabelText('Tema'), 'Roma');
    expect(centers().at(-1)).toEqual({ kind: 'topic', id: 4 });
    await userEvent.click(await screen.findByRole('button', { name: 'Ver todo' }));
    expect(await screen.findByText(/No cabe todo a la vez/)).toBeInTheDocument();
  });

  it('avisa cuando no cabe y no hay temas, y no dibuja nada', async () => {
    setup(big);
    expect(await screen.findByText(/No cabe todo a la vez \(812 elementos\)/)).toBeInTheDocument();
    expect(screen.queryByTestId('graph-canvas')).not.toBeInTheDocument();
  });
});

describe('conexiones en la ficha de tarjeta', () => {
  it('lista las relaciones de la tarjeta y permite quitar las manuales', async () => {
    const calls: { cmd: string; args: Record<string, unknown> }[] = [];
    mockIPC((cmd, args) => {
      calls.push({ cmd, args: (args ?? {}) as Record<string, unknown> });
      if (cmd === 'get_graph') return fakeGraph();
      return null;
    });
    const { ConnectionsPanel } = await import('./ConnectionsPanel');
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ConnectionsPanel itemId={2} title="Ethos" />
      </QueryClientProvider>,
    );
    expect(await screen.findByText('Documental Imperio romano')).toBeInTheDocument();
    expect(screen.getByText(/Manual · entre dominios/)).toBeInTheDocument();
    expect(calls.find((c) => c.cmd === 'get_graph')?.args).toMatchObject({ filter: { center: { kind: 'card', id: 2 }, hops: 1 } });
    await userEvent.setup().click(screen.getByRole('button', { name: 'Quitar' }));
    expect(calls.find((c) => c.cmd === 'remove_graph_link')?.args).toMatchObject({ id: 1 });
  });
});
