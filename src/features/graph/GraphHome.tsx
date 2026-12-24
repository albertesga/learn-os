import { SlidersHorizontal } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Field, Select } from '@/components/ui/field';
import { TopicPicker } from '@/features/knowledge/TopicPicker';
import { useCardTypes } from '@/features/knowledge/useKnowledge';
import { useTopics } from '@/features/knowledge/useOrganization';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { useStarterPath } from '@/features/starter/useStarter';
import { RELATION_LABELS, RELATION_TYPES, type GraphEdge, type GraphFilter, type NodeRef, type RelationType } from '@/lib/ipc/graph';
import { GraphCanvas } from './GraphCanvas';
import { LinkForm } from './LinkForm';
import { connections, edgeSentence, nodeKey, startingTopic } from './graphView';
import { useGraph, useRemoveLink } from './useGraph';

type View = 'graph' | 'list';
/** Above this the labels of the whole map cannot be read, so it opens on one topic (a convention of the product). */
const READABLE = 80;

/** Knowledge graph: only manual relations and relations derived from existing data (marked as such). */
export function GraphHome({ onOpenItem }: { onOpenItem?: (id: number) => void }) {
  const profile = useLearningProfile();
  const [domainId, setDomainId] = useState('');
  const [typeKey, setTypeKey] = useState('');
  const [relation, setRelation] = useState<RelationType | ''>('');
  const [origin, setOrigin] = useState<'' | 'manual' | 'derived'>('');
  const [cross, setCross] = useState(false);
  const [isolated, setIsolated] = useState(false);
  // `auto`: the whole map, or one topic when it is too big to read.
  const [chosen, setChosen] = useState<NodeRef | null | 'auto'>('auto');
  const [hops, setHops] = useState(2);
  const [showFilters, setShowFilters] = useState(false);
  const [view, setView] = useState<View>('graph');
  const [selected, setSelected] = useState<string | null>(null);
  const [form, setForm] = useState<{ edit?: GraphEdge } | null>(null);
  const types = useCardTypes(domainId || null);
  const remove = useRemoveLink();

  const filterOf = (center: NodeRef | null): GraphFilter => ({
    domainId: domainId || null,
    cardTypeKey: typeKey || null,
    relationTypes: relation ? [relation] : [],
    origin: origin || null,
    crossDomainOnly: cross,
    includeIsolated: isolated,
    center,
    hops: center ? hops : null,
  });
  const path = useStarterPath();
  const topics = useTopics();
  const whole = useGraph(filterOf(null), chosen === 'auto');
  const tooBig = chosen === 'auto' && !!whole.data && (whole.data.truncated || whole.data.totalNodes > READABLE);
  const first = tooBig && !path.isPending && !topics.isPending ? startingTopic(path.data, topics.data ?? [], domainId || undefined) : null;
  const center: NodeRef | null = chosen === 'auto' ? (first === null ? null : { kind: 'topic', id: first }) : chosen;
  const graph = useGraph(filterOf(center));
  const waiting = tooBig && (path.isPending || topics.isPending);
  const setCenter = (c: NodeRef | null, n: number) => {
    setChosen(c);
    setHops(n);
    setSelected(null);
  };
  const active = [typeKey, relation, origin, cross, isolated].filter(Boolean).length;
  const domains = useMemo(() => (profile.data?.catalog ?? []).map((d) => d.id), [profile.data]);
  const domainName = (id: string) => profile.data?.catalog.find((d) => d.id === id)?.name ?? id;
  const g = graph.data;
  const sel = g?.nodes.find((n) => nodeKey(n) === selected) ?? null;

  return (
    <div className="space-y-4">
      <header>
        <h1 className="page-title">Mapa de conexiones</h1>
        <p className="mt-2 text-muted-foreground">Cómo se unen tus tarjetas por tema, por fuente y por las relaciones que creas tú.</p>
      </header>
      <div className="flex flex-wrap items-center gap-2">
        <Select aria-label="Dominio" className="w-44" value={domainId} onChange={(e) => { setDomainId(e.target.value); setTypeKey(''); setChosen('auto'); setHops(2); }}>
          <option value="">Todos los dominios</option>
          {profile.data?.catalog.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </Select>
        <TopicPicker domainId={domainId || null} allLabel="Todos los temas" value={center?.kind === 'topic' ? center.id : null} onChange={(id) => setCenter(id === null ? null : { kind: 'topic', id }, 2)} />
        <Button variant="outline" size="sm" aria-expanded={showFilters} onClick={() => setShowFilters((v) => !v)}>
          <SlidersHorizontal /> Filtrar{active ? ` (${active})` : ''}
        </Button>
        <div className="ml-auto flex gap-1" role="group" aria-label="Vista">
          <Button size="sm" variant={view === 'graph' ? 'default' : 'outline'} aria-pressed={view === 'graph'} onClick={() => setView('graph')}>Mapa</Button>
          <Button size="sm" variant={view === 'list' ? 'default' : 'outline'} aria-pressed={view === 'list'} onClick={() => setView('list')}>Lista</Button>
        </div>
      </div>
      {showFilters && (
        <div className="grid gap-4 rounded-2xl bg-muted p-5 sm:grid-cols-3">
          <Field label="Tipo de tarjeta">
            {(id) => (
              <Select id={id} value={typeKey} onChange={(e) => setTypeKey(e.target.value)}>
                <option value="">Todos</option>
                {types.data?.map((t) => <option key={t.id} value={t.key}>{t.label}</option>)}
              </Select>
            )}
          </Field>
          <Field label="Tipo de relación">
            {(id) => (
              <Select id={id} value={relation} onChange={(e) => setRelation(e.target.value as RelationType | '')}>
                <option value="">Todas</option>
                {RELATION_TYPES.map((t) => <option key={t} value={t}>{RELATION_LABELS[t]}</option>)}
              </Select>
            )}
          </Field>
          <Field label="Origen">
            {(id) => (
              <Select id={id} value={origin} onChange={(e) => setOrigin(e.target.value as '' | 'manual' | 'derived')}>
                <option value="">Manual y derivada</option>
                <option value="manual">Solo manual</option>
                <option value="derived">Solo derivada</option>
              </Select>
            )}
          </Field>
          <label className="flex items-center gap-2"><input type="checkbox" checked={cross} onChange={(e) => setCross(e.target.checked)} /> Solo entre dominios</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={isolated} onChange={(e) => setIsolated(e.target.checked)} disabled={!!center} /> Incluir tarjetas sin relaciones</label>
        </div>
      )}
      {center && !graph.isPending && (
        <div className="flex flex-wrap items-center gap-3">
          <p>
            Alrededor de <strong>{g?.nodes.find((n) => nodeKey(n) === nodeKey(center))?.title ?? '…'}</strong>
          </p>
          <Select aria-label="Saltos" className="w-32" value={hops} onChange={(e) => setHops(Number(e.target.value))}>
            {[1, 2, 3].map((h) => <option key={h} value={h}>{h} {h === 1 ? 'salto' : 'saltos'}</option>)}
          </Select>
          <Button size="sm" variant="ghost" onClick={() => setCenter(null, 2)}>Ver todo</Button>
        </div>
      )}
      {(graph.isPending || waiting) && <p className="text-muted-foreground">Cargando…</p>}
      {graph.isError && <p role="alert" className="text-destructive">{graph.error.message}</p>}
      {g?.truncated && !waiting && (
        <Card>
          <CardTitle>No cabe todo a la vez ({g.totalNodes} elementos)</CardTitle>
          <CardDescription>Elige un tema arriba para ver sus tarjetas y fuentes, o acota con los filtros.</CardDescription>
        </Card>
      )}
      {g && !g.truncated && g.nodes.length === 0 && (
        <Card>
          <CardTitle>No hay relaciones que mostrar</CardTitle>
          <CardDescription>Relaciona dos tarjetas desde su ficha o desde aquí cuando selecciones un nodo.</CardDescription>
        </Card>
      )}
      {g && !g.truncated && g.nodes.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
          <div>
            {view === 'graph' ? (
              <GraphCanvas graph={g} domains={domains} selected={selected} onSelect={setSelected} />
            ) : (
              <ul aria-label="Relaciones" className="space-y-1 text-sm">
                {g.edges.map((e) => (
                  <li key={e.key} className="rounded border bg-card p-2">
                    <button type="button" className="text-left underline-offset-2 hover:underline" onClick={() => setSelected(nodeKey(e.from))}>
                      {edgeSentence(g, e)}
                    </button>
                    <span className="ml-2 text-xs text-muted-foreground">
                      {e.origin === 'manual' ? 'manual' : e.originLabel}{e.crossDomain ? ' · entre dominios' : ''}
                    </span>
                    {e.explanation && <p className="text-xs text-muted-foreground">{e.explanation}</p>}
                  </li>
                ))}
                {g.nodes.filter((n) => !g.edges.some((e) => nodeKey(e.from) === nodeKey(n) || nodeKey(e.to) === nodeKey(n))).map((n) => (
                  <li key={nodeKey(n)} className="rounded border bg-card p-2 text-muted-foreground">{n.title} (sin relaciones)</li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-sm text-muted-foreground">
              Círculo, tarjeta. Rectángulo, tema. Rombo, fuente. La línea discontinua sale de tus datos (tema o fuente citada) y no se edita aquí; la continua la creaste tú; la gruesa une dominios distintos.
            </p>
          </div>
          <aside aria-label="Detalle del nodo" className="space-y-3">
            {!sel && <p className="text-sm text-muted-foreground">Pulsa un elemento del mapa para ver con qué se une.</p>}
            {sel && (
              <Card className="space-y-3">
                <div>
                  <CardTitle>{sel.title}</CardTitle>
                  <CardDescription>
                    {sel.subtype}{sel.domains.length > 0 && ` · ${sel.domains.map(domainName).join(', ')}`}
                  </CardDescription>
                </div>
                <div className="flex flex-wrap gap-1">
                  <Button size="sm" variant="outline" onClick={() => { setChosen({ kind: sel.kind, id: sel.id }); setHops(1); }}>Centrar vecindad</Button>
                  <Button size="sm" variant="outline" onClick={() => setForm({})}>Nueva relación</Button>
                  {sel.kind === 'card' && onOpenItem && <Button size="sm" variant="ghost" onClick={() => onOpenItem(sel.id)}>Abrir tarjeta</Button>}
                </div>
                <ul className="space-y-2 text-sm">
                  {connections(g, sel).map(({ edge, other, outgoing }) => (
                    <li key={edge.key} className="rounded border p-2">
                      <p>
                        {outgoing ? edge.label : `${RELATION_LABELS[edge.relationType]} (inversa)`}: <strong>{other?.title ?? '?'}</strong>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {edge.origin === 'manual' ? 'Manual' : edge.originLabel}{edge.crossDomain ? ' · entre dominios' : ''}
                      </p>
                      {edge.explanation && <p className="text-xs">{edge.explanation}</p>}
                      {edge.origin === 'manual' && (
                        <div className="mt-1 flex gap-1">
                          <Button size="sm" variant="ghost" onClick={() => setForm({ edit: edge })}>Editar</Button>
                          <Button size="sm" variant="ghost" onClick={() => edge.linkId != null && remove.mutate(edge.linkId)}>Quitar</Button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            {sel && form && (
              <LinkForm key={form.edit?.key ?? 'new'} origin={{ ref: { kind: sel.kind, id: sel.id }, title: sel.title }} edit={form.edit} onDone={() => setForm(null)} />
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
