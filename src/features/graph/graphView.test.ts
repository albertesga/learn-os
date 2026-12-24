import { describe, expect, it } from 'vitest';
import { fakeGraph } from '@/test/fakeGraph';
import { fakeModule, fakePath } from '@/test/fakeLesson';
import { connections, domainColor, edgeSentence, nodeKey, startingTopic } from './graphView';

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

describe('tema con el que se abre un mapa grande', () => {
  const topic = (id: number, itemCount: number, domainId = 'history') => ({ id, name: `t${id}`, parentId: null, domainId, description: '', archived: false, itemCount });
  const path = fakePath([
    { domainId: 'history', name: 'Historia', completed: false, next: { key: 'b', title: '', rule: 'order', reason: '' }, modules: [fakeModule({ key: 'a', topicId: 1 }), fakeModule({ key: 'b', topicId: 2 })] },
  ]);
  it('es el recomendado del camino si tiene tarjetas; si no, el que más tiene', () => {
    expect(startingTopic(path, [topic(1, 9), topic(2, 3)])).toBe(2);
    expect(startingTopic(path, [topic(1, 9), topic(2, 0)])).toBe(1);
    expect(startingTopic(path, [topic(1, 9), topic(2, 3), topic(3, 4, 'humor')], 'humor')).toBe(3);
    expect(startingTopic(undefined, [])).toBeNull();
  });
});
