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

/** Topics of a domain (or of all) that have cards, under their parent, for a select with groups. */
export function topicOptions(nodes: TreeNode[], domainId?: string | null): { group: string | null; topics: { id: number; name: string }[] }[] {
  const out: ReturnType<typeof topicOptions> = [];
  for (const n of flattenTree(nodes)) {
    if (n.itemCount === 0 || (domainId && n.domainId && n.domainId !== domainId)) continue;
    const at = n.path.lastIndexOf(' › ');
    const group = at < 0 ? null : n.path.slice(0, at);
    const last = out.at(-1);
    if (last && last.group === group) last.topics.push({ id: n.id, name: n.name });
    else out.push({ group, topics: [{ id: n.id, name: n.name }] });
  }
  return out;
}
