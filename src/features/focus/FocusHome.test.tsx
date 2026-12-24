import { clearMocks } from '@tauri-apps/api/mocks';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '@/app/App';
import type { DailyPlan, FocusSession, ScopeItems } from '@/lib/ipc/focus';
import { installFakeBackend, NOT_HANDLED } from '@/test/fakeBackend';
import { installKnowledgeBackend } from '@/test/fakeKnowledge';
import { emptyResults, focusSession, focusSetup, installFocusFake } from '@/test/fakeFocus';
import { attemptRecord, recallExercise, recallFeedback } from '@/test/fakePractice';
import { englishRegistry } from '@/test/fakeRegistry';
import { openScreen } from '@/test/openScreen';

afterEach(() => clearMocks());

function install(opts: { plan?: DailyPlan; open?: FocusSession | null; scope?: ScopeItems; dueCount?: number } = {}) {
  const focus = installFocusFake({ ...opts, setup: focusSetup({ dueCount: opts.dueCount ?? 0 }) });
  const practice: { cmd: string; args: Record<string, unknown> }[] = [];
  installFakeBackend({ onboardingCompletedAt: '2026-12-10T10:00:00Z' }, (cmd, args) => {
    const r = focus.handler(cmd, args);
    if (r !== NOT_HANDLED) return r;
    practice.push({ cmd, args });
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
      case 'list_topics':
        return [];
      default:
        return NOT_HANDLED;
    }
  });
  return { focus, practice };
}

async function openFocus() {
  render(<App />);
  await openScreen('Practicar', 'Sesión a medida');
  await screen.findByRole('heading', { name: 'Sesión a medida' });
}

async function startQuickRetrieval() {
  const form = await screen.findByRole('form', { name: 'Nueva sesión' });
  await userEvent.click(within(form).getByRole('button', { name: '15 min' }));
  await userEvent.click(within(form).getByRole('button', { name: 'Personalizar' }));
  for (const s of ['Calentamiento', 'Aplicación']) await userEvent.click(within(form).getByRole('checkbox', { name: s }));
  expect(await within(form).findByTestId('plan-preview')).toHaveTextContent('Recuperación 7 minReflexión 8 min');
  await userEvent.click(within(form).getByRole('button', { name: 'Empezar sesión' }));
  return screen.findByTestId('focus-session');
}

