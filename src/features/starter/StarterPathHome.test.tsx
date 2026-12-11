import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { StarterPath } from '@/lib/ipc/starterPack';
import { StarterPathHome } from './StarterPathHome';
import { StarterPrompt } from './StarterPrompt';

afterEach(() => clearMocks());

const mod = (over: Partial<StarterPath['domains'][number]['modules'][number]>) => ({
  key: 'm',
  order: 1,
  title: 'Módulo',
  level: null,
  era: null,
  description: '',
  base: false,
  cardCount: 4,
  imported: false,
  topicId: null,
  statusCounts: {},
  pendingNew: 0,
  affinity: [],
  belowLevel: false,
  ...over,
});

const path: StarterPath = {
  packId: 'core',
  packVersion: '1',
  libraryEmpty: true,
  domains: [
    {
      domainId: 'english',
      name: 'Inglés',
      next: { key: 'en-05-phrasal-1', title: 'Phrasal verbs I', rule: 'affinity', reason: 'Afín a tu interés Expresiones naturales (importancia 3).' },
      completed: false,
      modules: [
        mod({ key: 'en-01-survival', order: 1, title: 'Supervivencia', level: 'A1', base: true, belowLevel: true, cardCount: 10 }),
        mod({ key: 'en-05-phrasal-1', order: 5, title: 'Phrasal verbs I', level: 'A2–B1', cardCount: 10, affinity: [{ label: 'Expresiones naturales', importance: 3 }] }),
      ],
    },
    {
      domainId: 'history',
      name: 'Historia',
      next: { key: 'hi-03-07', title: 'Roma: República', rule: 'in_progress', reason: 'Ruta de inicio: 2 tarjetas pendientes.' },
      completed: false,
      modules: [
        mod({ key: 'hi-03-07', order: 7, title: 'Roma: República', era: 'Roma', imported: true, topicId: 4, statusCounts: { captured: 4 }, pendingNew: 2 }),
      ],
    },
  ],
};

const previewCard = (index: number, title: string, duplicate = false) => ({
  index,
  position: `#${index + 1}`,
  title,
  domainId: 'english',
  cardTypeLabel: 'Vocabulario',
  newCardType: false,
  status: 'captured',
  declaredStatus: 'captured',
  duplicate: duplicate ? { kind: 'exact', itemId: 9, title, position: null } : null,
  defaultDecision: duplicate ? 'skip' : 'create',
  warnings: [],
  evidenceCount: 0,
  applicationCount: 0,
});

