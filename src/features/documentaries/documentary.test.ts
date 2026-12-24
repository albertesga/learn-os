import { describe, expect, it } from 'vitest';
import type { Documentary } from '@/lib/ipc/documentaries';
import { fakeModule } from '@/test/fakeLesson';
import { creditText, durationText, pauseMinutes, shelves, toSource } from './documentary';

const doc = (d: Partial<Documentary>): Documentary => ({
  key: 'x',
  domainId: 'history',
  kind: 'documentary',
  title: 'Título',
  by: null,
  year: null,
  minutes: 52,
  episodes: null,
  watch: { channel: 'Canal', url: 'https://example.org/x', language: 'es', until: null },
  filmaffinity: null,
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
    expect([pauseMinutes(12, 15), pauseMinutes(20, 15), pauseMinutes(52, null), pauseMinutes(null, 15)]).toEqual([5, 15, 10, 15]);
  });

  it('dice la duración en horas y minutos, y la de cada capítulo en las series', () => {
    const text = (minutes: number | null, episodes: number | null = null) => durationText({ minutes, episodes });
    expect([text(45), text(60), text(95), text(52, 6), text(null, 3), text(null)]).toEqual(['45 min', '1 h', '1 h 35 min', '6 capítulos de 52 min', '3 capítulos', null]);
  });

  it('dice quién lo hizo y cuándo solo si se sabe', () => {
    expect([creditText(doc({ by: 'Werner Herzog', year: 2010 })), creditText(doc({ kind: 'lecture' }))]).toEqual(['Documental de Werner Herzog, 2010', 'Conferencia']);
  });

  it('guarda solo datos y enlace, con la duración en segundos', () => {
    const { input, video } = toSource(doc({ kind: 'lecture', minutes: 70 }));
    expect(input).toMatchObject({ kind: 'video', title: 'Título', author: 'Canal', url: 'https://example.org/x', mediaKind: 'lecture' });
    expect(video).toMatchObject({ videoKind: 'lecture', location: 'web', duration: '4200', language: 'es' });
  });

  it('una lección en vídeo se guarda como otro tipo de vídeo', () => {
    const lesson = doc({ kind: 'lesson', by: 'TED-Ed' });
    expect(creditText(lesson)).toBe('Lección en vídeo de TED-Ed');
    expect(toSource(lesson)).toMatchObject({ input: { mediaKind: 'other' }, video: { videoKind: 'other' } });
  });

  it('sin vídeo gratuito, la fuente enlaza a su ficha', () => {
    const page = 'https://www.filmaffinity.com/es/film1.html';
    const { input, video } = toSource(doc({ watch: null, by: 'Ana Ruiz', minutes: null, filmaffinity: { url: page, rating: 7.2, votes: 30 } }));
    expect(input).toMatchObject({ url: page, author: 'Ana Ruiz' });
    expect(video).toMatchObject({ duration: '', language: '' });
  });

  it('ordena por los bloques del camino y busca sin tildes en título, tema, canal y descripción', () => {
    const items = [doc({ key: 'b', title: 'La ciudad partida', modules: ['muro'] }), doc({ key: 'a', about: 'Una erupción.' }), doc({ key: 'c', domainId: 'humor' })];
    expect(shelves(path, items).map((s) => [s.era, s.items.map((d) => d.key)])).toEqual([
      ['Roma', ['a']],
      ['Siglo XX', ['b']],
    ]);
    const keys = (q: string) => shelves(path, items, q).flatMap((s) => s.items.map((d) => d.key));
    expect([keys('berlin'), keys('ERUPCION'), keys('canal'), keys('egipto')]).toEqual([['b'], ['a'], ['a', 'b'], []]);
    expect([keys(' muro ciudad '), keys('muro erupcion')]).toEqual([['b'], []]);
  });
});
