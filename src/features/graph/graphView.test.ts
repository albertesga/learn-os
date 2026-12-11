import { describe, expect, it } from 'vitest';
import { fakeGraph } from '@/test/fakeGraph';
import { connections, domainColor, edgeSentence, nodeKey } from './graphView';

describe('graphView', () => {
  it('lista las conexiones de un nodo con su dirección', () => {
    const g = fakeGraph();
    const c = connections(g, { kind: 'source', id: 1 });
    expect(c).toHaveLength(2);
    expect(c.find((x) => x.edge.key === 'm1')).toMatchObject({ outgoing: true, other: { title: 'Ethos' } });
    expect(c.find((x) => x.edge.key === 'd:src:3-1')).toMatchObject({ outgoing: false, other: { title: 'Caída de Roma' } });
  });

  it('redacta la relación como frase', () => {
    const g = fakeGraph();
    expect(edgeSentence(g, g.edges[0]!)).toBe('Documental Imperio romano se usa en Ethos');
  });

  it('asigna color estable por dominio y gris a los transversales', () => {
    expect(domainColor('history', ['english', 'history'])).toBe(domainColor('history', ['english', 'history']));
    expect(domainColor(undefined, [])).toBe('#6b7280');
    expect(nodeKey({ kind: 'topic', id: 4 })).toBe('topic:4');
  });
});
