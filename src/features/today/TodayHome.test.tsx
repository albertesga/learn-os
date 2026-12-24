import { clearMocks } from '@tauri-apps/api/mocks';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Today } from '@/lib/ipc/lesson';
import { installFakeBackend, NOT_HANDLED } from '@/test/fakeBackend';
import { fakeGoal } from '@/test/fakeGoals';
import { fakeDomainToday, fakeRun, fakeToday, lessonAnswer } from '@/test/fakeLesson';
import { fakePlan, fakeRecs } from '@/test/fakePlanning';
import { renderWithQuery } from '@/test/renderWithQuery';
import { TodayHome } from './TodayHome';

afterEach(() => clearMocks());

const NOTHING = [5, 12, 20].map((minutes) => ({ minutes, newCards: 0, reviews: 0 }));

function setup(today: Today = fakeToday(), handlers: Record<string, () => unknown> = {}) {
  const calls: { cmd: string; args: Record<string, unknown> }[] = [];
  installFakeBackend({}, (cmd, args) => {
    calls.push({ cmd, args });
    if (handlers[cmd]) return handlers[cmd]();
    if (cmd === 'get_daily_plan') return fakePlan();
    if (cmd === 'get_recommendations') return fakeRecs([]);
    return cmd === 'get_today' ? lessonAnswer(cmd, { today }) : NOT_HANDLED;
  });
  const on = { start: vi.fn(), goals: vi.fn(), path: vi.fn(), focus: vi.fn(), profile: vi.fn(), rec: vi.fn() };
  renderWithQuery(<TodayHome onStart={on.start} onOpenGoals={on.goals} onOpenPath={on.path} onOpenFocus={on.focus} onOpenProfile={on.profile} onOpenRecommendation={on.rec} />);
  return { calls, on };
}

describe('Hoy', () => {
  it('propone una sola sesión con su motivo y su contenido, y se empieza con un botón', async () => {
    const { calls, on } = setup();
    expect(await screen.findByRole('heading', { level: 1, name: 'Hoy toca inglés' })).toBeInTheDocument();
    expect(screen.getByText('Es tu primera prioridad.')).toBeInTheDocument();
    expect(screen.getByText('4 tarjetas nuevas y 8 repasos.')).toBeInTheDocument();
    expect(within(screen.getByRole('list', { name: 'Pasos de la sesión' })).getAllByRole('listitem').map((l) => l.textContent)).toEqual([
      expect.stringContaining('Conoce'),
      expect.stringContaining('Reconoce'),
      expect.stringContaining('Recuerda'),
      expect.stringContaining('Usa'),
    ]);
    await userEvent.click(screen.getByRole('button', { name: 'Empezar sesión' }));
    expect(calls.find((c) => c.cmd === 'start_lesson')?.args.input).toMatchObject({ domainId: 'english', minutes: 12, audio: false });
    expect(on.start.mock.calls[0]![0]).toEqual(fakeRun());
  });

  it('otra duración u otro dominio cambian lo que se va a estudiar antes de empezar', async () => {
    const { calls } = setup();
    await userEvent.click(await screen.findByRole('button', { name: '5 min' }));
    expect(screen.getByText('2 tarjetas nuevas y 3 repasos.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar a Historia' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Hoy, historia' })).toBeInTheDocument();
    expect(screen.queryByText('Es tu primera prioridad.')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Empezar sesión' }));
    expect(calls.find((c) => c.cmd === 'start_lesson')?.args.input).toMatchObject({ domainId: 'history', minutes: 5 });
  });

  it('en un día de descanso no insiste: ofrece una sesión corta', async () => {
    setup(fakeToday({ status: 'rest', reason: 'Hoy es domingo.' }));
    expect(await screen.findByRole('heading', { name: 'Hoy descansas' })).toBeInTheDocument();
    expect(screen.getByText('Hoy es domingo.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Hacer una sesión corta' })).toBeEnabled();
    expect(screen.getByRole('button', { name: '5 min' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText(/racha|retraso/i)).not.toBeInTheDocument();
  });

  it('con lo de hoy hecho avisa de que seguir es práctica', async () => {
    setup(fakeToday({ domains: [fakeDomainToday({ sizes: NOTHING })] }));
    expect(await screen.findByText(/Lo de hoy ya está hecho/)).toBeInTheDocument();
    expect(screen.queryByText('Es tu primera prioridad.')).not.toBeInTheDocument();
  });

  it('sin nada que practicar no deja empezar y dice por qué', async () => {
    const limit = fakeToday({ domains: [fakeDomainToday({ sizes: NOTHING, cards: 0, known: 0 })] });
    setup(limit);
    expect(await screen.findByText(/máximo de preguntas nuevas de hoy: este tema te espera mañana/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Empezar sesión' })).toBeDisabled();
  });

  it('avisa de las tarjetas que se añadirán y de un dominio propio vacío', async () => {
    setup(fakeToday({ suggestedDomainId: 'cocina', reason: '', domains: [fakeDomainToday({ addsCards: 10 }), fakeDomainToday({ domainId: 'cocina', name: 'Cocina', cards: 0, known: 0, sizes: NOTHING, moduleKey: null, moduleTitle: null })] }));
    expect(await screen.findByText(/aún no tiene tarjetas/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Empezar sesión' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar a Inglés' }));
    expect(screen.getByText(/se añaden sus 10 tarjetas a tu biblioteca/)).toBeInTheDocument();
  });

  it('si hay una sesión a medida abierta, lleva hasta ella', async () => {
    const { on } = setup(fakeToday(), { start_lesson: () => { throw { kind: 'conflict', message: 'Ya tienes una sesión de estudio abierta' }; } });
    await userEvent.click(await screen.findByRole('button', { name: 'Empezar sesión' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Ya tienes una sesión de estudio abierta');
    await userEvent.click(screen.getByRole('button', { name: 'Ir a esa sesión' }));
    expect(on.focus).toHaveBeenCalled();
  });

  it('enseña hasta tres objetivos activos con su avance', async () => {
    const { on } = setup(fakeToday(), { list_goals: () => [1, 2, 3, 4].map((id) => fakeGoal({ id, title: `Objetivo ${id}` })).concat(fakeGoal({ id: 5, title: 'Cerrado', status: 'achieved' })) });
    const goals = await screen.findByRole('region', { name: 'Tus objetivos' });
    expect(within(goals).getAllByRole('listitem')).toHaveLength(3);
    expect(within(goals).getAllByText('Inglés, 37 de 100')).toHaveLength(3);
    await userEvent.click(within(goals).getByRole('button', { name: 'Ver todos' }));
    expect(on.goals).toHaveBeenCalled();
  });

  it('sin ningún dominio elegido lleva al perfil', async () => {
    const { on } = setup(fakeToday({ status: 'no_profile', suggestedDomainId: null, domains: [] }));
    await userEvent.click(await screen.findByRole('button', { name: 'Abrir mi perfil' }));
    expect(on.profile).toHaveBeenCalled();
  });
});
