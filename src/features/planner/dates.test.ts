import { describe, expect, it } from 'vitest';
import { addDays, eachDay, rangeOf, shift, weekStart } from './dates';

describe('fechas del calendario', () => {
  it('la semana empieza en lunes', () => {
    expect(weekStart('2026-12-10')).toBe('2026-12-07'); // jueves
    expect(weekStart('2026-12-13')).toBe('2026-12-07'); // domingo
    expect(weekStart('2026-12-07')).toBe('2026-12-07');
  });

  it('calcula el rango de cada vista', () => {
    expect(rangeOf('day', '2026-12-10')).toEqual({ from: '2026-12-10', to: '2026-12-10' });
    expect(rangeOf('week', '2026-12-10')).toEqual({ from: '2026-12-07', to: '2026-12-13' });
    // Diciembre 2026: empieza martes y acaba jueves; el mes cubre semanas completas.
    expect(rangeOf('month', '2026-12-10')).toEqual({ from: '2026-11-30', to: '2027-01-03' });
  });

  it('navega por día, semana y mes', () => {
    expect(shift('day', '2026-12-31', 1)).toBe('2027-01-01');
    expect(shift('week', '2026-12-10', -1)).toBe('2026-12-03');
    expect(shift('month', '2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('lista los días de un rango', () => {
    expect(eachDay('2026-12-30', '2027-01-02')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
  });
});
