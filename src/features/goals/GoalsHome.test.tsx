import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaultData } from '@/test/fakeBackend';
import { fakeCalendar } from '@/test/fakeCalendar';
import { fakeGoal } from '@/test/fakeGoals';
import { renderWithQuery } from '@/test/renderWithQuery';
import { GoalsHome } from './GoalsHome';

afterEach(() => clearMocks());

const catalog = [
  { id: 'english', name: 'Inglés', isBuiltin: true, options: [] },
  { id: 'humor', name: 'Humor', isBuiltin: true, options: [] },
];

const topicTemplate = (topicId: number, title: string, activeGoalId: number | null = null) => ({
  key: `topic:${topicId}`, domainId: 'humor', title, unit: 'tarjetas', targetValue: 7, measureKind: 'cards_status', cardTypeKey: null, minStatus: 'retrieved', skillKey: null, topicId, methodKey: null, activeGoalId,
});

function setup(goals = [fakeGoal()], alreadyActive: number | null = null, onOpenDomain?: (id: string) => void) {
  let activeGoalId = alreadyActive;
  let topicGoalId: number | null = null;
  const calls: { cmd: string; args: Record<string, unknown> }[] = [];
  mockIPC((cmd, args) => {
    calls.push({ cmd, args: (args ?? {}) as Record<string, unknown> });
    switch (cmd) {
      case 'get_learning_profile':
        return { data: defaultData(), catalog, onboardingStep: 6, onboardingCompletedAt: '2026-12-01T00:00:00Z' };
      case 'get_calendar':
        return fakeCalendar([]);
      case 'list_goals':
        return goals;
      case 'list_goal_templates':
        return [{ key: 'hu_30_observations', domainId: 'humor', title: 'Crear 30 observaciones originales', unit: 'observaciones', targetValue: 30, measureKind: 'cards_created', cardTypeKey: 'observation', minStatus: null, skillKey: null, topicId: null, methodKey: null, activeGoalId }, topicTemplate(4, 'Recordar toda la época «Roma»'), topicTemplate(5, 'Recordar todo el tema «La premisa»', topicGoalId), topicTemplate(6, 'Recordar todo el tema «Juegos»', 3)];
      case 'list_library_areas':
        return [{ domainId: 'english', name: 'Inglés', total: 330, remembered: 12, inProgress: 30 }];
      case 'list_card_types':
        return [{ id: 1, domainId: 'humor', key: 'observation', label: 'Observación', fields: [], isBuiltin: true, archived: false }];
      case 'list_practice_skills':
        return [];
      case 'save_goal':
        if ((args as { input: { measure: { topicId: number | null } } }).input.measure.topicId) topicGoalId = 9;
        else activeGoalId = 9;
        return fakeGoal({ id: 9 });
      case 'set_goal_status':
        activeGoalId = null;
        topicGoalId = null;
        return fakeGoal();
      case 'set_milestone_done':
        return goals[0];
      default:
        return null;
    }
  });
  renderWithQuery(<GoalsHome onOpenDomain={onOpenDomain} />);
  return calls;
}

const details = async () => userEvent.click(await screen.findByRole('button', { name: 'Detalles y cambios' }));

