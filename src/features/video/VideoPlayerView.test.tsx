import { clearMocks, mockConvertFileSrc } from '@tauri-apps/api/mocks';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { NOT_HANDLED } from '@/test/fakeBackend';
import { installSourcesBackend } from '@/test/fakeSources';
import { openScreen } from '@/test/openScreen';

afterEach(() => {
  clearMocks();
  vi.useRealTimers();
});
beforeEach(() => mockConvertFileSrc('macos'));

const picked = { path: '/Users/t/Clases/retorica.mp4' };
const extra = (cmd: string) => (cmd === 'pick_local_video' ? picked.path : NOT_HANDLED);

async function openSources() {
  render(<App />);
  await openScreen('Biblioteca', 'Fuentes');
  await screen.findByRole('heading', { name: 'Fuentes' });
}

async function createWebVideo(url: string, subtype = 'interview') {
  await userEvent.click(screen.getByRole('button', { name: /Nueva fuente/ }));
  await userEvent.selectOptions(screen.getByLabelText('Tipo de fuente'), 'video');
  await userEvent.selectOptions(screen.getByLabelText('Tipo de vídeo'), subtype);
  await userEvent.type(screen.getByLabelText('Título'), 'Entrevista a Beard');
  await userEvent.type(screen.getByLabelText('URL'), url);
  await userEvent.type(screen.getByLabelText('Duración'), '1:05:00');
  await userEvent.click(screen.getByRole('button', { name: 'Crear fuente' }));
  await screen.findByRole('heading', { level: 1, name: 'Entrevista a Beard' });
  await userEvent.click(screen.getByRole('button', { name: /Ver vídeo/ }));
}

