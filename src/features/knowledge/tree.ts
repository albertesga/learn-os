import type { TreeNode } from '@/lib/ipc/organization';

export interface FlatNode extends TreeNode {
  depth: number;
  path: string;
}

/** Depth-first flattening of a parent/child list, for indented lists and selects. */
export function flattenTree(nodes: TreeNode[]): FlatNode[] {
  const children = new Map<number | null, TreeNode[]>();
  for (const n of nodes) {
    const key = nodes.some((p) => p.id === n.parentId) ? n.parentId : null;
    children.set(key, [...(children.get(key) ?? []), n]);
  }
  const out: FlatNode[] = [];
  const walk = (parent: number | null, depth: number, prefix: string) => {
    for (const n of children.get(parent) ?? []) {
      const path = prefix ? `${prefix} › ${n.name}` : n.name;
      out.push({ ...n, depth, path });
      walk(n.id, depth + 1, path);
    }
  };
  walk(null, 0, '');
  return out;
}
