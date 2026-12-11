import type { Graph, GraphEdge, GraphNode, NodeRef } from '@/lib/ipc/graph';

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

export const DOMAIN_COLORS = ['#2563eb', '#b45309', '#7c3aed', '#047857', '#be123c', '#0e7490'];
export const KIND_SHAPES = { card: 'ellipse', topic: 'round-rectangle', source: 'diamond' } as const;

/** Stable domain → color mapping; shape (not only color) encodes the node kind. */
export function domainColor(domain: string | undefined, all: string[]): string {
  if (!domain) return '#6b7280';
  const i = all.indexOf(domain);
  return DOMAIN_COLORS[(i < 0 ? 0 : i) % DOMAIN_COLORS.length] as string;
}
