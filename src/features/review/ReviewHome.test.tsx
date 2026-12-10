import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { fakePrompt } from '@/test/fakePrompts';
import { fakeMemory, fakeQueue, fakeQueueItem } from '@/test/fakeReview';
import { MemoryPanel } from './MemoryPanel';
import { ReviewHome } from './ReviewHome';

afterEach(() => clearMocks());

const wrap = (ui: React.ReactNode) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);

const intervals = [1, 2, 3, 4].map((r) => ({
  rating: r,
  label: '',
  dueAt: '2026-12-12T00:00:00.000Z',
  intervalDays: r,
  intervalLabel: r === 1 ? '10 min' : `${r} d`,
}));

function backend(queue = fakeQueue()) {
  const calls: { cmd: string; args: Record<string, unknown> }[] = [];
  mockIPC((cmd, args) => {
    calls.push({ cmd, args: (args ?? {}) as Record<string, unknown> });
    switch (cmd) {
      case 'get_profile':
      case 'get_learning_profile':
        return null;
      case 'get_review_queue':
        return queue;
      case 'preview_review_intervals':
        return intervals;
      case 'record_review':
        return { reviewId: 9, rating: 3, outcome: 'success', phase: 'review', nextDueAt: '2026-12-12T00:00:00.000Z', intervalDays: 3, intervalLabel: '3 d' };
      case 'get_card_memory':
        return fakeMemory();
      default:
        return null;
    }
  });
  return calls;
}

describe('repaso diario', () => {
  it('muestra lo de hoy, explica lo aplazado y no promete memorización', async () => {
    backend(fakeQueue({ explanation: 'Hoy caben 100 repasos; 20 pasan a otro día.', catchUpDays: 3 }));
    wrap(<ReviewHome />);
    expect(await screen.findByText(/20 pasan a otro día/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Empezar repaso \(1\)/ })).toBeEnabled();
    expect(screen.getByText(/unos 3 días/)).toBeInTheDocument();
  });

  it('primero intento, luego respuesta y valoración con intervalos; el detalle es opcional', async () => {
    const calls = backend();
    const user = userEvent.setup();
    wrap(<ReviewHome />);
    await user.click(await screen.findByRole('button', { name: /Empezar repaso/ }));
    expect(screen.queryByRole('button', { name: 'Bien' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Mostrar respuesta' }));
    expect(await screen.findByRole('button', { name: /Otra vez/ })).toHaveTextContent('10 min');
    await user.click(screen.getByRole('button', { name: /Bien/ }));
    const sent = calls.find((c) => c.cmd === 'record_review');
    expect(sent?.args).toMatchObject({ input: { promptId: 1, rating: 3, origin: 'review' } });
    expect(await screen.findByText('Sesión terminada')).toBeInTheDocument();
    expect(screen.getByText(/La corrección no borra el original/)).toBeInTheDocument();
  });

  it('Aplazados lista el motivo de cada pregunta', async () => {
    backend(
      fakeQueue({
        items: [],
        deferred: [{ promptId: 4, itemId: 1, itemTitle: 'break the ice', prompt: '¿Qué significa?', isNew: false, reason: 'limit_reviews', reasonLabel: 'Límite diario de repasos' }],
        deferredCounts: [{ reason: 'limit_reviews', label: 'Límite diario de repasos', count: 1 }],
      }),
    );
    const user = userEvent.setup();
    wrap(<ReviewHome />);
    await user.click(await screen.findByRole('tab', { name: 'Aplazados' }));
    expect((await screen.findAllByText(/Límite diario de repasos/)).length).toBeGreaterThan(0);
  });

  it('una pregunta cloze propone valoración al comprobar', async () => {
    backend(
      fakeQueue({
        items: [fakeQueueItem({ prompt: fakePrompt({ id: 7, questionType: 'cloze', answer: 'ends', context: { sentence: 'make ___ meet' } }) })],
      }),
    );
    const user = userEvent.setup();
    wrap(<ReviewHome />);
    await user.click(await screen.findByRole('button', { name: /Empezar repaso/ }));
    await user.type(screen.getByLabelText('Palabra que falta'), 'ends');
    await user.click(screen.getByRole('button', { name: 'Comprobar' }));
    expect(await screen.findByText(/Sugerencia: Bien/)).toBeInTheDocument();
  });
});

describe('memoria de la tarjeta', () => {
  it('muestra estado por pregunta, retención como estimación y fija fecha', async () => {
    const calls = backend();
    const user = userEvent.setup();
    wrap(<MemoryPanel itemId={1} />);
    expect(await screen.findByText('Recuerdo de significado')).toBeInTheDocument();
    expect(screen.getByText('91 %')).toBeInTheDocument();
    expect(screen.getByText(/Retención estimada/)).toHaveAttribute('title', expect.stringContaining('no una medida'));
    await user.type(screen.getByLabelText('Repasar en esta fecha'), '2027-01-15');
    await user.click(screen.getByRole('button', { name: 'Fijar' }));
    expect(calls.find((c) => c.cmd === 'set_card_review_date')?.args).toMatchObject({ itemId: 1, date: '2027-01-15' });
  });
});
