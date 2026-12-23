import { describe, expect, it } from 'vitest';
import { fakeModule } from '@/test/fakeLesson';
import { roadPath, stopCell } from './road';
import { shortTitle, topicGroups, topicState } from './topic';

describe('camino', () => {
  it('serpentea: las filas pares van de izquierda a derecha y las impares al revés', () => {
    expect([0, 3, 4, 7, 8].map((i) => stopCell(i, 4))).toEqual([
      { row: 0, col: 0 },
      { row: 0, col: 3 },
      { row: 1, col: 3 },
      { row: 1, col: 0 },
      { row: 2, col: 0 },
    ]);
  });

  it('la línea acaba en el último tema', () => {
    expect(roadPath(0, 4, 100, 40)).toBe('');
    expect(roadPath(2, 4, 100, 40)).toBe('M12.5 40L37.5 40');
    expect(roadPath(5, 4, 100, 40)).toMatch(/87\.5 140L87\.5 140$/);
  });
});

describe('temas', () => {
  it('el estado sale de lo recordado, no de lo importado', () => {
    expect(topicState(fakeModule())).toBe('todo');
    expect(topicState(fakeModule({ imported: true, pendingNew: 10 }))).toBe('todo');
    expect(topicState(fakeModule({ imported: true, pendingNew: 6 }))).toBe('started');
    expect(topicState(fakeModule({ imported: true, remembered: 10 }))).toBe('done');
  });

  it('agrupa por época y quita del título la época repetida', () => {
    const m = (key: string, era: string | null, title: string) => fakeModule({ key, era, title });
    const groups = topicGroups({ domainId: 'history', name: 'Historia', next: null, completed: false, modules: [m('a', 'Roma', 'Roma · República'), m('b', 'Roma', 'Roma · Imperio'), m('c', 'Edad Media', 'Al-Ándalus')] });
    expect(groups.map((g) => [g.era, g.topics.map((t) => t.title)])).toEqual([
      ['Roma', ['República', 'Imperio']],
      ['Edad Media', ['Al-Ándalus']],
    ]);
    expect(shortTitle({ era: null, title: 'Verbos base' })).toBe('Verbos base');
  });
});
