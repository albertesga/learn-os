import { clearMocks, mockConvertFileSrc } from '@tauri-apps/api/mocks';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from '@/app/App';
import type { Documentary } from '@/lib/ipc/documentaries';
import { fakeModule, fakePath, lessonAnswer } from '@/test/fakeLesson';
import { installSourcesBackend } from '@/test/fakeSources';
import { videoSessionsHandler } from '@/test/fakeVideoSessions';
import { openScreen } from '@/test/openScreen';

afterEach(() => clearMocks());
beforeEach(() => mockConvertFileSrc('macos'));

const pompeya: Documentary = {
  key: 'pompeya',
  domainId: 'history',
  kind: 'documentary',
  title: 'Las últimas horas de Pompeya',
  channel: 'Museo de Arqueología',
  url: 'https://www.youtube.com/watch?v=abc123DEF45',
  language: 'es',
  minutes: 52,
  about: 'Cómo vivía la ciudad cuando el Vesubio entró en erupción.',
  questions: ['¿Qué hacían los vecinos?', '¿Qué los mató?'],
  modules: ['hi-pompeya'],
};
const path = fakePath([
  {
    domainId: 'history',
    name: 'Historia',
    next: null,
    completed: false,
    modules: [fakeModule({ key: 'hi-pompeya', title: 'Roma · Pompeya', era: 'Roma', cardCount: 6 }), fakeModule({ key: 'hi-otro', order: 2, title: 'Roma · Otro', era: 'Roma' })],
  },
]);

function setup() {
  const vs = videoSessionsHandler();
  const backend = installSourcesBackend((cmd, args) => (cmd === 'starter_path_get' || cmd === 'documentaries_list' ? lessonAnswer(cmd, { path, documentaries: [pompeya] }) : vs.handler(cmd, args)));
  vs.bind(backend.src.candidates);
  render(<App />);
  return { created: () => backend.src.videoCalls.filter((c) => c.cmd === 'create_video_source'), started: () => vs.calls.filter((c) => c.cmd === 'start_video_session') };
}

async function openTopic(name: RegExp) {
  await openScreen('Aprender');
  await userEvent.click(await screen.findByRole('button', { name }));
}

const watch = () => screen.findByRole('button', { name: 'Ver con pausas: Las últimas horas de Pompeya' });

describe('documentales incluidos', () => {
  it('un tema enseña su documental y se ve en una pulsación, con sus preguntas como objetivo', async () => {
    const { created, started } = setup();
    await openTopic(/^Pompeya/);
    const section = await screen.findByRole('region', { name: 'Documentales del tema' });
    expect(within(section).getByText('52 min')).toBeInTheDocument();
    expect(within(section).getByText('¿Qué los mató?')).toBeInTheDocument();
    await userEvent.click(await watch());

    const panel = await screen.findByRole('region', { name: 'Sesión de vídeo' });
    expect(within(panel).getByText('¿Qué hacían los vecinos?')).toBeInTheDocument();
    expect(created()[0]!.args).toMatchObject({ input: { url: pompeya.url, author: 'Museo de Arqueología' }, video: { videoKind: 'documentary', duration: '3120' } });
    expect(started()[0]!.args.input).toMatchObject({ domainId: 'history', objective: '¿Qué hacían los vecinos?\n¿Qué los mató?', pauseIntervalMinutes: 10, activityKeys: ['pause_recall', 'predict'] });
  });

  it('un tema sin documental no muestra la sección', async () => {
    setup();
    await openTopic(/^Otro/);
    expect(await screen.findByRole('heading', { name: 'Lo que vas a aprender' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Documentales del tema' })).not.toBeInTheDocument();
  });

  it('al terminar propone el tema, lo marca como visto y reutiliza la fuente la próxima vez', async () => {
    const { created, started } = setup();
    await openScreen('Biblioteca', 'Vídeos');
    await userEvent.click(await watch());
    const panel = await screen.findByRole('region', { name: 'Sesión de vídeo' });
    await userEvent.click(within(panel).getByRole('button', { name: 'Terminar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Terminar sesión' }));
    const next = await screen.findByRole('region', { name: 'Siguiente paso' });
    expect(next).toHaveTextContent('Practica las 6 tarjetas de «Pompeya»');
    await userEvent.click(within(next).getByRole('button', { name: 'Ir al tema' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Pompeya' })).toBeInTheDocument();
    expect(await screen.findByText('Visto')).toBeInTheDocument();
    await userEvent.click(await watch());
    await screen.findByRole('region', { name: 'Sesión de vídeo' });
    expect(started()).toHaveLength(2);
    expect(created()).toHaveLength(1);
  });

  it('con una sesión a medias ofrece retomarla y no deja empezar otra', async () => {
    setup();
    await openTopic(/^Pompeya/);
    await userEvent.click(await watch());
    await screen.findByRole('region', { name: 'Sesión de vídeo' });
    await openTopic(/^Pompeya/);
    expect(await watch()).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Retomar' }));
    expect(await screen.findByRole('region', { name: 'Sesión de vídeo' })).toBeInTheDocument();
  });

  it('el catálogo se busca sin tildes y dice cuándo se comprobaron los enlaces', async () => {
    setup();
    await openScreen('Biblioteca', 'Vídeos');
    expect(await screen.findByText(/se comprobaron el 24 de diciembre de 2026/)).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Buscar documentales'), 'arqueologia');
    expect(await watch()).toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText('Buscar documentales'));
    await userEvent.type(screen.getByLabelText('Buscar documentales'), 'vikingos');
    expect(await screen.findByText('Ningún documental habla de «vikingos».')).toBeInTheDocument();
  });
});
