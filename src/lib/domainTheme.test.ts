import { describe, expect, it } from 'vitest';
import { domainClass, sceneOf } from './domainTheme';

describe('identidad visual de los dominios', () => {
  it('los cuatro dominios incluidos tienen color y escena propios', () => {
    const ids = ['english', 'history', 'rhetoric', 'humor'];
    expect(new Set(ids.map(domainClass)).size).toBe(4);
    expect(ids.map(sceneOf)).toEqual(ids);
  });

  it('un dominio propio conserva siempre el mismo color y usa la escena común', () => {
    expect(domainClass('filosofia')).toBe(domainClass('filosofia'));
    expect(domainClass('filosofia')).toMatch(/^d-custom-[0-3]$/);
    expect(sceneOf('filosofia')).toBe('custom');
    expect(new Set(['filosofia', 'cocina', 'musica', 'ajedrez', 'fisica', 'arte'].map(domainClass)).size).toBeGreaterThan(1);
  });

  it('sin dominio usa el color neutro', () => {
    expect(domainClass(null)).toBe('d-neutral');
  });
});
