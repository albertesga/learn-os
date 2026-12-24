import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LearningProfile } from '@/lib/ipc/profile';
import { defaultData, installFakeBackend } from '@/test/fakeBackend';
import { renderWithQuery } from '@/test/renderWithQuery';
import { Welcome } from './Welcome';

afterEach(() => clearMocks());

function setup(initial: Partial<LearningProfile> = {}) {
  const backend = installFakeBackend(initial);
  const onDone = vi.fn();
  renderWithQuery(<Welcome profile={structuredClone(backend.profile)} onDone={onDone} />);
  return { backend, onDone };
}
const follow = () => userEvent.click(screen.getByRole('button', { name: 'Seguir' }));

describe('primer arranque', () => {
  it('tres preguntas y el perfil queda completo, sin pedir el nombre', async () => {
    const { backend, onDone } = setup();
    expect(screen.getByRole('heading', { name: '¿Qué quieres aprender?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Seguir' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: /^Historia/ }));
    await userEvent.click(screen.getByRole('button', { name: /^Inglés/ }));
    expect(screen.getByRole('button', { name: /^Historia/ })).toHaveTextContent('Tu opción 1');
    await follow();
    await userEvent.click(await screen.findByRole('button', { name: 'B1' }));
    expect(screen.getByText(/no es un diagnóstico/)).toBeInTheDocument();
    await follow();
    await userEvent.click(await screen.findByRole('button', { name: '20 min' }));
    await userEvent.click(screen.getByRole('button', { name: 'Ver mi primera sesión' }));
    await waitFor(() => expect(onDone).toHaveBeenCalled());

    const saved = backend.saves.at(-1)!;
    expect(saved).toMatchObject({ complete: true, data: { budget: { dailyMinutes: 20, weeklyMinutes: 100 }, profile: { nickname: '' } } });
    expect(saved.data.domainConfigs.filter((d) => d.isSelected).map((d) => [d.domainId, d.priorityRank])).toEqual(expect.arrayContaining([['history', 1], ['english', 2]]));
    expect(saved.data.goals).toEqual([expect.objectContaining({ domainId: 'english', currentLevel: 'B1' })]);
    expect(saved.data.availability.filter((a) => a.isStudyDay).every((a) => a.availableMinutes >= 20)).toBe(true);
  });

  it('sin inglés se salta la pregunta del nivel', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: /^Humor/ }));
    await follow();
    expect(await screen.findByRole('heading', { name: '¿Cuánto tiempo al día?' })).toBeInTheDocument();
    expect(screen.getByText('Pregunta 2 de 2')).toBeInTheDocument();
  });

  it('se retoma por la primera pregunta sin contestar', () => {
    const data = defaultData();
    data.domainConfigs[0] = { ...data.domainConfigs[0]!, isSelected: true, priorityRank: 1 };
    setup({ data, onboardingStep: 2 });
    expect(screen.getByRole('heading', { name: '¿Qué nivel de inglés tienes?' })).toBeInTheDocument();
  });

  it('si no se puede guardar, lo dice y no avanza', async () => {
    const { onDone } = setup();
    mockIPC(() => {
      throw { kind: 'db', message: 'No se pudo escribir en la base de datos' };
    });
    await userEvent.click(screen.getByRole('button', { name: /^Humor/ }));
    await follow();
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo escribir en la base de datos');
    expect(screen.getByRole('heading', { name: '¿Qué quieres aprender?' })).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
  });
});
