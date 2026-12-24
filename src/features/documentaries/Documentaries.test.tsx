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
  by: null,
  year: 2021,
  minutes: 52,
  episodes: null,
  watch: { channel: 'Museo de Arqueología', url: 'https://www.youtube.com/watch?v=abc123DEF45', language: 'ca', until: '2027-03-30' },
  filmaffinity: { url: 'https://www.filmaffinity.com/es/film1.html', rating: 7, votes: 1220 },
  about: 'Cómo vivía la ciudad cuando el Vesubio entró en erupción.',
  questions: ['¿Qué hacían los vecinos?', '¿Qué los mató?'],
  modules: ['hi-pompeya'],
};
/** Without a free video: only its page. */
const roma: Documentary = { ...pompeya, key: 'roma', title: 'Roma imperial', by: 'Ana Ruiz', watch: null, filmaffinity: { url: 'https://www.filmaffinity.com/es/film2.html', rating: null, votes: null } };
const path = fakePath([
  {
    domainId: 'history',
    name: 'Historia',
    next: null,
    completed: false,
    modules: [fakeModule({ key: 'hi-pompeya', title: 'Roma · Pompeya', era: 'Roma', cardCount: 6 }), fakeModule({ key: 'hi-otro', order: 2, title: 'Roma · Otro', era: 'Roma' })],
  },
]);

function setup(documentaries = [pompeya], starter = path) {
  const vs = videoSessionsHandler();
  const pages: unknown[] = [];
  const backend = installSourcesBackend((cmd, args) => {
    if (cmd === 'documentary_open_page') return (pages.push(args.key), null);
    return cmd === 'starter_path_get' || cmd === 'documentaries_list' ? lessonAnswer(cmd, { path: starter, documentaries }) : vs.handler(cmd, args);
  });
  vs.bind(backend.src.candidates);
  render(<App />);
  return { pages, created: () => backend.src.videoCalls.filter((c) => c.cmd === 'create_video_source'), started: () => vs.calls.filter((c) => c.cmd === 'start_video_session') };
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
    expect(created()[0]!.args).toMatchObject({ input: { url: pompeya.watch!.url, author: 'Museo de Arqueología' }, video: { videoKind: 'documentary', duration: '3120' } });
    expect(started()[0]!.args.input).toMatchObject({ domainId: 'history', objective: '¿Qué hacían los vecinos?\n¿Qué los mató?', pauseIntervalMinutes: 10, activityKeys: ['pause_recall', 'predict'] });
  });

  it('enseña la nota, los votos, el idioma y hasta cuándo está, y abre su ficha', async () => {
    const { pages } = setup();
    await openTopic(/^Pompeya/);
    const card = await screen.findByRole('article', { name: pompeya.title });
    expect(card).toHaveTextContent('7,0 en FilmAffinity, 1220 votos');
    expect(card).toHaveTextContent('En catalán');
    expect(card).toHaveTextContent('Gratis en Museo de Arqueología, hasta el 30 de marzo de 2027.');
    await userEvent.click(within(card).getByRole('button', { name: `Ver la ficha de ${pompeya.title}` }));
    expect(pages).toEqual(['pompeya']);
  });

  it('si no se ve gratis lo dice, ofrece su ficha y se puede quitar de la lista', async () => {
    const { pages } = setup([pompeya, roma]);
    await openScreen('Biblioteca', 'Vídeos');
    const card = await screen.findByRole('article', { name: 'Roma imperial' });
    expect(card).toHaveTextContent('Documental de Ana Ruiz, 2021');
    expect(card).toHaveTextContent('Aún sin nota en FilmAffinity');
    expect(card).toHaveTextContent('Sin enlace gratuito conocido');
    await userEvent.click(within(card).getByRole('button', { name: 'Ver la ficha de Roma imperial' }));
    expect(pages).toEqual(['roma']);
    await userEvent.click(screen.getByRole('button', { name: 'Solo los gratis' }));
    expect(screen.queryByRole('article', { name: 'Roma imperial' })).not.toBeInTheDocument();
    expect(await watch()).toBeInTheDocument();
  });

  it('solo un documental sin ficha dice que no la tiene: una charla no lleva nota', async () => {
    setup([
      { ...pompeya, filmaffinity: null },
      { ...pompeya, key: 'charla', kind: 'talk', title: 'Charla sobre Pompeya', filmaffinity: null, watch: { ...pompeya.watch!, url: 'https://example.org/charla' } },
    ]);
    await openTopic(/Pompeya/);
    expect(await screen.findByText('Charla sobre Pompeya')).toBeInTheDocument();
    expect(screen.getAllByText(/Sin ficha encontrada en FilmAffinity/)).toHaveLength(1);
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

  it('el catálogo se busca sin tildes y dice cuándo se leyeron enlaces y notas', async () => {
    setup();
    await openScreen('Biblioteca', 'Vídeos');
    expect(await screen.findByText(/se leyeron el 24 de diciembre de 2026/)).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Buscar documentales'), 'arqueologia');
    expect(await watch()).toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText('Buscar documentales'));
    await userEvent.type(screen.getByLabelText('Buscar documentales'), 'vikingos');
    expect(await screen.findByText('Ningún documental habla de «vikingos».')).toBeInTheDocument();
  });

  it('abre por el área con más vídeos, con un bloque abierto, y cada uno dice su tema', async () => {
    const two = fakePath([
      { ...path.domains[0]!, domainId: 'english', name: 'Inglés', modules: [fakeModule({ key: 'en-1', title: 'Viajar', era: 'Primeros pasos' })] },
      { ...path.domains[0]!, modules: [...path.domains[0]!.modules, fakeModule({ key: 'hi-muro', order: 3, title: 'Siglo XX · El Muro', era: 'Siglo XX' })] },
    ]);
    setup([{ ...pompeya, key: 'travel', domainId: 'english', title: 'Travelling', modules: ['en-1'] }, pompeya, { ...roma, key: 'muro', title: 'La ciudad partida', modules: ['hi-muro'] }], two);
    await openScreen('Biblioteca', 'Vídeos');
    const card = await screen.findByRole('article', { name: 'Las últimas horas de Pompeya' });
    expect(within(card).getByText('Pompeya')).toBeInTheDocument();
    expect(screen.queryByText('Travelling')).not.toBeInTheDocument();
    expect(screen.queryByText('La ciudad partida')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Siglo XX.*1 vídeo, ninguno gratis/ }));
    expect(screen.getByText('La ciudad partida')).toBeInTheDocument();
  });
});
