import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeCalendar, fakeItem } from '@/test/fakeCalendar';
import { PlannerHome } from './PlannerHome';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 10, 12));
});
afterEach(() => {
  vi.useRealTimers();
  clearMocks();
});

const catalog = [{ id: 'english', name: 'Inglés', isBuiltin: true, options: [] }];
const kinds = [
  { key: 'focus', label: 'Sesión Focus', launchScreen: 'focus', launchable: true },
  { key: 'walk_talk', label: 'Walk & Talk', launchScreen: 'walk_talk', launchable: false },
];

function setup(items = [fakeItem()], onLaunch = vi.fn()) {
  const calls: { cmd: string; args: Record<string, unknown> }[] = [];
  mockIPC((cmd, args) => {
    calls.push({ cmd, args: (args ?? {}) as Record<string, unknown> });
    switch (cmd) {
      case 'get_learning_profile':
        return { data: { profile: { nickname: '', uiLanguage: 'es', preferredTimeSlots: [] }, domainConfigs: [], goals: [], availability: [], sessions: [], budget: { dailyMinutes: 60, sessionsPerWeek: 5, weeklyMinutes: 300, reviewSharePct: 40, maxNewConcepts: 5 } }, catalog, onboardingStep: 6, onboardingCompletedAt: '2026-12-01T00:00:00Z' };
      case 'get_calendar':
        return fakeCalendar(items);
      case 'list_entry_kinds':
        return kinds;
      case 'get_session_max_minutes':
        return 45;
      case 'create_calendar_entry':
        return 9;
      case 'move_calendar_entry':
        return '2026-12-11';
      default:
        return null;
    }
  });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <PlannerHome initialTab="calendar" onLaunch={onLaunch} />
    </QueryClientProvider>,
  );
  return { calls, onLaunch };
}