describe('objetivos', () => {
  it('muestra el progreso de cada objetivo y cómo se calcula, sin puntuación global', async () => {
    setup();
    expect(await screen.findByText('Inglés, 37 de 100')).toBeInTheDocument();
    await details();
    expect(screen.getByText(/Cómo se calcula: Tarjetas con estado/)).toBeInTheDocument();
    expect(screen.queryByText(/puntuación total|nivel global/i)).not.toBeInTheDocument();
  });

  it('una fecha pasada se muestra en tono neutral con opciones, sin contador de retraso', async () => {
    setup([fakeGoal({ deadlineOn: '2026-12-01', deadline: { state: 'passed' } })]);
    expect(await screen.findByText(/ya pasó\. Puedes ampliarla/)).toBeInTheDocument();
    expect(screen.queryByText(/retraso/i)).not.toBeInTheDocument();
  });

  it('muestra el ritmo necesario como información', async () => {
    setup([fakeGoal({ deadlineOn: '2027-01-07', deadline: { state: 'pace', perWeek: 17.5, daysLeft: 28 } })]);
    expect(await screen.findByText(/unas 17,5 expresiones por semana/)).toBeInTheDocument();
  });

  it('una plantilla se añade con una pulsación y se puede deshacer', async () => {
    const calls = setup([]);
    await userEvent.click(await screen.findByRole('button', { name: 'Añadir «Crear 30 observaciones originales»' }));
    expect(calls.find((c) => c.cmd === 'save_goal')?.args).toMatchObject({
      id: null,
      input: { domainId: 'humor', title: 'Crear 30 observaciones originales', targetValue: 30, measureKind: 'cards_created', measure: { cardTypeKey: 'observation' } },
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Deshacer' }));
    expect(calls.find((c) => c.cmd === 'set_goal_status')?.args).toMatchObject({ id: 9, status: 'abandoned' });
    expect(await screen.findByRole('button', { name: 'Añadir «Crear 30 observaciones originales»' })).toBeInTheDocument();
  });

  it('cada plantilla enseña la cantidad que va a crear', async () => {
    setup();
    expect(await screen.findByText('Objetivo: 30 observaciones')).toBeInTheDocument();
  });

  it('una plantilla ya activa se marca como añadida y no se duplica', async () => {
    setup([fakeGoal()], 1);
    expect(await screen.findByText('Añadido')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Añadir «/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Deshacer' })).not.toBeInTheDocument();
  });

  it('personalizar rellena el formulario y no guarda hasta confirmar', async () => {
    const calls = setup([]);
    await userEvent.click(await screen.findByRole('button', { name: 'Personalizar «Crear 30 observaciones originales»' }));
    expect(screen.getByLabelText('Título')).toHaveValue('Crear 30 observaciones originales');
    const target = screen.getByLabelText('Objetivo (número)');
    expect(target).toHaveValue(30);
    await userEvent.clear(target);
    await userEvent.type(target, '12');
    expect(calls.some((c) => c.cmd === 'save_goal')).toBe(false);
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(calls.find((c) => c.cmd === 'save_goal')?.args).toMatchObject({ input: { targetValue: 12, measureKind: 'cards_created' } });
  });

  it('los objetivos por tema esperan en un selector y se añaden y deshacen igual', async () => {
    const calls = setup([]);
    const select = await screen.findByLabelText('Recordar un tema entero');
    expect(screen.queryByText(/Recordar tod/, { selector: 'p' })).not.toBeInTheDocument();
    expect(within(select).getAllByRole('group').map((g) => g.getAttribute('label'))).toEqual(['Épocas completas', 'Temas']);
    expect(within(select).getByRole('option', { name: 'Juegos (añadido)' })).toBeInTheDocument();
    await userEvent.selectOptions(select, 'La premisa');
    await userEvent.click(screen.getByRole('button', { name: 'Añadir «Recordar todo el tema «La premisa»»' }));
    expect(calls.find((c) => c.cmd === 'save_goal')?.args).toMatchObject({ input: { measureKind: 'cards_status', measure: { topicId: 5 } } });
    await userEvent.click(await screen.findByRole('button', { name: 'Deshacer' }));
    expect(calls.find((c) => c.cmd === 'set_goal_status')?.args).toMatchObject({ id: 9, status: 'abandoned' });
  });

  it('el resumen da las cifras de cada área, sin total, y abre su detalle', async () => {
    const onOpenDomain = vi.fn();
    setup([], null, onOpenDomain);
    const area = await screen.findByRole('button', { name: 'Inglés, 330 tarjetas, 12 recordadas, 30 en marcha' });
    await userEvent.click(area);
    expect(onOpenDomain).toHaveBeenCalledWith('english');
  });

  it('un hito alcanzado por el progreso se indica y los estados cambian con un botón', async () => {
    const calls = setup();
    await details();
    expect(screen.getByText(/alcanzado por el progreso medido/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Marcar logrado' }));
    expect(calls.find((c) => c.cmd === 'set_goal_status')?.args).toMatchObject({ id: 1, status: 'achieved' });
  });
});