describe('sesión Focus', () => {
  it('empieza una sesión, oculta la navegación y la actividad es del motor del dominio', async () => {
    const { focus, practice } = install();
    await openFocus();
    await startQuickRetrieval();
    const start = focus.calls.find((c) => c.cmd === 'start_focus_session')!.args.input as Record<string, unknown>;
    expect(start).toMatchObject({ domainId: 'english', origin: 'domain', plannedMinutes: 15 });
    expect((start.stages as { stage: string }[]).map((s) => s.stage)).toEqual(['retrieval', 'reflection']);

    // Distraction-free: no main navigation nor quick capture.
    expect(screen.queryByRole('navigation', { name: 'Principal' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Captura rápida/ })).toBeNull();
    expect(screen.getByRole('timer', { name: 'Tiempo de la sesión' })).toHaveTextContent('/ 15:00');
    expect(within(screen.getByRole('navigation', { name: 'Etapas' })).getAllByRole('listitem')).toHaveLength(2);

    // The exercise is generated within the session scope and the attempt is linked to the stage.
    expect(await screen.findByTestId('prompt')).toHaveTextContent('serendipity');
    expect(practice.find((c) => c.cmd === 'generate_exercise')!.args.input).toMatchObject({ focusSessionId: 1, methodKey: 'en_meaning_recall' });
    await userEvent.type(screen.getByLabelText('Tu respuesta'), 'casualidad');
    await userEvent.click(screen.getByRole('button', { name: 'Comprobar' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Acierto' }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar intento' }));
    await screen.findByRole('status', { name: 'Resultado' });
    expect(practice.find((c) => c.cmd === 'submit_practice_attempt')!.args.input).toMatchObject({ focusSessionId: 1, stagePosition: 0 });
  });

  it('pausa y reanuda; al pasar de etapa llega la reflexión y el registro separa tiempo y aprendizaje', async () => {
    const { focus } = install();
    await openFocus();
    await startQuickRetrieval();
    await userEvent.click(screen.getByRole('button', { name: 'Pausar' }));
    expect(await screen.findByText('Sesión en pausa')).toBeInTheDocument();
    expect(screen.queryByTestId('prompt')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Reanudar' }));
    expect(await screen.findByTestId('prompt')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Etapa completada' }));
    const reflection = await screen.findByRole('region', { name: 'Reflexión y cierre' });
    await userEvent.type(within(reflection).getByLabelText('¿Qué te ha costado?'), 'la forma');
    await userEvent.click(within(reflection).getByRole('button', { name: '3' }));
    await userEvent.click(within(reflection).getByRole('button', { name: 'Guardar y terminar' }));

    expect(focus.calls.find((c) => c.cmd === 'complete_focus_session')!.args.input).toMatchObject({ difficulties: 'la forma', confidence: 3 });
    const time = await screen.findByRole('region', { name: 'Tiempo dedicado' });
    const learned = screen.getByRole('region', { name: 'Aprendizaje demostrado' });
    expect(time).toHaveTextContent('40 min dedicados');
    expect(learned).toHaveTextContent('3 recuperaciones y reconocimientos acertados de 8');
    expect(learned).toHaveTextContent('autoevaluados');
    expect(learned).not.toHaveTextContent('min dedicados');
    expect(screen.getByText(/Confianza percibida: 3\/5/)).toBeInTheDocument();
    // Back in the shell.
    expect(screen.getByRole('navigation', { name: 'Principal' })).toBeInTheDocument();
  });

  it('notas, saltar etapa y terminar antes', async () => {
    const { focus } = install();
    await openFocus();
    await startQuickRetrieval();
    await userEvent.type(screen.getByLabelText('Notas'), 'repasar phrasal verbs');
    await userEvent.tab();
    expect(focus.calls.find((c) => c.cmd === 'save_focus_notes')!.args.input).toMatchObject({ notes: 'repasar phrasal verbs' });
    await userEvent.click(screen.getByRole('button', { name: 'Terminar sesión' }));
    expect(await screen.findByText(/Quedan 2 etapa\(s\) sin hacer/)).toBeInTheDocument();
  });

  it('sin configurar nada empieza con el plan del día, y su motivo está a la vista', async () => {
    const { focus } = install({
      plan: { status: 'ready', domainId: 'english', domainName: 'Inglés', minutes: 45, stages: ['input', 'retrieval', 'reflection'], reasons: ['Inglés: te quedan 90 min de 120 esta semana.'], dueCount: 0, newCount: 2 },
    });
    await openFocus();
    const form = await screen.findByRole('form', { name: 'Nueva sesión' });
    expect(within(form).getByText(/te quedan 90 min/)).toBeInTheDocument();
    expect(within(form).getByRole('button', { name: '45 min' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(form).queryByRole('checkbox')).toBeNull();
    await userEvent.click(within(form).getByRole('button', { name: 'Personalizar' }));
    expect(within(form).getByRole('radio', { name: 'Plan diario' })).toBeChecked();
    expect(within(form).getByRole('radio', { name: /Cola de repaso/ })).toBeDisabled();
    expect(within(form).getByRole('checkbox', { name: 'Material nuevo' })).toBeChecked();
    expect(within(form).getByRole('checkbox', { name: 'Calentamiento' })).not.toBeChecked();
    await userEvent.click(within(form).getByRole('button', { name: 'Empezar sesión' }));
    await screen.findByTestId('focus-session');
    expect(focus.calls.find((c) => c.cmd === 'start_focus_session')!.args.input).toMatchObject({ origin: 'daily_plan', plannedMinutes: 45 });
  });

  it('al elegir otro dominio deja de usar el plan del día', async () => {
    install({
      plan: { status: 'ready', domainId: 'english', domainName: 'Inglés', minutes: 45, stages: ['input'], reasons: ['Inglés: te quedan 90 min.'], dueCount: 0, newCount: 2 },
    });
    await openFocus();
    const form = await screen.findByRole('form', { name: 'Nueva sesión' });
    await userEvent.click(within(form).getByRole('button', { name: 'Historia' }));
    expect(within(form).queryByText(/te quedan 90 min/)).toBeNull();
    await userEvent.click(within(form).getByRole('button', { name: 'Personalizar' }));
    expect(within(form).getByRole('radio', { name: 'Dominio' })).toBeChecked();
    expect(within(form).getByRole('radio', { name: 'Plan diario' })).toBeDisabled();
  });

  it('la duración fuera de rango se rechaza con el mensaje de Rust', async () => {
    install();
    await openFocus();
    const form = await screen.findByRole('form', { name: 'Nueva sesión' });
    await userEvent.click(within(form).getByRole('button', { name: 'Personalizar' }));
    await userEvent.type(within(form).getByLabelText('Minutos personalizados'), '300');
    expect(await within(form).findByText('La duración debe estar entre 5 y 240 minutos')).toBeInTheDocument();
    expect(within(form).getByRole('button', { name: 'Empezar sesión' })).toBeDisabled();
  });

  it('reanuda una sesión en pausa y estudia tarjetas en Input', async () => {
    const open = focusSession({
      status: 'paused',
      running: false,
      activeSeconds: 600,
      stages: [{ position: 0, stage: 'input', label: 'Input', methodKey: null, methodLabel: null, plannedMinutes: 25, state: 'current', activeSeconds: 600 }],
    });
    const { focus } = install({
      open,
      scope: {
        newItems: [{ id: 7, title: 'break the ice', typeLabel: 'Idiom', shortDefinition: 'romper el hielo', isNew: true, studied: false }],
        newTotal: 1,
        maxNewConcepts: 5,
        otherItems: [],
      },
    });
    await openFocus();
    const region = await screen.findByRole('region', { name: 'Sesión abierta' });
    expect(region).toHaveTextContent('10 min dedicados de 15');
    await userEvent.click(within(region).getByRole('button', { name: 'Reanudar sesión' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Reanudar' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Marcar break the ice como estudiada' }));
    expect(focus.calls.find((c) => c.cmd === 'mark_focus_item')!.args.input).toEqual({ sessionId: 1, itemId: 7, role: 'studied' });
    expect(screen.getByText(/máximo 5 por sesión/)).toBeInTheDocument();
  });
});

describe('Focus desde una tarjeta', () => {
  it('el historial solo da las cifras que existen', async () => {
    const { focus } = install();
    const done = { status: 'completed' as const, activeSeconds: 600 };
    focus.state.history.push(
      focusSession({ ...done, id: 1, results: emptyResults({ reviewsCompleted: 5, reviewsSuccess: 4, reviewsFail: 1 }) }),
      focusSession({ ...done, id: 2, domainName: 'Humor' }),
    );
    await openFocus();
    await userEvent.click(await screen.findByText('Sesiones anteriores (2)'));
    expect(screen.getByText(/10 min\. 4 de 5 aciertos\.$/)).toBeInTheDocument();
    expect(screen.getByText(/10 min\.$/)).toBeInTheDocument();
    expect(screen.queryByText(/0 de 0/)).not.toBeInTheDocument();
  });

  it('el botón de la ficha abre el inicio con origen tarjeta', async () => {
    const focus = installFocusFake();
    installKnowledgeBackend((cmd, args) => focus.handler(cmd, args));
    render(<App />);
    await openScreen('Biblioteca');
    await screen.findByRole('heading', { name: 'Tus tarjetas' });
    await userEvent.click(screen.getByRole('button', { name: /Nueva tarjeta/ }));
    await userEvent.type(await screen.findByLabelText('Título'), 'Break the ice');
    await userEvent.selectOptions(await screen.findByLabelText('Tipo de tarjeta'), await screen.findByRole('option', { name: 'Idiom' }));
    await userEvent.click(screen.getByRole('button', { name: 'Crear tarjeta' }));
    await screen.findByRole('heading', { level: 1, name: 'Break the ice' });
    await userEvent.click(screen.getByRole('button', { name: 'Estudiar en una sesión' }));
    const form = await screen.findByRole('form', { name: 'Nueva sesión' });
    expect(await within(form).findByText('Tarjeta: Break the ice')).toBeInTheDocument();
    await userEvent.click(within(form).getByRole('button', { name: 'Empezar sesión' }));
    await screen.findByTestId('focus-session');
    expect(focus.calls.find((c) => c.cmd === 'start_focus_session')!.args.input).toMatchObject({ origin: 'card', itemId: expect.any(Number) });
  });
});
