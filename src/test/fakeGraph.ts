import type { Graph } from '@/lib/ipc/graph';

export const fakeGraph = (over: Partial<Graph> = {}): Graph => ({
  nodes: [
    { kind: 'source', id: 1, title: 'Documental Imperio romano', domains: ['history'], subtype: 'video', cardTypeKey: null },
    { kind: 'card', id: 2, title: 'Ethos', domains: ['rhetoric'], subtype: 'Técnica retórica', cardTypeKey: 'technique' },
    { kind: 'card', id: 3, title: 'Caída de Roma', domains: ['history'], subtype: 'Acontecimiento', cardTypeKey: 'event' },
  ],
  edges: [
    { key: 'm1', from: { kind: 'source', id: 1 }, to: { kind: 'card', id: 2 }, relationType: 'used_in', label: 'se usa en', origin: 'manual', originLabel: 'manual', explanation: 'Cicerón en el Senado', crossDomain: true, linkId: 1 },
    { key: 'd:src:3-1', from: { kind: 'card', id: 3 }, to: { kind: 'source', id: 1 }, relationType: 'derived_from', label: 'deriva de', origin: 'derived', originLabel: 'derivada: la tarjeta cita esta fuente', explanation: '', crossDomain: false, linkId: null },
  ],
  truncated: false,
  totalNodes: 3,
  ...over,
});
