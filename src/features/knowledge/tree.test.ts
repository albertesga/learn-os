import { expect, it } from 'vitest';
import { flattenTree } from './tree';

const node = (id: number, parentId: number | null, name: string) => ({ id, parentId, name, description: '', archived: false, itemCount: 0 });

it('aplana el árbol en profundidad con rutas', () => {
  const flat = flattenTree([node(2, 1, 'República tardía'), node(1, null, 'Roma'), node(3, null, 'Grecia')]);
  expect(flat.map((n) => [n.path, n.depth])).toEqual([
    ['Roma', 0],
    ['Roma › República tardía', 1],
    ['Grecia', 0],
  ]);
});

it('trata como raíz un nodo cuyo padre está archivado y no aparece', () => {
  expect(flattenTree([node(5, 99, 'Huérfano')])[0]).toMatchObject({ depth: 0, path: 'Huérfano' });
});
