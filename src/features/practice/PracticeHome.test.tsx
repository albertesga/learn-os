import { clearMocks } from '@tauri-apps/api/mocks';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '@/app/App';
import { installFakeBackend, NOT_HANDLED } from '@/test/fakeBackend';
import { attemptRecord, dimension, recallExercise, recallFeedback } from '@/test/fakePractice';
import { englishRegistry } from '@/test/fakeRegistry';
import { openScreen } from '@/test/openScreen';

afterEach(() => clearMocks());

function install() {
  const calls: { cmd: string; args: Record<string, unknown> }[] = [];
  installFakeBackend({ onboardingCompletedAt: '2026-12-10T10:00:00Z' }, (cmd, args) => {
    calls.push({ cmd, args });
    switch (cmd) {
      case 'get_methodology_registry':
        return englishRegistry();
      case 'generate_exercise':
        return recallExercise();
      case 'reveal_exercise_feedback':
        return recallFeedback();
      case 'submit_practice_attempt':
        return { attempt: attemptRecord(), feedback: recallFeedback(), previous: null, daysSincePrevious: null, createdItemId: null };
      case 'list_practice_attempts':
        return [];
      case 'get_capability_summary':
        return [
          dimension({ key: 'en_receptive', label: 'Conocimiento receptivo', attempts: 3, success: 2, fail: 1, immediate: { total: 2, success: 1 }, delayed: { total: 1, success: 1 }, lastAt: '2026-12-10T10:00:00Z' }),
          dimension({ key: 'en_productive', label: 'Conocimiento productivo' }),
        ];
      default:
        return NOT_HANDLED;
    }
  });
  return calls;
}

async function openPractice() {
  render(<App />);
  await openScreen('Practicar');
  await userEvent.click(await screen.findByRole('button', { name: 'Practicar por metodología' }));
  await screen.findByRole('heading', { name: 'Practicar por metodología' });
}

describe('práctica', () => {
  it('oculta la respuesta hasta comprobar y guarda la autoevaluación', async () => {
    const calls = install();
    await openPractice();
    await userEvent.click(await screen.findByRole('button', { name: /Practicar Recuperación de significado/ }));
    expect(await screen.findByTestId('prompt')).toHaveTextContent('serendipity');
    expect(screen.queryByText('casualidad afortunada')).toBeNull();
    expect(calls.some((c) => c.cmd === 'reveal_exercise_feedback')).toBe(false);

    await userEvent.type(screen.getByLabelText('Tu respuesta'), 'casualidad');
    await userEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    expect(await screen.findByText('casualidad afortunada')).toBeInTheDocument();
    expect(calls.some((c) => c.cmd === 'submit_practice_attempt')).toBe(false);

    const save = screen.getByRole('button', { name: 'Guardar intento' });
    expect(save).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Acierto' }));
    await userEvent.click(save);
    const result = await screen.findByRole('status', { name: 'Resultado' });
    expect(within(result).getByText('Resultado: Acierto')).toBeInTheDocument();
    expect(within(result).getByText(/Recuerdo inmediato/)).toBeInTheDocument();
    const submit = calls.find((c) => c.cmd === 'submit_practice_attempt');
    expect(submit?.args).toMatchObject({ input: { seed: 42, itemIds: [7], answer: { text: 'casualidad', selfOutcome: 'success' } } });
  });

  it('muestra cada capacidad por separado sin puntuación global', async () => {
    install();
    await openPractice();
    await userEvent.click(await screen.findByRole('tab', { name: 'Capacidades' }));
    const receptive = await screen.findByRole('group', { name: 'Conocimiento receptivo' });
    expect(within(receptive).getByText('2 / 0 / 1')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Conocimiento productivo' })).toHaveTextContent('Sin intentos todavía.');
    expect(screen.getByText(/No hay puntuación global ni se asigna un nivel CEFR/)).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Portafolio' })).toBeNull();
  });

  it('indica cuando faltan datos para generar el ejercicio', async () => {
    installFakeBackend({ onboardingCompletedAt: '2026-12-10T10:00:00Z' }, (cmd) => {
      if (cmd === 'get_methodology_registry') return englishRegistry();
      if (cmd === 'generate_exercise') return { status: 'insufficient', reason: 'Añade al menos una palabra con significado.' };
      return NOT_HANDLED;
    });
    await openPractice();
    await userEvent.click(await screen.findByRole('button', { name: /Practicar Recuperación de significado/ }));
    expect(await screen.findByText('Añade al menos una palabra con significado.')).toBeInTheDocument();
  });
});
