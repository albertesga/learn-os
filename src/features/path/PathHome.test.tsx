import { clearMocks } from '@tauri-apps/api/mocks';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { installFakeBackend, NOT_HANDLED } from '@/test/fakeBackend';
import { fakeModule, fakePath, lessonAnswer } from '@/test/fakeLesson';
import { renderWithQuery } from '@/test/renderWithQuery';
import { PathHome } from './PathHome';

afterEach(() => clearMocks());

const path = fakePath([
  // The pack's order; the profile puts English first.
  {
    domainId: 'history',
    name: 'Historia',
    next: null,
    completed: false,
    modules: [
      fakeModule({ key: 'hi-01', title: 'Prehistoria · Neolítico', era: 'Prehistoria', level: null, imported: true, remembered: 4 }),
      fakeModule({ key: 'hi-02', title: 'Roma · La República', era: 'Roma', level: null }),
    ],
  },
  {
    domainId: 'english',
    name: 'Inglés',
    completed: false,
    next: { key: 'en-02', title: 'Verbos base', rule: 'in_progress', reason: 'Te quedan 6 tarjetas de este tema.' },
    modules: [
      fakeModule({ key: 'en-01', title: 'Supervivencia', imported: true, remembered: 10 }),
      fakeModule({ key: 'en-02', order: 2, title: 'Verbos base', imported: true, pendingNew: 6, remembered: 3 }),
      fakeModule({ key: 'en-03', order: 3, title: 'Conectores', affinity: [{ label: 'Speaking', importance: 3 }] }),
    ],
  },
]);

function setup(initialDomainId?: string) {
  const calls: { cmd: string; args: Record<string, unknown> }[] = [];
  installFakeBackend({}, (cmd, args) => {
    calls.push({ cmd, args });
    if (cmd === 'starter_path_get') return lessonAnswer(cmd, { path });
    if (cmd === 'starter_module_cards') return [{ uid: 'x', title: 'however', cardType: 'expression', definition: 'sin embargo', questionCount: 2 }];
    if (cmd === 'add_path_module') return { created: 10, linked: 0 };
    return NOT_HANDLED;
  });
  const onStart = vi.fn();
  renderWithQuery(<PathHome initialDomainId={initialDomainId} onStart={onStart} onWatch={vi.fn()} />);
  return { calls, onStart };
}

describe('Aprender', () => {
  it('empieza por el dominio de hoy y señala el siguiente tema con su motivo', async () => {
    setup();
    expect(await screen.findByRole('heading', { level: 1, name: 'Camino de inglés' })).toBeInTheDocument();
    expect(screen.getByText(/Has recordado sin mirar 13 de 30 tarjetas/)).toBeInTheDocument();
    expect(screen.getByText('Te quedan 6 tarjetas de este tema.')).toBeInTheDocument();
    const stops = within(screen.getByRole('region', { name: 'Temas' })).getAllByRole('button');
    expect(stops.map((s) => s.getAttribute('aria-label'))).toEqual([
      'Supervivencia, recordado, 10 de 10 recordadas',
      'Verbos base, en curso, 3 de 10 recordadas, siguiente recomendado',
      'Conectores, por empezar, 0 de 10 recordadas',
    ]);
    expect(stops[1]).toHaveAttribute('aria-current', 'step');
  });

  it('cualquier tema se puede abrir, ver y empezar', async () => {
    const { calls, onStart } = setup();
    await userEvent.click(await screen.findByRole('button', { name: /^Conectores/ }));
    expect(screen.getByRole('heading', { level: 1, name: 'Conectores' })).toBeInTheDocument();
    expect(await screen.findByText('however')).toBeInTheDocument();
    expect(screen.getByText(/Encaja con tu perfil: Speaking/)).toBeInTheDocument();
    expect(screen.getByText(/se añaden sus 10 tarjetas/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Empezar, 12 min' }));
    expect(calls.find((c) => c.cmd === 'start_lesson')?.args.input).toMatchObject({ domainId: 'english', moduleKey: 'en-03', minutes: 12 });
    expect(onStart).toHaveBeenCalled();
  });

  it('un tema se puede añadir sin empezarlo y se vuelve al camino', async () => {
    const { calls } = setup();
    await userEvent.click(await screen.findByRole('button', { name: /^Conectores/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Solo añadir las tarjetas' }));
    expect(calls.find((c) => c.cmd === 'add_path_module')?.args).toEqual({ domainId: 'english', moduleKey: 'en-03' });
    await userEvent.click(screen.getByRole('button', { name: 'Camino de inglés' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Camino de inglés' })).toBeInTheDocument();
  });

  it('divide el camino en bloques con su avance y abre solo el que toca', async () => {
    setup('history');
    const rome = await screen.findByRole('button', { name: /^Roma/ });
    expect(rome).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('La República')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Prehistoria/ })).toHaveTextContent('4 de 10 recordadas');
    await userEvent.click(rome);
    expect(screen.getByText('La República')).toBeInTheDocument();
    expect(screen.getByText('Neolítico')).toBeInTheDocument();
  });

  it('agrupa Historia por épocas y conserva la importación con detalle', async () => {
    setup('history');
    const era = await screen.findByRole('region', { name: 'Prehistoria' });
    expect(within(era).getByText('Neolítico')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Importar con detalle' }));
    expect(await screen.findByRole('heading', { name: 'Importar con detalle' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Volver al camino' }));
    expect(screen.getByRole('heading', { name: 'Camino de historia' })).toBeInTheDocument();
  });
});
