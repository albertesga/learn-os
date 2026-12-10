import { clearMocks, mockConvertFileSrc } from '@tauri-apps/api/mocks';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from '@/app/App';
import { installSourcesBackend } from '@/test/fakeSources';
import { videoSessionsHandler } from '@/test/fakeVideoSessions';

afterEach(() => clearMocks());
beforeEach(() => mockConvertFileSrc('macos'));

async function createVideo() {
  await userEvent.click(screen.getByRole('button', { name: 'Fuentes' }));
  await screen.findByRole('heading', { name: 'Fuentes' });
  await userEvent.click(screen.getByRole('button', { name: /Nueva fuente/ }));
  await userEvent.selectOptions(screen.getByLabelText('Tipo de fuente'), 'video');
  await userEvent.type(screen.getByLabelText('Título'), 'Roma');
  await userEvent.type(screen.getByLabelText('URL'), 'https://vimeo.com/1');
  await userEvent.click(screen.getByRole('button', { name: 'Crear fuente' }));
  await screen.findByRole('heading', { level: 1, name: 'Roma' });
}

async function startSession(opts: { dueNow?: boolean; continuous?: boolean; followUpsDue?: boolean } = {}) {
  const vs = videoSessionsHandler({ dueNow: opts.dueNow, followUpsDue: opts.followUpsDue });
  const backend = installSourcesBackend((cmd, args) => vs.handler(cmd, args));
  vs.bind(backend.src.candidates);
  render(<App />);
  await screen.findByRole('heading', { name: 'Biblioteca' });
  await createVideo();
  await userEvent.click(screen.getByRole('button', { name: 'Vídeo' }));
  await screen.findByRole('heading', { name: 'Vídeo' });
  await userEvent.selectOptions(await screen.findByLabelText('Vídeo'), 'Roma');
  if (opts.continuous) await userEvent.click(screen.getByRole('radio', { name: /Visionado continuo/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Empezar sesión' }));
  const panel = await screen.findByRole('region', { name: 'Sesión de vídeo' });
  return { vs, backend, panel };
}

describe('sesiones de vídeo', () => {
  it('empieza con pausas cada 10 minutos y las actividades por defecto', async () => {
    const { vs } = await startSession();
    const start = vs.calls.find((c) => c.cmd === 'start_video_session')!;
    expect(start.args.input).toMatchObject({ pauseIntervalMinutes: 10, activityKeys: ['pause_recall', 'predict'] });
  });

  it('el visionado continuo no envía pausas ni actividades', async () => {
    const { vs, panel } = await startSession({ continuous: true });
    expect(vs.calls.find((c) => c.cmd === 'start_video_session')!.args.input).toMatchObject({ pauseIntervalMinutes: null, activityKeys: [] });
    expect(within(panel).getByLabelText(/Visionado continuo/)).toBeChecked();
    expect(within(panel).queryByText(/Próxima pausa/)).not.toBeInTheDocument();
  });

  it('añade una nota con minuto y la lista', async () => {
    const { panel } = await startSession({ continuous: true });
    await userEvent.type(within(panel).getByLabelText('Texto de la nota'), 'César cruza el Rubicón');
    await userEvent.click(within(panel).getByRole('button', { name: 'Añadir nota' }));
    expect(await within(panel).findByText(/César cruza el Rubicón/)).toBeInTheDocument();
  });

  it('una pausa vencida pide recordar y solo después muestra lo anotado o que no hay transcripción', async () => {
    const { panel } = await startSession({ dueNow: true });
    const dialog = await screen.findByRole('alertdialog', { name: 'Pausa de la sesión' });
    expect(screen.queryByText(/Sin transcripción para este tramo/)).not.toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Hacer la actividad' }));
    await userEvent.type(within(panel).getByLabelText('Lo que recuerdo de este tramo'), 'Roma cae');
    await userEvent.click(within(panel).getByRole('button', { name: 'Guardar respuesta' }));
    expect(await within(panel).findByText(/Sin transcripción para este tramo/)).toBeInTheDocument();
    // La autoevaluación pide cuánto recordabas antes de seguir.
    await userEvent.click(within(panel).getByRole('radio', { name: 'Recordaba una parte' }));
    await userEvent.click(within(panel).getByRole('button', { name: 'Guardar autoevaluación' }));
    await userEvent.click(within(panel).getByRole('button', { name: 'Seguir viendo' }));
    expect(within(panel).getByText('Actividades de esta sesión')).toBeInTheDocument();
  });

  it('se puede saltar una pausa y termina la sesión con reflexión', async () => {
    const { vs, panel } = await startSession({ dueNow: true });
    const dialog = await screen.findByRole('alertdialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Saltar' }));
    expect(vs.calls.some((c) => c.cmd === 'resolve_video_prompt' && c.args.action === 'skip')).toBe(true);
    await userEvent.click(within(panel).getByRole('button', { name: 'Terminar' }));
    await userEvent.type(screen.getByLabelText(/Reflexión final/), 'Aprendí algo');
    await userEvent.click(screen.getByRole('button', { name: 'Terminar sesión' }));
    expect(await screen.findByRole('heading', { name: /Consolidación: Roma/ })).toBeInTheDocument();
    expect(vs.calls.find((c) => c.cmd === 'finish_video_session')!.args.reflection).toBe('Aprendí algo');
  });
});

async function finishWith(notes: { kind: string; body: string }[], opts: { followUpsDue?: boolean } = {}) {
  const ctx = await startSession({ continuous: true, ...opts });
  for (const n of notes) {
    await userEvent.selectOptions(within(ctx.panel).getByLabelText('Tipo'), n.kind);
    await userEvent.type(within(ctx.panel).getByLabelText('Texto de la nota'), n.body);
    await userEvent.click(within(ctx.panel).getByRole('button', { name: 'Añadir nota' }));
    await within(ctx.panel).findAllByText(n.body);
  }
  await userEvent.click(within(ctx.panel).getByRole('button', { name: 'Terminar' }));
  await userEvent.click(screen.getByRole('button', { name: 'Terminar sesión' }));
  await screen.findByRole('heading', { name: /Consolidación: Roma/ });
  return ctx;
}

describe('consolidación de vídeo', () => {
  it('muestra conceptos, preguntas y notas originales con su minuto', async () => {
    await finishWith([
      { kind: 'concept', body: 'Pax Romana' },
      { kind: 'question', body: '¿Por qué cayó la República?' },
      { kind: 'note', body: 'Augusto cambia todo' },
    ]);
    expect(within(screen.getByRole('region', { name: 'Preguntas clave' })).getByText('¿Por qué cayó la República?')).toBeInTheDocument();
    const notes = screen.getByRole('region', { name: 'Notas originales' });
    expect(within(notes).getByText(/Augusto cambia todo/)).toBeInTheDocument();
    expect(within(notes).getAllByText(/0:00/).length).toBeGreaterThan(0);
    expect(screen.getByLabelText('Concepto Pax Romana')).toHaveValue('Pax Romana');
  });

  it('confirma conceptos editados y propone tarjetas sin crear ninguna', async () => {
    const { backend } = await finishWith([{ kind: 'concept', body: 'Pax Romana' }]);
    await userEvent.clear(screen.getByLabelText('Concepto Pax Romana'));
    await userEvent.type(screen.getByLabelText('Concepto Pax Romana'), 'Pax Romana (siglo I)');
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar conceptos' }));
    expect(await screen.findByText(/En la fuente: Pax Romana \(siglo I\)/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Generar propuestas' }));
    expect(await screen.findByText('Pendiente', { exact: false })).toBeInTheDocument();
    expect(backend.calls.some((c) => c.cmd === 'approve_candidate' || c.cmd === 'create_knowledge_item')).toBe(false);
  });

  it('el editor llega con el dominio y el tipo sugeridos y la tarjeta solo se crea al aprobar', async () => {
    const { backend } = await finishWith([{ kind: 'concept', body: 'Batalla de Actium' }]);
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar conceptos' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Generar propuestas' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Revisar y crear' }));
    expect(await screen.findByLabelText('Dominio')).toHaveValue('history');
    await waitFor(() => expect(screen.getByLabelText('Tipo de tarjeta')).toHaveDisplayValue('Acontecimiento'));
    expect(backend.calls.some((c) => c.cmd === 'approve_candidate')).toBe(false);
    await userEvent.click(screen.getByRole('button', { name: 'Abrir editor' }));
    expect(await screen.findByLabelText('Título')).toHaveValue('Batalla de Actium');
    await userEvent.click(screen.getByRole('button', { name: 'Aprobar y crear tarjeta' }));
    expect(await screen.findByText(/Creada/)).toBeInTheDocument();
    expect(backend.calls.filter((c) => c.cmd === 'approve_candidate')).toHaveLength(1);
  });

  it('descartar deja la propuesta y no crea tarjeta', async () => {
    const { backend } = await finishWith([{ kind: 'concept', body: 'Principado' }]);
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar conceptos' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Generar propuestas' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Descartar' }));
    expect(await screen.findByText(/Descartada/)).toBeInTheDocument();
    expect(backend.calls.some((c) => c.cmd === 'approve_candidate')).toBe(false);
  });

  it('marca una nota por verificar como verificada', async () => {
    await finishWith([{ kind: 'verify', body: '¿Fecha exacta de Actium?' }]);
    const block = screen.getByRole('region', { name: 'A verificar' });
    await userEvent.click(within(block).getByRole('button', { name: 'Marcar como verificada' }));
    expect(await within(block).findByText(/verificada/)).toBeInTheDocument();
  });

  it('programa un seguimiento', async () => {
    const { vs } = await finishWith([{ kind: 'question', body: 'P1' }]);
    await userEvent.click(screen.getByRole('button', { name: 'En 3 días' }));
    expect(await within(screen.getByRole('region', { name: 'Repaso de seguimiento' })).findByText(/pendiente/)).toBeInTheDocument();
    expect(vs.calls.find((c) => c.cmd === 'schedule_video_follow_up')!.args.input).toMatchObject({ sessionId: 1, inDays: 3 });
  });

  it('un seguimiento vencido pide responder antes de mostrar las notas', async () => {
    await finishWith([
      { kind: 'question', body: '¿Por qué cayó la República?' },
      { kind: 'note', body: 'Nota secreta de Augusto' },
    ], { followUpsDue: true });
    await userEvent.click(screen.getByRole('button', { name: 'En 3 días' }));
    await within(screen.getByRole('region', { name: 'Repaso de seguimiento' })).findByText(/pendiente/);
    await userEvent.click(screen.getByRole('button', { name: /Volver/ }));
    const due = await screen.findByRole('region', { name: 'Seguimientos vencidos' });
    await userEvent.click(within(due).getByRole('button', { name: 'Hacer seguimiento' }));
    await screen.findByRole('form', { name: 'Preguntas de seguimiento' });
    expect(screen.queryByText(/Nota secreta de Augusto/)).not.toBeInTheDocument();
    // Without an answer it is refused and the notes stay hidden.
    await userEvent.click(screen.getByRole('button', { name: /Guardar respuestas/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Responde de memoria/);
    expect(screen.queryByText(/Nota secreta de Augusto/)).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('¿Por qué cayó la República?'), 'Guerras civiles');
    await userEvent.click(screen.getByRole('button', { name: /Guardar respuestas/ }));
    expect(await screen.findByText(/Nota secreta de Augusto/)).toBeInTheDocument();
  });

  it('el historial muestra el tiempo dedicado y los recuentos por separado', async () => {
    await finishWith([{ kind: 'note', body: 'una' }]);
    await userEvent.click(screen.getByRole('button', { name: /Volver/ }));
    const h = await screen.findByRole('region', { name: 'Historial de vídeo' });
    expect(within(h).getByText(/Tiempo dedicado: 10 min/)).toBeInTheDocument();
    expect(within(h).getByText(/Notas: 1 · Actividades: 0 · Tarjetas creadas: 0/)).toBeInTheDocument();
  });
});
