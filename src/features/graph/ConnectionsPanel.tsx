import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { GraphEdge } from '@/lib/ipc/graph';
import { LinkForm } from './LinkForm';
import { connections } from './graphView';
import { useGraph, useRemoveLink } from './useGraph';

/** Relations of one card (manual and derived) and the form to add or edit manual ones. */
export function ConnectionsPanel({ itemId, title }: { itemId: number; title: string }) {
  const ref = { kind: 'card' as const, id: itemId };
  const graph = useGraph({ center: ref, hops: 1 });
  const remove = useRemoveLink();
  const [form, setForm] = useState<{ edit?: GraphEdge } | null>(null);
  if (graph.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (graph.isError) return <p role="alert" className="text-destructive">{graph.error.message}</p>;
  const list = connections(graph.data, ref);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">Relaciones manuales y derivadas de datos existentes (tema, fuentes, vínculos).</p>
        <Button size="sm" variant="outline" onClick={() => setForm({})}>Nueva relación</Button>
      </div>
      {list.length === 0 && <p className="text-sm text-muted-foreground">Esta tarjeta aún no tiene relaciones.</p>}
      <ul className="space-y-2 text-sm">
        {list.map(({ edge, other, outgoing }) => (
          <li key={edge.key} className="rounded-md border p-3">
            <p>
              {outgoing ? edge.label : 'Inversa de «' + edge.label + '»'}: <strong>{other?.title ?? '?'}</strong>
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
      {form && <LinkForm key={form.edit?.key ?? 'new'} origin={{ ref, title }} edit={form.edit} onDone={() => setForm(null)} />}
    </div>
  );
}
