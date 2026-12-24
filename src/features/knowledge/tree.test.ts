import { expect, it } from 'vitest';
import type { TreeNode } from '@/lib/ipc/organization';
import { topicOptions } from './tree';

const node = (id: number, name: string, parentId: number | null, itemCount: number, domainId: string | null = 'history'): TreeNode => ({ id, name, parentId, itemCount, domainId, description: '', archived: false });

it('ofrece solo temas con tarjetas del dominio, agrupados por su padre', () => {
  const nodes = [node(1, 'Roma', null, 0), node(2, 'La República', 1, 5), node(3, 'El Imperio', 1, 6), node(4, 'Suelto', null, 1, null), node(5, 'Verbos', null, 9, 'english')];
  expect(topicOptions(nodes, 'history')).toEqual([
    { group: 'Roma', topics: [{ id: 2, name: 'La República' }, { id: 3, name: 'El Imperio' }] },
    { group: null, topics: [{ id: 4, name: 'Suelto' }] },
  ]);
  expect(topicOptions(nodes).flatMap((g) => g.topics.map((t) => t.id))).toEqual([2, 3, 4, 5]);
});
