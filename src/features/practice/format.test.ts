import { describe, expect, it } from 'vitest';
import { mmss, move, ratio } from './format';

describe('formato de práctica', () => {
  it('mueve elementos sin salirse de la lista', () => {
    expect(move([1, 2, 3], 0, 1)).toEqual([2, 1, 3]);
    expect(move([1, 2, 3], 0, -1)).toEqual([1, 2, 3]);
    expect(move([1, 2, 3], 2, 1)).toEqual([1, 2, 3]);
  });
  it('formatea tiempos y proporciones', () => {
    expect(mmss(65)).toBe('1:05');
    expect(ratio(0, 0)).toBe('—');
    expect(ratio(2, 3)).toBe('2/3');
  });
});
