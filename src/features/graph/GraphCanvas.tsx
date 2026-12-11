import cytoscape, { type Core } from 'cytoscape';
import { useEffect, useRef } from 'react';
import type { Graph } from '@/lib/ipc/graph';
import { KIND_SHAPES, domainColor, nodeKey } from './graphView';

interface Props {
  graph: Graph;
  domains: string[];
  selected: string | null;
  onSelect: (key: string | null) => void;
}

/**
 * Thin Cytoscape wrapper (canvas, offline, built-in `cose` layout). All data logic lives in Rust and
 * in `graphView.ts`; this component only draws. Node shape encodes the kind, color the domain.
 */
export function GraphCanvas({ graph, domains, selected, onSelect }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const cy = useRef<Core | null>(null);
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  });

  useEffect(() => {
    if (!host.current) return;
    const dark = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const ink = dark ? '#e5e7eb' : '#111827';
    const core = cytoscape({
      container: host.current,
      elements: [
        ...graph.nodes.map((n) => ({
          data: { id: nodeKey(n), label: n.title, color: domainColor(n.domains[0], domains), shape: KIND_SHAPES[n.kind] },
        })),
        ...graph.edges.map((e) => ({
          data: {
            id: e.key,
            source: nodeKey(e.from),
            target: nodeKey(e.to),
            label: e.label,
            derived: e.origin === 'derived',
            cross: e.crossDomain,
          },
        })),
      ],
      style: [
        { selector: 'node', style: { label: 'data(label)', 'background-color': 'data(color)', shape: 'data(shape)' as never, 'font-size': 11, color: ink, 'text-valign': 'bottom', 'text-margin-y': 4, 'text-wrap': 'ellipsis', 'text-max-width': '110px', width: 22, height: 22 } },
        { selector: 'node:selected', style: { 'border-width': 3, 'border-color': ink } },
        { selector: 'edge', style: { width: 1.5, 'line-color': '#9ca3af', 'target-arrow-color': '#9ca3af', 'target-arrow-shape': 'triangle', 'curve-style': 'bezier', 'line-style': 'solid' } },
        { selector: 'edge[?derived]', style: { 'line-style': 'dashed' } },
        { selector: 'edge[?cross]', style: { width: 3, 'line-color': '#c2410c', 'target-arrow-color': '#c2410c' } },
      ],
      layout: { name: 'cose', animate: false, randomize: false },
      wheelSensitivity: 0.3,
    });
    core.on('tap', 'node', (ev) => onSelectRef.current(ev.target.id()));
    core.on('tap', (ev) => {
      if (ev.target === core) onSelectRef.current(null);
    });
    cy.current = core;
    return () => {
      core.destroy();
      cy.current = null;
    };
  }, [graph, domains]);

  useEffect(() => {
    const core = cy.current;
    if (!core) return;
    core.nodes().unselect();
    if (selected) core.getElementById(selected).select();
  }, [selected, graph]);

  return <div ref={host} data-testid="graph-canvas" className="h-[520px] w-full rounded-md border bg-card" role="img" aria-label="Grafo de conocimiento. La vista de lista tiene el mismo contenido." />;
}
