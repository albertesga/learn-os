import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { fakeDue, fakePlan, fakeSettings, fakeSkillQueue } from '@/test/fakeSkills';
import { SkillsPanel } from './SkillsPanel';

afterEach(() => clearMocks());

const catalog = [
  { key: 'speaking', label: 'Speaking', description: '', domains: ['english', 'rhetoric'], methodKeys: ['en_speaking'] },
  { key: 'repeated_narratives', label: 'Narraciones repetidas', description: '', domains: ['english'], methodKeys: ['en_task_repetition'] },
];

function setup(queue = fakeSkillQueue(), plans = [fakePlan()]) {
  const calls: { cmd: string; args: Record<string, unknown> }[] = [];
  mockIPC((cmd, args) => {
    calls.push({ cmd, args: (args ?? {}) as Record<string, unknown> });
    switch (cmd) {
      case 'get_skill_queue':
        return queue;
      case 'list_skill_plans':
        return plans;
      case 'list_practice_skills':
        return catalog;
      case 'get_skill_settings':
        return fakeSettings();
      case 'get_skill_plan_history':
        return {
          practices: [{ id: 1, attemptId: 5, outcome: 'success', rubricRatio: 0.75, difficulty: 2, occurredAt: '2026-12-08T10:00:00.000Z', nextDueAt: '2026-12-11T00:00:00.000Z', ladderStep: null, reason: {} }],
          edits: [{ createdAt: '2026-12-01T10:00:00.000Z', reason: 'Plan creado', snapshot: {} }],
        };
      case 'update_skill_plan':
        return plans[0];
      default:
        return null;
    }
  });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <SkillsPanel domainId="english" />
    </QueryClientProvider>,
  );
  return calls;
}

describe('habilidades', () => {
  it('muestra el motivo de cada práctica sin porcentajes de recuerdo', async () => {
    setup();
    expect(await screen.findByText(/Última práctica: fallo hace 3 días/)).toBeInTheDocument();
    expect(screen.queryByText(/% de recuerdo/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Practicar' })).toBeInTheDocument();
  });

  it('explica lo aplazado por el límite diario', async () => {
    setup(
      fakeSkillQueue({
        deferred: [fakeDue({ planId: 2, title: 'Storytelling · english' })],
        explanation: 'Hoy caben 3 prácticas de habilidad (0 ya hechas); 1 pasan a otro día por el límite diario.',
      }),
    );
    expect((await screen.findAllByText(/por el límite diario/)).length).toBeGreaterThan(0);
    expect(screen.getByText(/Aplazadas por el límite diario \(1\)/)).toBeInTheDocument();
  });

  it('la sugerencia de dificultad espera confirmación', async () => {
    const calls = setup(
      fakeSkillQueue({ suggestions: [{ planId: 1, title: 'Speaking', direction: 'up', from: 2, to: 3, message: '¿subes la dificultad de 2 a 3?' }] }),
    );
    const user = userEvent.setup();
    expect(await screen.findByText(/subes la dificultad de 2 a 3/)).toBeInTheDocument();
    expect(calls.some((c) => c.cmd === 'update_skill_plan')).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Cambiar a 3' }));
    expect(calls.find((c) => c.cmd === 'update_skill_plan')?.args).toMatchObject({ id: 1, input: { difficulty: 3 } });
  });

  it('el historial del plan muestra resultado, rúbrica y próxima fecha', async () => {
    setup();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Historial' }));
    expect(await screen.findByText(/Acierto · rúbrica 75 %/)).toBeInTheDocument();
    expect(screen.getByText(/siguiente 2026-12-11/)).toBeInTheDocument();
  });

  it('una narración completada propone una nueva', async () => {
    setup(
      fakeSkillQueue({ today: [] }),
      [fakePlan({ id: 2, skillKey: 'repeated_narratives', skillLabel: 'Narraciones repetidas', targetRepetitions: 3, repetitionsDone: 3, status: 'completed', nextDueAt: null })],
    );
    expect(await screen.findByText(/¿Empiezas una narración nueva\?/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nueva narración' })).toBeInTheDocument();
  });
});
