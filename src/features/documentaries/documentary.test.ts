import { describe, expect, it } from 'vitest';
import type { Documentary } from '@/lib/ipc/documentaries';
import { fakeModule } from '@/test/fakeLesson';
import { durationText, pauseMinutes, shelves, toSource } from './documentary';

const doc = (d: Partial<Documentary>): Documentary => ({
  key: 'x',
  domainId: 'history',
  kind: 'documentary',
  title: 'Título',
  channel: 'Canal',
  url: 'https://example.org/x',
  language: 'es',
  minutes: 52,
  about: 'Algo.',
  questions: ['¿Uno?', '¿Dos?'],
  modules: ['roma'],
  ...d,
});
const path = {
  domainId: 'history',
  name: 'Historia',
  next: null,
  completed: false,
  modules: [
    fakeModule({ key: 'roma', title: 'Roma · Pompeya', era: 'Roma' }),
    fakeModule({ key: 'muro', title: 'Siglo XX · El Muro de Berlín', era: 'Siglo XX' }),
  ],
};

describe('documentales', () => {
  it('pone las pausas más juntas en los vídeos cortos y nunca las quita', () => {
    expect([pauseMinutes(12, 15), pauseMinutes(20, 15), pauseMinutes(52, null)]).toEqual([5, 15, 10]);
  });

  it('dice la duración en horas y minutos', () => {
    expect([45, 60, 95].map(durationText)).toEqual(['45 min', '1 h', '1 h 35 min']);
  });

  it('guarda solo datos y enlace, con la duración en segundos', () => {
    const { input, video } = toSource(doc({ kind: 'lecture', minutes: 70 }));
    expect(input).toMatchObject({ kind: 'video', title: 'Título', author: 'Canal', url: 'https://example.org/x', mediaKind: 'lecture' });
    expect(video).toMatchObject({ videoKind: 'lecture', location: 'web', duration: '4200', language: 'es' });
  });

  it('ordena por los bloques del camino y busca sin tildes en título, tema, canal y descripción', () => {
    const items = [doc({ key: 'b', title: 'La ciudad partida', modules: ['muro'] }), doc({ key: 'a', about: 'Una erupción.' }), doc({ key: 'c', domainId: 'humor' })];
    expect(shelves(path, items).map((s) => [s.era, s.items.map((d) => d.key)])).toEqual([
      ['Roma', ['a']],
      ['Siglo XX', ['b']],
    ]);
    const keys = (q: string) => shelves(path, items, q).flatMap((s) => s.items.map((d) => d.key));
    expect([keys('berlin'), keys('ERUPCION'), keys('canal'), keys('egipto')]).toEqual([['b'], ['a'], ['a', 'b'], []]);
  });
});
