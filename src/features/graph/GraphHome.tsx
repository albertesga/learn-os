import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Field, Select } from '@/components/ui/field';
import { useCardTypes } from '@/features/knowledge/useKnowledge';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { RELATION_LABELS, RELATION_TYPES, type GraphEdge, type GraphFilter, type NodeRef, type RelationType } from '@/lib/ipc/graph';
import { GraphCanvas } from './GraphCanvas';
import { LinkForm } from './LinkForm';
import { connections, edgeSentence, nodeKey } from './graphView';
import { useGraph, useRemoveLink } from './useGraph';

type View = 'graph' | 'list';

/** Knowledge graph: only manual relations and relations derived from existing data (marked as such). */
export function GraphHome({ onOpenItem }: { onOpenItem?: (id: number) => void }) {
  const profile = useLearningProfile();
  const [domainId, setDomainId] = useState('');
  const [typeKey, setTypeKey] = useState('');
  const [relation, setRelation] = useState<RelationType | ''>('');
  const [origin, setOrigin] = useState<'' | 'manual' | 'derived'>('');
  const [cross, setCross] = useState(false);
  const [isolated, setIsolated] = useState(false);
  const [center, setCenter] = useState<NodeRef | null>(null);
  const [hops, setHops] = useState(1);
  const [view, setView] = useState<View>('graph');
  const [selected, setSelected] = useState<string | null>(null);
  const [form, setForm] = useState<{ edit?: GraphEdge } | null>(null);
  const types = useCardTypes(domainId || null);
  const remove = useRemoveLink();

  const filter: GraphFilter = {
    domainId: domainId || null,
    cardTypeKey: typeKey || null,
    relationTypes: relation ? [relation] : [],
    origin: origin || null,
    crossDomainOnly: cross,
    includeIsolated: isolated,
    center,
    hops: center ? hops : null,
  };
  const graph = useGraph(filter);
  const domains = useMemo(() => (profile.data?.catalog ?? []).map((d) => d.id), [profile.data]);
  const domainName = (id: string) => profile.data?.catalog.find((d) => d.id === id)?.name ?? id;
  const g = graph.data;
  const sel = g?.nodes.find((n) => nodeKey(n) === selected) ?? null;

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-6">
      <header>
        <h1 className="text-xl font-semibold">Grafo de conocimiento</h1>
        <p className="text-sm text-muted-foreground">
          Solo ves relaciones que creaste tú o que se derivan de datos que ya existen (tema, fuente citada, vínculo «relacionada»). Las derivadas van con línea discontinua y no se editan aquí.
        </p>
      </header>
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Dominio">
          {(id) => (
            <Select id={id} value={domainId} onChange={(e) => { setDomainId(e.target.value); setTypeKey(''); }}>
              <option value="">Todos</option>
              {profile.data?.catalog.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </Select>
          )}
        </Field>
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
        <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" checked={cross} onChange={(e) => setCross(e.target.checked)} /> Solo entre dominios</label>
        <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" checked={isolated} onChange={(e) => setIsolated(e.target.checked)} disabled={!!center} /> Incluir tarjetas sin relaciones</label>
        <div className="ml-auto flex gap-1" role="group" aria-label="Vista">
          <Button size="sm" variant={view === 'graph' ? 'default' : 'outline'} aria-pressed={view === 'graph'} onClick={() => setView('graph')}>Grafo</Button>
          <Button size="sm" variant={view === 'list' ? 'default' : 'outline'} aria-pressed={view === 'list'} onClick={() => setView('list')}>Lista</Button>
        </div>
      </div>
      {center && (
        <div className="flex items-center gap-3 rounded-md bg-muted p-2 text-sm">
          Vecindad de «{g?.nodes.find((n) => nodeKey(n) === nodeKey(center))?.title ?? '…'}»
          <Select aria-label="Saltos" className="w-28" value={hops} onChange={(e) => setHops(Number(e.target.value))}>
            {[1, 2, 3].map((h) => <option key={h} value={h}>{h} {h === 1 ? 'salto' : 'saltos'}</option>)}
          </Select>
          <Button size="sm" variant="outline" onClick={() => setCenter(null)}>Ver todo</Button>
        </div>
      )}
      {graph.isPending && <p className="text-muted-foreground">Cargando…</p>}
      {graph.isError && <p role="alert" className="text-destructive">{graph.error.message}</p>}
      {g?.truncated && (
        <Card>
          <CardTitle>Demasiados nodos ({g.totalNodes})</CardTitle>
          <CardDescription>Para mantener el grafo legible, acota por dominio, tipo, relación o elige un nodo para ver su vecindad.</CardDescription>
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
            <p className="mt-2 text-xs text-muted-foreground">
              Forma: círculo = tarjeta, rectángulo = tema, rombo = fuente. Color = dominio. Línea discontinua = derivada; línea gruesa naranja = entre dominios.
            </p>
          </div>
          <aside aria-label="Detalle del nodo" className="space-y-3">
            {!sel && <p className="text-sm text-muted-foreground">Selecciona un nodo para ver sus relaciones.</p>}
            {sel && (
              <Card className="space-y-3">
                <div>
                  <CardTitle>{sel.title}</CardTitle>
                  <CardDescription>
                    {sel.subtype}{sel.domains.length > 0 && ` · ${sel.domains.map(domainName).join(', ')}`}
                  </CardDescription>
                </div>
                <div className="flex flex-wrap gap-1">
                  <Button size="sm" variant="outline" onClick={() => { setCenter({ kind: sel.kind, id: sel.id }); }}>Centrar vecindad</Button>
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
