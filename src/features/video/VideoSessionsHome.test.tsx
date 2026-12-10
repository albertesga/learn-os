import { clearMocks, mockConvertFileSrc } from '@tauri-apps/api/mocks';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from '@/app/App';
import { NOT_HANDLED } from '@/test/fakeBackend';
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

async function startSession(opts: { dueNow?: boolean; continuous?: boolean } = {}) {
  const vs = videoSessionsHandler({ dueNow: opts.dueNow });
  const backend = installSourcesBackend((cmd, args) => vs.handler(cmd, args) ?? NOT_HANDLED);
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
    expect(await screen.findByText(/Sesión terminada/)).toBeInTheDocument();
    expect(vs.calls.find((c) => c.cmd === 'finish_video_session')!.args.reflection).toBe('Aprendí algo');
  });
});
