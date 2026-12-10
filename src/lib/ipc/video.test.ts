import { clearMocks, mockIPC } from '@tauri-apps/api/mocks';
import { afterEach, expect, it } from 'vitest';
import { emptyLearningSource } from './sources';
import { addVideoMarker, createVideoSource, emptyVideoSource, getVideoPlayer, pickLocalVideo, toVideoInput } from './video';

afterEach(() => clearMocks());

const player = {
  source: { ...emptyLearningSource('video'), title: 'Roma', id: 1, createdAt: 'x', updatedAt: null, archivedAt: null },
  video: { videoKind: 'interview', location: 'web', localPath: '', durationSeconds: 3900, durationDisplay: '1:05:00', language: 'es', fileExists: null },
  youtubeId: null,
  supportsSeek: false,
  markers: [{ id: 3, kind: 'chapter', seconds: 240, display: '4:00', label: 'Causas', notes: '', createdAt: 'x' }],
};

it('getVideoPlayer valida el reproductor', async () => {
  mockIPC(() => player);
  const p = await getVideoPlayer(1);
  expect(p.markers[0]).toMatchObject({ kind: 'chapter', display: '4:00' });
  expect(toVideoInput(p.video)).toEqual({ videoKind: 'interview', location: 'web', localPath: '', duration: '1:05:00', language: 'es' });
});

it('rechaza una respuesta con subtipo desconocido', async () => {
  mockIPC(() => ({ ...player, video: { ...player.video, videoKind: 'podcast' } }));
  await expect(getVideoPlayer(1)).rejects.toMatchObject({ kind: 'internal' });
});

it('createVideoSource envía fuente y datos de vídeo', async () => {
  let received: unknown;
  mockIPC((_c, args) => {
    received = args;
    return player;
  });
  await createVideoSource(emptyLearningSource('video'), { ...emptyVideoSource(), videoKind: 'lecture' });
  expect(received).toMatchObject({ input: { kind: 'video' }, video: { videoKind: 'lecture', location: 'web' } });
});

it('addVideoMarker envía tipo, minuto tal cual y etiqueta', async () => {
  let received: unknown;
  mockIPC((_c, args) => {
    received = args;
    return player;
  });
  await addVideoMarker(1, 'chapter', '4:00', 'Causas');
  expect(received).toMatchObject({ sourceId: 1, kind: 'chapter', at: '4:00', label: 'Causas' });
});

it('pickLocalVideo devuelve null si se cancela el diálogo', async () => {
  mockIPC(() => null);
  await expect(pickLocalVideo()).resolves.toBeNull();
});