describe('calendario', () => {
  it('la semana pide el rango lunes–domingo y muestra la actividad con su tipo', async () => {
    const { calls } = setup();
    expect(await screen.findByText('Repaso de expresiones')).toBeInTheDocument();
    expect(calls.find((c) => c.cmd === 'get_calendar')?.args).toMatchObject({ from: '2026-12-07', to: '2026-12-13' });
    expect(screen.getByText(/Sesión Focus · 30 min/)).toBeInTheDocument();
  });

  it('cambia a la vista de mes y pide semanas completas', async () => {
    const { calls } = setup();
    await screen.findByText('Repaso de expresiones');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Mes' }));
    await vi.waitFor(() => expect(calls.some((c) => c.cmd === 'get_calendar' && c.args.from === '2026-11-30' && c.args.to === '2027-01-03')).toBe(true));
  });

  it('la vista de día muestra todos los tipos con su estado y las derivadas se abren, no se editan', async () => {
    const items = [
      fakeItem(),
      fakeItem({ id: 'f1', source: 'done', status: 'done', entryId: null, title: 'Sesión Focus', launchScreen: 'focus' }),
      fakeItem({ id: 'r1', source: 'derived', kind: 'review', kindLabel: 'Repasos', title: '14 repasos programados', count: 14, status: 'due', entryId: null, minutes: null, launchScreen: 'review' }),
      fakeItem({ id: 'g1', source: 'derived', kind: 'goal_deadline', kindLabel: 'Fecha de meta', title: 'Explicar 20 acontecimientos', status: 'due', entryId: null, minutes: null, launchScreen: 'goals' }),
    ];
    const { onLaunch } = setup(items);
    const user = userEvent.setup();
    await screen.findByText('Repaso de expresiones');
    await user.click(screen.getByRole('button', { name: /Abrir jueves/ }));
    const day = await screen.findByRole('region', { name: 'Día 2026-12-10' });
    expect(within(day).getAllByRole('listitem').length).toBeGreaterThanOrEqual(4);
    expect(within(day).getByText(/14 repasos programados/)).toBeInTheDocument();
    const review = within(day).getByText('14 repasos programados').closest('li')!;
    expect(within(review).queryByRole('button', { name: 'Descartar' })).not.toBeInTheDocument();
    await user.click(within(review).getByRole('button', { name: 'Abrir' }));
    expect(onLaunch).toHaveBeenCalledWith(expect.objectContaining({ kind: 'review' }));
  });

  it('una entrada pasada sin hacer se muestra neutral y se reprograma sin contadores de retraso', async () => {
    const past = fakeItem({ id: 'e2', entryId: 2, date: '2026-12-09', notDone: true, title: 'Vídeo de Roma' });
    const { calls } = setup([past]);
    const user = userEvent.setup();
    await screen.findByText('Vídeo de Roma');
    await user.click(screen.getByRole('button', { name: /Abrir miércoles/ }));
    const row = (await screen.findByText('Vídeo de Roma', { selector: 'p' })).closest('li')!;
    expect(within(row).getByText(/no realizada/)).toBeInTheDocument();
    expect(screen.queryByText(/retraso|atrasad|racha/i)).not.toBeInTheDocument();
    await user.click(within(row).getByRole('button', { name: 'Reprogramar' }));
    expect(calls.find((c) => c.cmd === 'move_calendar_entry')?.args).toMatchObject({ id: 2, toOn: null });
  });

  it('Walk & Talk se puede planificar pero no ofrece Iniciar', async () => {
    const wt = fakeItem({ id: 'e3', entryId: 3, kind: 'walk_talk', kindLabel: 'Walk & Talk', launchable: false, launchScreen: 'walk_talk', title: 'Paseo hablado' });
    setup([wt]);
    const user = userEvent.setup();
    await screen.findByText('Paseo hablado');
    await user.click(screen.getByRole('button', { name: /Abrir jueves/ }));
    const row = (await screen.findByText('Paseo hablado', { selector: 'p' })).closest('li')!;
    expect(within(row).queryByRole('button', { name: 'Iniciar' })).not.toBeInTheDocument();
    expect(within(row).getByText(/Aún no se puede iniciar/)).toBeInTheDocument();
  });

  it('planificar envía la entrada y muestra el error de duración máxima del backend', async () => {
    const calls: { cmd: string; args: Record<string, unknown> }[] = [];
    mockIPC((cmd, args) => {
      calls.push({ cmd, args: (args ?? {}) as Record<string, unknown> });
      if (cmd === 'get_learning_profile') return { data: { profile: {}, domainConfigs: [], goals: [], availability: [], sessions: [], budget: { dailyMinutes: 60, sessionsPerWeek: 5, weeklyMinutes: 300, reviewSharePct: 40, maxNewConcepts: 5 } }, catalog, onboardingStep: 6, onboardingCompletedAt: null };
      if (cmd === 'get_calendar') return fakeCalendar([]);
      if (cmd === 'list_entry_kinds') return kinds;
      if (cmd === 'create_calendar_entry') throw { kind: 'validation', message: 'La duración máxima de una sesión es 45 min. Puedes dividirlo en 2 sesiones de 30+30 min.', issues: [{ path: 'plannedMinutes', message: 'La duración máxima de una sesión es 45 min. Puedes dividirlo en 2 sesiones de 30+30 min.' }] };
      return null;
    });
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <PlannerHome initialTab="calendar" />
      </QueryClientProvider>,
    );
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Planificar' }));
    const minutes = await screen.findByLabelText('Duración (min)');
    await user.clear(minutes);
    await user.type(minutes, '60');
    await user.click(within(minutes.closest('form')!).getByRole('button', { name: 'Planificar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/30\+30/);
    expect(calls.find((c) => c.cmd === 'create_calendar_entry')?.args).toMatchObject({ input: { kindKey: 'focus', plannedMinutes: 60 } });
  });

  it('un día de descanso se indica en la vista de día', async () => {
    mockIPC((cmd) => {
      if (cmd === 'get_learning_profile') return { data: { profile: {}, domainConfigs: [], goals: [], availability: [], sessions: [], budget: { dailyMinutes: 60, sessionsPerWeek: 5, weeklyMinutes: 300, reviewSharePct: 40, maxNewConcepts: 5 } }, catalog, onboardingStep: 6, onboardingCompletedAt: null };
      if (cmd === 'get_calendar') {
        const c = fakeCalendar([]);
        c.days[3] = { ...c.days[3]!, isStudyDay: false, isRestDay: true, restReason: 'Cumpleaños' };
        return c;
      }
      return [];
    });
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <PlannerHome initialTab="calendar" />
      </QueryClientProvider>,
    );
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Día' }));
    expect(await screen.findByText(/Día de descanso: Cumpleaños/)).toBeInTheDocument();
  });
});
