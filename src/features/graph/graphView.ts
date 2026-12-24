import type { Graph, GraphEdge, GraphNode, NodeRef } from '@/lib/ipc/graph';
import type { TreeNode } from '@/lib/ipc/organization';
import type { StarterPath } from '@/lib/ipc/starterPack';

export const nodeKey = (r: NodeRef) => `${r.kind}:${r.id}`;

/** Edges touching a node, with the node at the other end, for the detail panel and the list view. */
export function connections(graph: Graph, node: NodeRef): { edge: GraphEdge; other: GraphNode | undefined; outgoing: boolean }[] {
  const byKey = new Map(graph.nodes.map((n) => [nodeKey(n), n]));
  return graph.edges
    .filter((e) => nodeKey(e.from) === nodeKey(node) || nodeKey(e.to) === nodeKey(node))
    .map((edge) => {
      const outgoing = nodeKey(edge.from) === nodeKey(node);
      return { edge, outgoing, other: byKey.get(nodeKey(outgoing ? edge.to : edge.from)) };
    });
}

/** Sentence used by the list view and the detail panel: "A <verb> B". */
export function edgeSentence(graph: Graph, e: GraphEdge): string {
  const byKey = new Map(graph.nodes.map((n) => [nodeKey(n), n.title]));
  return `${byKey.get(nodeKey(e.from)) ?? '?'} ${e.label.toLowerCase()} ${byKey.get(nodeKey(e.to)) ?? '?'}`;
}

/** The colours of the built-in domains in the rest of the app (`index.css`); the canvas cannot read the classes. */
const BUILT_IN_COLORS: Record<string, string> = { english: '#2f4be0', history: '#b93f27', rhetoric: '#0b6f69', humor: '#f5b301' };
export const DOMAIN_COLORS = ['#7a3fb0', '#3f7327', '#ad2f6b', '#35617f'];
export const KIND_SHAPES = { card: 'ellipse', topic: 'round-rectangle', source: 'diamond' } as const;

/** Stable domain → color mapping; shape (not only color) encodes the node kind. */
export function domainColor(domain: string | undefined, all: string[]): string {
  if (!domain) return '#6b7280';
  const own = BUILT_IN_COLORS[domain];
  if (own) return own;
  const i = all.indexOf(domain);
  return DOMAIN_COLORS[(i < 0 ? 0 : i) % DOMAIN_COLORS.length] as string;
}

/** Topic to open a map that does not fit whole: the suggested one of the path, or else the one with most cards. */
export function startingTopic(path: StarterPath | undefined, topics: TreeNode[], domainId?: string): number | null {
  const own = topics.filter((t) => t.itemCount > 0 && (!domainId || t.domainId === domainId));
  const suggested = (path?.domains ?? [])
    .filter((d) => !domainId || d.domainId === domainId)
    .map((d) => d.modules.find((m) => m.key === d.next?.key)?.topicId)
    .find((id) => id != null && own.some((t) => t.id === id));
  return suggested ?? own.reduce<TreeNode | null>((best, t) => (best && best.itemCount >= t.itemCount ? best : t), null)?.id ?? null;
}
