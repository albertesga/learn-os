import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { fakeGoal } from '@/test/fakeGoals';
import { GoalsHome } from './GoalsHome';

afterEach(() => clearMocks());

const catalog = [
  { id: 'english', name: 'Inglés', isBuiltin: true, options: [] },
  { id: 'humor', name: 'Humor', isBuiltin: true, options: [] },
];

function setup(goals = [fakeGoal()]) {
  const calls: { cmd: string; args: Record<string, unknown> }[] = [];
  mockIPC((cmd, args) => {
    calls.push({ cmd, args: (args ?? {}) as Record<string, unknown> });
    switch (cmd) {
      case 'get_learning_profile':
        return { catalog, onboardingCompletedAt: '2026-12-01T00:00:00Z', domains: [], goals: [], preferences: {}, availability: [], sessions: [], budget: null, nickname: '', uiLanguage: 'es', onboardingStep: 6 };
      case 'list_goals':
        return goals;
      case 'list_goal_templates':
        return [{ key: 'hu_30_observations', domainId: 'humor', title: 'Crear 30 observaciones originales', unit: 'observaciones', targetValue: 30, measureKind: 'cards_created', cardTypeKey: 'observation', minStatus: null, skillKey: null }];
      case 'list_card_types':
        return [{ id: 1, domainId: 'humor', key: 'observation', label: 'Observación', fields: [], isBuiltin: true, archived: false }];
      case 'list_practice_skills':
        return [];
      case 'set_milestone_done':
      case 'set_goal_status':
      case 'save_goal':
        return goals[0];
      default:
        return null;
    }
  });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <GoalsHome />
    </QueryClientProvider>,
  );
  return calls;
}

describe('metas', () => {
  it('muestra el progreso de cada meta y cómo se calcula, sin puntuación global', async () => {
    setup();
    expect(await screen.findByText('37 de 100 expresiones')).toBeInTheDocument();
    expect(screen.getByText(/Cómo se calcula: Tarjetas con estado/)).toBeInTheDocument();
    expect(screen.queryByText(/puntuación total|nivel global/i)).not.toBeInTheDocument();
    expect(screen.getByText(/No hay una puntuación global/)).toBeInTheDocument();
  });

  it('una fecha pasada se muestra en tono neutral con opciones, sin contador de retraso', async () => {
    setup([fakeGoal({ deadlineOn: '2026-12-01', deadline: { state: 'passed' } })]);
    expect(await screen.findByText(/ya pasó\. Puedes ampliarla/)).toBeInTheDocument();
    expect(screen.queryByText(/retraso/i)).not.toBeInTheDocument();
  });

  it('muestra el ritmo necesario como información', async () => {
    setup([fakeGoal({ deadlineOn: '2027-01-07', deadline: { state: 'pace', perWeek: 17.5, daysLeft: 28 } })]);
    expect(await screen.findByText(/unas 17.5 expresiones por semana/)).toBeInTheDocument();
  });

  it('una plantilla rellena el formulario pero no guarda hasta confirmar', async () => {
    const calls = setup([]);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Nueva meta' }));
    const select = await screen.findByLabelText('Empezar desde una plantilla');
    await user.selectOptions(select, 'hu_30_observations');
    expect(screen.getByLabelText('Título')).toHaveValue('Crear 30 observaciones originales');
    expect(screen.getByLabelText('Objetivo (número)')).toHaveValue(30);
    expect(calls.some((c) => c.cmd === 'save_goal')).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(calls.find((c) => c.cmd === 'save_goal')?.args).toMatchObject({ input: { title: 'Crear 30 observaciones originales', targetValue: 30, measureKind: 'cards_created' } });
  });

  it('un hito alcanzado por el progreso se indica y los estados cambian con un botón', async () => {
    const calls = setup();
    const user = userEvent.setup();
    expect(await screen.findByText(/alcanzado por el progreso medido/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Marcar lograda' }));
    expect(calls.find((c) => c.cmd === 'set_goal_status')?.args).toMatchObject({ id: 1, status: 'achieved' });
  });
});
