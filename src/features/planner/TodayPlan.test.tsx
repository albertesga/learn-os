import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakePlan, fakeRec, fakeRecs } from '@/test/fakePlanning';
import { Recommendations } from './Recommendations';
import { TodayPlan } from './TodayPlan';

afterEach(() => clearMocks());

const kinds = [
  { key: 'focus', label: 'Sesión de estudio', launchScreen: 'focus', launchable: true },
  { key: 'practice', label: 'Práctica', launchScreen: 'practice', launchable: true },
];

function setup(handlers: Record<string, (args: Record<string, unknown>) => unknown> = {}, onOpen = vi.fn()) {
  const calls: { cmd: string; args: Record<string, unknown> }[] = [];
  mockIPC((cmd, args) => {
    const a = (args ?? {}) as Record<string, unknown>;
    calls.push({ cmd, args: a });
    if (handlers[cmd]) return handlers[cmd](a);
    switch (cmd) {
      case 'get_daily_plan':
        return fakePlan();
      case 'get_recommendations':
        return fakeRecs();
      case 'list_entry_kinds':
        return kinds;
      case 'accept_plan_blocks':
        return [1];
      default:
        return null;
    }
  });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <TodayPlan />
      <Recommendations onOpen={onOpen} />
    </QueryClientProvider>,
  );
  return { calls, onOpen };
}

describe('plan completo de Hoy', () => {
  it('muestra los bloques con sus motivos visibles y el tiempo propuesto', async () => {
    setup();
    expect(await screen.findByText('Repasar 14 tarjetas de Inglés')).toBeInTheDocument();
    expect(screen.getAllByText(/14 repasos pendientes en Inglés/)[0]).toBeVisible();
    expect(screen.getByText(/propuesto: 35 min/)).toBeInTheDocument();
    expect(screen.queryByText(/racha|puntuación|retraso/i)).not.toBeInTheDocument();
  });

  it('aceptar un bloque lo envía con la duración ajustada, sin iniciar nada', async () => {
    const { calls } = setup();
    const user = userEvent.setup();
    const li = (await screen.findByText('Practicar Speaking (Inglés)')).closest('li')!;
    const minutes = within(li).getByLabelText(/Minutos de Practicar Speaking/);
    await user.clear(minutes);
    await user.type(minutes, '10');
    await user.click(within(li).getByRole('button', { name: 'Aceptar' }));
    const sent = calls.find((c) => c.cmd === 'accept_plan_blocks')?.args as { date: string; blocks: { kindKey: string; minutes: number; linkedKind: string; linkedId: number }[] };
    expect(sent.date).toBe('2026-12-10');
    expect(sent.blocks).toHaveLength(1);
    expect(sent.blocks[0]).toMatchObject({ kindKey: 'practice', minutes: 10, linkedKind: 'skill_plan', linkedId: 3 });
    expect(await screen.findByRole('status')).toHaveTextContent(/No se ha iniciado nada/);
  });

  it('ignorar oculta el bloque y aceptar todo envía los restantes', async () => {
    const { calls } = setup();
    const user = userEvent.setup();
    const li = (await screen.findByText('Practicar Speaking (Inglés)')).closest('li')!;
    await user.click(within(li).getByRole('button', { name: 'Ignorar' }));
    expect(screen.queryByText('Practicar Speaking (Inglés)')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Aceptar todo' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Aceptar' }));
    expect((calls.find((c) => c.cmd === 'accept_plan_blocks')?.args as { blocks: unknown[] }).blocks).toHaveLength(1);
  });

  it('muestra el error del backend al aceptar', async () => {
    setup({ accept_plan_blocks: () => { throw { kind: 'validation', message: 'Duración máxima 45 min', issues: [{ path: 'blocks[0].plannedMinutes', message: 'Duración máxima 45 min' }] }; } });
    const user = userEvent.setup();
    const li = (await screen.findByText('Practicar Speaking (Inglés)')).closest('li')!;
    await user.click(within(li).getByRole('button', { name: 'Aceptar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Duración máxima 45 min');
  });

  it('en día de descanso ofrece un plan ligero', async () => {
    const { calls } = setup({
      get_daily_plan: () => fakePlan({ status: 'rest', blocks: [], budgetMinutes: 0, plannedMinutes: 0, notes: ['Hoy es día de descanso (domingo). Puedes planificar algo ligero si te apetece.'] }),
      get_light_plan: () => fakePlan({ light: true, budgetMinutes: 30, plannedMinutes: 25 }),
    });
    const user = userEvent.setup();
    expect(await screen.findByText(/Hoy es día de descanso/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Planificar algo ligero' }));
    expect(await screen.findByText(/Plan de hoy \(ligero\)/)).toBeInTheDocument();
    expect(calls.some((c) => c.cmd === 'get_light_plan')).toBe(true);
  });
});

describe('sugerencias', () => {
  it('muestra regla, condición y datos, y la acción abre la pantalla', async () => {
    const { onOpen } = setup();
    const user = userEvent.setup();
    expect(await screen.findByText('Tienes 30 repasos vencidos')).toBeInTheDocument();
    expect(screen.getByText(/el más antiguo lleva 9 días/)).toBeVisible();
    expect(screen.getByText(/Regla: Repasos vencidos/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Abrir repaso' }));
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ ruleKey: 'overdue_review' }));
  });

  it('descartar y posponer envían la huella; sin sugerencias lo dice', async () => {
    const { calls } = setup();
    const user = userEvent.setup();
    await screen.findByText('Tienes 30 repasos vencidos');
    await user.click(screen.getByRole('button', { name: 'Descartar' }));
    expect(calls.find((c) => c.cmd === 'dismiss_recommendation')?.args).toMatchObject({ input: { ruleKey: 'overdue_review', fingerprint: 'abc' } });
    await user.click(screen.getByRole('button', { name: 'Posponer 7 días' }));
    const snooze = calls.find((c) => c.cmd === 'snooze_recommendation')?.args as { input: { untilOn: string } };
    expect(snooze.input.untilOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('con más de 7 ofrece Ver más', async () => {
    const { calls } = setup({ get_recommendations: (a) => (a.showAll ? fakeRecs([fakeRec(), fakeRec({ ruleKey: 'goal_pace', subjectId: '1', title: 'Objetivo «X»: ritmo semanal' })]) : fakeRecs([fakeRec()], 1)) });
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /Ver más \(1\)/ }));
    expect(await screen.findByText(/Objetivo «X»/)).toBeInTheDocument();
    expect(calls.filter((c) => c.cmd === 'get_recommendations').some((c) => c.args.showAll === true)).toBe(true);
  });

  it('sin sugerencias lo indica', async () => {
    setup({ get_recommendations: () => fakeRecs([]) });
    expect(await screen.findByText('No hay sugerencias hoy.')).toBeInTheDocument();
  });
});
