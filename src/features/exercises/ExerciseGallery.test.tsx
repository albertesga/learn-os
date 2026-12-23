import { clearMocks } from '@tauri-apps/api/mocks';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FormatStatus } from '@/lib/ipc/lesson';
import { defaultData, installFakeBackend, NOT_HANDLED } from '@/test/fakeBackend';
import { lessonAnswer } from '@/test/fakeLesson';
import { installVoice } from '@/test/fakeVoice';
import { renderWithQuery } from '@/test/renderWithQuery';
import { ExerciseGallery } from './ExerciseGallery';

afterEach(() => {
  clearMocks();
  vi.unstubAllGlobals();
});

const format = (key: FormatStatus['key'], domainId: string, o: Partial<FormatStatus> = {}): FormatStatus => ({ key, domainId, audio: false, available: true, missing: null, ...o });
const formats = [
  format('listen', 'english', { audio: true }),
  format('order_words', 'english'),
  format('century', 'history', { available: false, missing: 'Hacen falta 4 tarjetas con fecha.' }),
];

function setup() {
  const data = defaultData();
  data.domainConfigs[1] = { ...data.domainConfigs[1]!, isSelected: true, priorityRank: 1 };
  const calls: { cmd: string; args: Record<string, unknown> }[] = [];
  installFakeBackend({ data }, (cmd, args) => {
    calls.push({ cmd, args });
    return cmd === 'list_exercise_formats' ? lessonAnswer(cmd, { formats }) : NOT_HANDLED;
  });
  const on = { start: vi.fn(), path: vi.fn() };
  renderWithQuery(<ExerciseGallery onStart={on.start} onOpenPath={on.path} />);
  return { calls, on };
}

describe('galería de ejercicios', () => {
  it('agrupa por dominio, primero los elegidos, y empieza una ronda con una pulsación', async () => {
    installVoice();
    const { calls, on } = setup();
    expect((await screen.findAllByRole('heading', { level: 2 })).map((h) => h.textContent)).toEqual(['Historia', 'Inglés']);
    await userEvent.click(screen.getByRole('button', { name: /Escucha y elige/ }));
    expect(calls.find((c) => c.cmd === 'compose_round')?.args.input).toMatchObject({ format: 'listen', domainId: 'english' });
    expect(on.start).toHaveBeenCalledWith(expect.objectContaining({ domainId: 'english' }), 'Escucha y elige');
  });

  it('lo que no se puede hacer dice qué falta y ofrece añadir un tema', async () => {
    installVoice();
    const { on } = setup();
    const history = await screen.findByRole('region', { name: 'Historia' });
    expect(within(history).getByRole('button', { name: /Hacen falta 4 tarjetas con fecha/ })).toBeDisabled();
    await userEvent.click(within(history).getByRole('button', { name: 'Añadir un tema de Historia' }));
    expect(on.path).toHaveBeenCalledWith('history');
  });

  it('sin voz inglesa local desactiva solo los de oído y explica cómo añadirla', async () => {
    setup();
    expect(await screen.findByRole('button', { name: /Escucha y elige/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Ordena la frase/ })).toBeEnabled();
    expect(screen.getByText(/voces instaladas en el equipo/)).toBeInTheDocument();
  });
});
