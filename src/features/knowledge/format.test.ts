import { expect, it } from 'vitest';
import { formatHistoricalDate, formatTimestamp, linesToList, parseTimestamp } from './format';

it('formatea fechas históricas aproximadas, a.C. y disputadas', () => {
  expect(formatHistoricalDate({ start: { year: -490 }, precision: 'year', certainty: 'approximate' })).toBe('c. 490 a.C.');
  expect(
    formatHistoricalDate({ start: { year: 1450 }, end: { year: 1460 }, precision: 'year', certainty: 'disputed' }),
  ).toBe('1450–1460 (disputada)');
  expect(formatHistoricalDate({ start: { year: 1 }, precision: 'year', certainty: 'certain', display: 'Año 1' })).toBe(
    'Año 1',
  );
});

it('convierte marcas de tiempo de vídeo', () => {
  expect(parseTimestamp('12:30')).toBe(750);
  expect(parseTimestamp('1:02:03')).toBe(3723);
  expect(parseTimestamp('abc')).toBeNull();
  expect(formatTimestamp(750)).toBe('12:30');
  expect(formatTimestamp(3723)).toBe('1:02:03');
});

it('convierte líneas en lista', () => {
  expect(linesToList(' a \n\n b ')).toEqual(['a', 'b']);
});