describe('reproductor de vídeo', () => {
  it('guarda una entrevista con duración y muestra los metadatos de la fuente', async () => {
    const backend = installSourcesBackend(extra);
    await openSources();
    await createWebVideo('https://vimeo.com/123');
    const call = backend.src.videoCalls.find((c) => c.cmd === 'create_video_source')!;
    expect(call.args.video).toMatchObject({ videoKind: 'interview', location: 'web', duration: '1:05:00' });
    const meta = within(screen.getByText('Metadatos de la fuente').parentElement!);
    expect(meta.getByText('Entrevista')).toBeInTheDocument();
    expect(meta.getByText('1:05:00')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Ver en la app/ })).not.toBeInTheDocument();
  });

  it('carga el iframe oficial de YouTube solo al pedirlo, con sandbox y marca de inicio', async () => {
    installSourcesBackend(extra);
    await openSources();
    await createWebVideo('https://www.youtube.com/watch?v=abc123DEF45', 'youtube');
    expect(screen.queryByTitle('Reproductor de YouTube')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Ver en la app/ }));
    const frame = await screen.findByTitle('Reproductor de YouTube');
    expect(frame).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/abc123DEF45?start=0&rel=0');
    expect(frame.getAttribute('sandbox')).toContain('allow-scripts');
    expect(frame.getAttribute('sandbox')).not.toContain('allow-top-navigation');
    expect(frame).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    expect(screen.getByRole('button', { name: /Abrir en el navegador/ })).toBeInTheDocument();

    // Saltar a una marca recarga el iframe con start.
    await userEvent.type(screen.getByLabelText('Minuto'), '12:30');
    await userEvent.type(screen.getByLabelText('Etiqueta'), 'Actium');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar marca' }));
    await userEvent.click(await screen.findByRole('button', { name: /12:30\s*Actium/ }));
    expect(await screen.findByTitle('Reproductor de YouTube')).toHaveAttribute('src', expect.stringContaining('start=750'));
  });

  it('un vídeo de YouTube con URL sin id solo ofrece abrir fuera', async () => {
    installSourcesBackend(extra);
    await openSources();
    await createWebVideo('https://www.youtube.com/watch?v=corto', 'youtube');
    expect(screen.queryByRole('button', { name: /Ver en la app/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Abrir en el navegador/ })).toBeInTheDocument();
  });

  it('abrir el vídeo en el navegador pone en marcha el reloj de visionado', async () => {
    const backend = installSourcesBackend(extra);
    await openSources();
    await createWebVideo('https://www.youtube.com/watch?v=abc123DEF45', 'youtube');
    await userEvent.click(screen.getByRole('button', { name: /Abrir en el navegador/ }));
    expect(await screen.findByRole('button', { name: 'Pausar reloj' })).toBeInTheDocument();
    expect(backend.src.videoCalls.some((c) => c.cmd === 'open_video_at')).toBe(true);
  });

  it('el reloj de visionado propone la posición actual al marcar', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['Date', 'setInterval', 'clearInterval'] });
    installSourcesBackend(extra);
    await openSources();
    await createWebVideo('https://vimeo.com/123');
    await userEvent.type(screen.getByLabelText('Ajustar a'), '3:00');
    await userEvent.click(screen.getByRole('button', { name: 'Ajustar' }));
    await userEvent.click(screen.getByRole('button', { name: /Iniciar reloj/ }));
    await act(async () => {
      vi.advanceTimersByTime(30_000);
    });
    expect(screen.getByText('3:30')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Marcar' }));
    expect(screen.getByLabelText('Minuto')).toHaveValue('3:30');
  });

  it('guarda varias marcas y capítulos y señala el capítulo actual', async () => {
    installSourcesBackend(extra);
    await openSources();
    await createWebVideo('https://vimeo.com/123');
    const add = async (at: string, label: string, chapter = false) => {
      await userEvent.type(screen.getByLabelText('Minuto'), at);
      await userEvent.type(screen.getByLabelText('Etiqueta'), label);
      await userEvent.click(screen.getByRole('button', { name: chapter ? 'Guardar como capítulo' : 'Guardar marca' }));
      await screen.findAllByText(label);
    };
    await add('9:03', 'Final');
    await add('1:10', 'Inicio');
    await add('0:00', 'Intro', true);
    await add('4:00', 'Causas', true);
    const marks = within(screen.getByRole('list', { name: 'Marcas' })).getAllByRole('listitem');
    expect(marks.map((li) => li.textContent)).toEqual([expect.stringContaining('1:10'), expect.stringContaining('9:03')]);
    expect(screen.getByText(/Capítulo actual:/)).toHaveTextContent('Intro');
    await userEvent.type(screen.getByLabelText('Ajustar a'), '6:30');
    await userEvent.click(screen.getByRole('button', { name: 'Ajustar' }));
    expect(screen.getByText(/Capítulo actual:/)).toHaveTextContent('Causas');
  });

  it('rechaza un capítulo sin título y una marca inválida', async () => {
    installSourcesBackend(extra);
    await openSources();
    await createWebVideo('https://vimeo.com/123');
    await userEvent.type(screen.getByLabelText('Minuto'), '4:00');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar como capítulo' }));
    expect(await screen.findByText('El capítulo necesita un título')).toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText('Minuto'));
    await userEvent.type(screen.getByLabelText('Minuto'), '12:75');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar marca' }));
    expect(await screen.findByText(/Marca de tiempo no válida/)).toBeInTheDocument();
  });

  it('en otras plataformas abrir fuera indica el minuto', async () => {
    installSourcesBackend(extra);
    await openSources();
    await createWebVideo('https://vimeo.com/123');
    await userEvent.type(screen.getByLabelText('Ajustar a'), '12:30');
    await userEvent.click(screen.getByRole('button', { name: 'Ajustar' }));
    await userEvent.click(screen.getByRole('button', { name: /Abrir en el navegador/ }));
    expect(await screen.findByText('Ve al minuto 12:30')).toBeInTheDocument();
  });

  describe('vídeo local', () => {
    const stubMedia = () => {
      let t = 0;
      Object.defineProperty(HTMLMediaElement.prototype, 'currentTime', { configurable: true, get: () => t, set: (v: number) => { t = v; } });
      Object.defineProperty(HTMLMediaElement.prototype, 'paused', { configurable: true, get: () => true });
      HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve());
      HTMLMediaElement.prototype.pause = vi.fn();
    };

    async function createLocal() {
      await userEvent.click(screen.getByRole('button', { name: /Nueva fuente/ }));
      await userEvent.selectOptions(screen.getByLabelText('Tipo de fuente'), 'video');
      await userEvent.type(screen.getByLabelText('Título'), 'Clase de retórica');
      await userEvent.selectOptions(screen.getByLabelText('Dónde está el vídeo'), 'local');
      await userEvent.click(screen.getByRole('button', { name: /Elegir archivo/ }));
      await userEvent.click(screen.getByRole('button', { name: 'Crear fuente' }));
      await screen.findByRole('heading', { level: 1, name: 'Clase de retórica' });
      await userEvent.click(screen.getByRole('button', { name: /Ver vídeo/ }));
    }

    it('guarda solo la ruta y reproduce con el protocolo asset tras autorizar el archivo', async () => {
      stubMedia();
      const backend = installSourcesBackend(extra);
      await openSources();
      await createLocal();
      const call = backend.src.videoCalls.find((c) => c.cmd === 'create_video_source')!;
      expect(call.args.video).toMatchObject({ location: 'local', localPath: picked.path });
      expect(call.args.input).toMatchObject({ url: '' });
      const video = await screen.findByLabelText('Vídeo local');
      expect(video.getAttribute('src')).toContain('asset');
      expect(video.getAttribute('src')).toContain(encodeURIComponent(picked.path));
      expect(backend.src.videoCalls.some((c) => c.cmd === 'prepare_local_video')).toBe(true);
      expect(screen.getByRole('button', { name: /Abrir con la app del sistema/ })).toBeInTheDocument();
    });

    it('−10 s retrocede y la marca usa la posición real del vídeo', async () => {
      stubMedia();
      installSourcesBackend(extra);
      await openSources();
      await createLocal();
      const video = await screen.findByLabelText('Vídeo local');
      (video as HTMLVideoElement).currentTime = 125;
      fireEvent.timeUpdate(video);
      expect(screen.getByText('2:05')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: /−10 s/ }));
      expect((video as HTMLVideoElement).currentTime).toBe(115);
      fireEvent.timeUpdate(video);
      await userEvent.click(screen.getByRole('button', { name: 'Marcar' }));
      expect(screen.getByLabelText('Minuto')).toHaveValue('1:55');
    });

    it('rechaza un archivo que no es de vídeo', async () => {
      picked.path = '/Users/t/doc.pdf';
      installSourcesBackend(extra);
      await openSources();
      await userEvent.click(screen.getByRole('button', { name: /Nueva fuente/ }));
      await userEvent.selectOptions(screen.getByLabelText('Tipo de fuente'), 'video');
      await userEvent.type(screen.getByLabelText('Título'), 'X');
      await userEvent.selectOptions(screen.getByLabelText('Dónde está el vídeo'), 'local');
      await userEvent.click(screen.getByRole('button', { name: /Elegir archivo/ }));
      await userEvent.click(screen.getByRole('button', { name: 'Crear fuente' }));
      expect((await screen.findAllByText(/Formato no admitido/)).length).toBeGreaterThan(0);
      picked.path = '/Users/t/Clases/retorica.mp4';
    });
  });
});
