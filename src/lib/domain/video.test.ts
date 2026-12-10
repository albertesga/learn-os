import { expect, it } from 'vitest';
import { chapterAt, clockPosition } from './video';

const ch = (id: number, seconds: number, label: string) => ({ id, seconds, label });

it('el capítulo actual es el último que ya empezó', () => {
  const cs = [ch(1, 0, 'Intro'), ch(2, 240, 'Causas'), ch(3, 660, 'Consecuencias')];
  expect(chapterAt(cs, 390)?.label).toBe('Causas');
  expect(chapterAt(cs, 240)?.id).toBe(2);
  expect(chapterAt(cs, 99999)?.id).toBe(3);
});

it('antes del primer capítulo no hay capítulo actual', () => {
  expect(chapterAt([ch(1, 120, 'Intro')], 60)).toBeNull();
  expect(chapterAt([], 60)).toBeNull();
});

it('el reloj suma el tiempo transcurrido al ancla', () => {
  expect(clockPosition(180, 30_400)).toBe(210);
});