function setup(data: StarterPath = path) {
  const calls: { cmd: string; args: Record<string, unknown> }[] = [];
  mockIPC((cmd, args) => {
    calls.push({ cmd, args: (args ?? {}) as Record<string, unknown> });
    switch (cmd) {
      case 'starter_path_get':
        return data;
      case 'starter_module_cards':
        return [{ uid: 'en-0501', title: 'Give up', cardType: 'phrasal_verb', definition: 'Dejar de intentar algo.', questionCount: 2 }];
      case 'starter_pack_preview':
        return { previewId: 'p1', fileName: 'starter-pack/core@1/english', format: 'json', cards: [previewCard(0, 'Give up', true), { ...previewCard(1, 'Look after'), warnings: ['Tema nuevo: se creará'] }], errors: [], warnings: ['Aviso del archivo'] };
      case 'starter_pack_import':
        return { importId: 3, created: 1, skippedDuplicate: 1, skippedUser: 0, errors: 0, itemIds: [10] };
      default:
        return null;
    }
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return { calls, client };
}

describe('Ruta de inicio', () => {
  it('muestra por dónde empezar, el motivo, el nivel y la afinidad', async () => {
    const { client } = setup();
    render(
      <QueryClientProvider client={client}>
        <StarterPathHome />
      </QueryClientProvider>,
    );
    expect(await screen.findByText(/Empieza por aquí: Phrasal verbs I/)).toBeInTheDocument();
    expect(screen.getByText(/Afín a tu interés Expresiones naturales/)).toBeInTheDocument();
    expect(screen.getByText(/Repaso opcional/)).toBeInTheDocument();
    expect(screen.getByText('Afín a tu perfil: Expresiones naturales (3)')).toBeInTheDocument();
    const recommended = screen.getAllByRole('listitem').find((li) => li.getAttribute('aria-current') === 'step');
    expect(recommended).toHaveTextContent('Phrasal verbs I');
  });

  it('cambia de dominio y muestra el estado del módulo importado', async () => {
    const { client } = setup();
    render(
      <QueryClientProvider client={client}>
        <StarterPathHome />
      </QueryClientProvider>,
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Historia' }));
    expect(screen.getByText(/2 sin empezar/)).toBeInTheDocument();
    expect(screen.getByText('Roma')).toBeInTheDocument(); // era heading
    expect(screen.getByRole('button', { name: 'Revisar importación' })).toBeInTheDocument();
  });

  it('enseña las tarjetas de un módulo antes de importarlo', async () => {
    const { client, calls } = setup();
    render(
      <QueryClientProvider client={client}>
        <StarterPathHome />
      </QueryClientProvider>,
    );
    const row = (await screen.findAllByRole('listitem')).find((li) => li.textContent?.includes('Phrasal verbs I'))!;
    await userEvent.click(within(row).getByRole('button', { name: /Ver tarjetas/ }));
    expect(await within(row).findByText('Give up')).toBeInTheDocument();
    expect(calls.find((c) => c.cmd === 'starter_module_cards')?.args).toEqual({ domainId: 'english', moduleKey: 'en-05-phrasal-1' });
  });

  it('importa un módulo con vista previa, sin duplicar las tarjetas que ya existen', async () => {
    const { client, calls } = setup();
    render(
      <QueryClientProvider client={client}>
        <StarterPathHome />
      </QueryClientProvider>,
    );
    const row = (await screen.findAllByRole('listitem')).find((li) => li.textContent?.includes('Phrasal verbs I'))!;
    await userEvent.click(within(row).getByRole('button', { name: 'Importar' }));
    expect(await screen.findByText(/2 tarjetas · se crearán 1/)).toBeInTheDocument();
    expect(screen.getByText('Aviso del archivo')).toBeInTheDocument();
    expect(screen.getByText('Tema nuevo: se creará')).toBeInTheDocument();
    expect(calls.find((c) => c.cmd === 'starter_pack_preview')?.args).toEqual({ selection: { domainId: 'english', moduleKeys: ['en-05-phrasal-1'] } });
    await userEvent.click(screen.getByRole('button', { name: 'Importar 1 tarjetas' }));
    expect(await screen.findByRole('status')).toHaveTextContent('1 tarjetas creadas y 1 que ya tenías');
    expect(calls.find((c) => c.cmd === 'starter_pack_import')?.args).toEqual({
      previewId: 'p1',
      decisions: [
        { index: 0, decision: 'skip' },
        { index: 1, decision: 'create' },
      ],
    });
  });

  it('cancelar la vista previa la descarta en el backend', async () => {
    const { client, calls } = setup();
    render(
      <QueryClientProvider client={client}>
        <StarterPathHome />
      </QueryClientProvider>,
    );
    await userEvent.click(await screen.findByRole('button', { name: /Importar todo$/ }));
    expect(calls.find((c) => c.cmd === 'starter_pack_preview')?.args).toEqual({ selection: { domainId: null, moduleKeys: [] } });
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar' }));
    expect(calls.some((c) => c.cmd === 'starter_pack_cancel' && c.args.previewId === 'p1')).toBe(true);
  });
});

describe('Aviso en Hoy', () => {
  it('con la biblioteca vacía invita a empezar y abre la ruta', async () => {
    const { client } = setup();
    const onOpen = vi.fn();
    render(
      <QueryClientProvider client={client}>
        <StarterPrompt onOpen={onOpen} />
      </QueryClientProvider>,
    );
    expect(await screen.findByText(/Aún no tienes tarjetas/)).toBeInTheDocument();
    expect(screen.getByText(/Phrasal verbs I/)).toBeInTheDocument();
    // A module in progress is already in the daily plan: not repeated here.
    expect(screen.queryByText(/Roma: República/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Abrir la ruta de inicio' }));
    expect(onOpen).toHaveBeenCalled();
  });

  it('no aparece si no hay nada que proponer', async () => {
    const { client } = setup({ ...path, libraryEmpty: false, domains: path.domains.map((d) => ({ ...d, next: null, completed: true })) });
    const { container } = render(
      <QueryClientProvider client={client}>
        <StarterPrompt onOpen={vi.fn()} />
      </QueryClientProvider>,
    );
    await new Promise((r) => setTimeout(r, 20));
    expect(container).toBeEmptyDOMElement();
  });
});
