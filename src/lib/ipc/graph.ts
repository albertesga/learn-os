import { z } from 'zod';
import { call } from './core';

export const nodeKindSchema = z.enum(['card', 'topic', 'source']);
export type NodeKind = z.infer<typeof nodeKindSchema>;
export const nodeRefSchema = z.object({ kind: nodeKindSchema, id: z.number().int() });
export type NodeRef = z.infer<typeof nodeRefSchema>;

export const RELATION_TYPES = [
  'related_to',
  'part_of',
  'influenced_by',
  'example_of',
  'opposite_of',
  'occurred_before',
  'caused_by',
  'derived_from',
  'used_in',
  'associated_with',
] as const;
export const relationTypeSchema = z.enum(RELATION_TYPES);
export type RelationType = z.infer<typeof relationTypeSchema>;

export const RELATION_LABELS: Record<RelationType, string> = {
  related_to: 'Relacionado con',
  part_of: 'Parte de',
  influenced_by: 'Influido por',
  example_of: 'Ejemplo de',
  opposite_of: 'Opuesto a',
  occurred_before: 'Ocurrió antes que',
  caused_by: 'Causado por',
  derived_from: 'Derivado de',
  used_in: 'Usado en',
  associated_with: 'Asociado con',
};

export const SYMMETRIC: readonly RelationType[] = ['related_to', 'opposite_of', 'associated_with'];
export const NODE_KIND_LABELS: Record<NodeKind, string> = { card: 'Tarjeta', topic: 'Tema', source: 'Fuente' };

export const graphNodeSchema = z.object({
  kind: nodeKindSchema,
  id: z.number().int(),
  title: z.string(),
  domains: z.array(z.string()),
  subtype: z.string(),
  cardTypeKey: z.string().nullable(),
});
export type GraphNode = z.infer<typeof graphNodeSchema>;

export const graphEdgeSchema = z.object({
  key: z.string(),
  from: nodeRefSchema,
  to: nodeRefSchema,
  relationType: relationTypeSchema,
  label: z.string(),
  origin: z.enum(['manual', 'derived']),
  originLabel: z.string(),
  explanation: z.string(),
  crossDomain: z.boolean(),
  linkId: z.number().int().nullable(),
});
export type GraphEdge = z.infer<typeof graphEdgeSchema>;

export const graphSchema = z.object({
  nodes: z.array(graphNodeSchema),
  edges: z.array(graphEdgeSchema),
  truncated: z.boolean(),
  totalNodes: z.number().int(),
});
export type Graph = z.infer<typeof graphSchema>;

export interface GraphFilter {
  domainId?: string | null;
  cardTypeKey?: string | null;
  relationTypes?: RelationType[];
  origin?: 'manual' | 'derived' | null;
  crossDomainOnly?: boolean;
  includeIsolated?: boolean;
  center?: NodeRef | null;
  hops?: number | null;
  maxNodes?: number | null;
}

export interface LinkInput {
  from: NodeRef;
  to: NodeRef;
  relationType: RelationType;
  explanation: string;
}
export interface LinkUpdate {
  relationType: RelationType;
  explanation: string;
  reverse?: boolean;
}

const historySchema = z.array(
  z.object({
    id: z.number().int(),
    changeKind: z.string(),
    from: nodeRefSchema,
    to: nodeRefSchema,
    relationType: z.string(),
    explanation: z.string(),
    createdAt: z.string(),
  }),
);

export const getGraph = (filter: GraphFilter = {}) => call('get_graph', { filter }, graphSchema);
export const createGraphLink = (input: LinkInput) => call('create_graph_link', { input }, z.number().int());
export const updateGraphLink = (id: number, input: LinkUpdate) => call('update_graph_link', { id, input }, z.null());
export const removeGraphLink = (id: number) => call('remove_graph_link', { id }, z.null());
export const getGraphLinkHistory = (id: number) => call('get_graph_link_history', { id }, historySchema);
