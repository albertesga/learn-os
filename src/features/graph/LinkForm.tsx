import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { listSources } from '@/lib/ipc/knowledge';
import { listTopics, searchKnowledge } from '@/lib/ipc/organization';
import { IpcError } from '@/lib/ipc/core';
import {
  NODE_KIND_LABELS,
  RELATION_LABELS,
  RELATION_TYPES,
  SYMMETRIC,
  type GraphEdge,
  type NodeKind,
  type NodeRef,
  type RelationType,
} from '@/lib/ipc/graph';
import { useCreateLink, useLinkHistory, useUpdateLink } from './useGraph';

const errorText = (e: unknown) =>
  e instanceof IpcError && e.issues.length > 0 ? e.issues.map((i) => i.message).join(' ') : e instanceof Error ? e.message : 'Error';

interface Props {
  /** Node the relation starts from (create) or the manual edge being edited. */
  origin: { ref: NodeRef; title: string };
  edit?: GraphEdge;
  onDone: () => void;
}

/** Create or edit a MANUAL relation. Derived relations are read-only and never reach this form. */
export function LinkForm({ origin, edit, onDone }: Props) {
  const [type, setType] = useState<RelationType>(edit?.relationType ?? 'related_to');
  const [explanation, setExplanation] = useState(edit?.explanation ?? '');
  const [reverse, setReverse] = useState(false);
  const [kind, setKind] = useState<NodeKind>('card');
  const [query, setQuery] = useState('');
  const [target, setTarget] = useState<{ ref: NodeRef; title: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const create = useCreateLink();
  const update = useUpdateLink();
  const history = useLinkHistory(edit?.linkId ?? null);

  const candidates = useQuery({
    queryKey: ['graph', 'candidates', kind, query],
    enabled: !edit,
    queryFn: async (): Promise<{ ref: NodeRef; title: string }[]> => {
      if (kind === 'card') {
        const r = await searchKnowledge({ text: query, limit: 8 });
        return r.items.map((i) => ({ ref: { kind: 'card' as const, id: i.id }, title: i.title }));
      }
      if (kind === 'source') {
        return (await listSources(query, 8)).map((s) => ({ ref: { kind: 'source' as const, id: s.id }, title: s.title }));
      }
      const q = query.trim().toLowerCase();
      return (await listTopics())
        .filter((t) => !q || t.name.toLowerCase().includes(q))
        .slice(0, 8)
        .map((t) => ({ ref: { kind: 'topic' as const, id: t.id }, title: t.name }));
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const opts = { onSuccess: onDone, onError: (err: unknown) => setError(errorText(err)) };
    if (edit?.linkId != null) {
      update.mutate({ id: edit.linkId, input: { relationType: type, explanation, reverse } }, opts);
    } else if (target) {
      create.mutate({ from: origin.ref, to: target.ref, relationType: type, explanation }, opts);
    } else {
      setError('Elige el nodo con el que relacionar.');
    }
  };

  return (
    <Card className="space-y-3">
      <CardTitle>{edit ? 'Editar relación' : `Nueva relación desde «${origin.title}»`}</CardTitle>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Tipo de relación">
          {(id) => (
            <Select id={id} value={type} onChange={(e) => setType(e.target.value as RelationType)}>
              {RELATION_TYPES.map((t) => (
                <option key={t} value={t}>{RELATION_LABELS[t]}</option>
              ))}
            </Select>
          )}
        </Field>
        {edit && !SYMMETRIC.includes(type) && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={reverse} onChange={(e) => setReverse(e.target.checked)} /> Invertir dirección
          </label>
        )}
        {!edit && (
          <div className="space-y-2">
            <div className="flex gap-2">
              <Select aria-label="Tipo de nodo" value={kind} onChange={(e) => { setKind(e.target.value as NodeKind); setTarget(null); }} className="w-36">
                {(Object.keys(NODE_KIND_LABELS) as NodeKind[]).map((k) => (
                  <option key={k} value={k}>{NODE_KIND_LABELS[k]}</option>
                ))}
              </Select>
              <Input aria-label="Buscar nodo" placeholder="Buscar…" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <ul className="max-h-40 space-y-1 overflow-auto text-sm">
              {candidates.data?.filter((c) => !(c.ref.kind === origin.ref.kind && c.ref.id === origin.ref.id)).map((c) => (
                <li key={`${c.ref.kind}:${c.ref.id}`}>
                  <button type="button" aria-pressed={target?.ref.id === c.ref.id} onClick={() => setTarget(c)} className={`w-full rounded px-2 py-1 text-left hover:bg-muted ${target?.ref.id === c.ref.id ? 'bg-muted font-medium' : ''}`}>
                    {c.title}
                  </button>
                </li>
              ))}
            </ul>
            {target && <p className="text-sm">Se relaciona con: <strong>{target.title}</strong></p>}
          </div>
        )}
        <Field label="Explicación (opcional)" hint="Por qué se conectan; hasta 1000 caracteres.">
          {(id) => <Textarea id={id} value={explanation} maxLength={1000} onChange={(e) => setExplanation(e.target.value)} />}
        </Field>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex gap-2">
          <Button type="submit">Guardar</Button>
          <Button type="button" variant="outline" onClick={onDone}>Cancelar</Button>
        </div>
      </form>
      {edit && history.data && history.data.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm underline">Historial ({history.data.length})</summary>
          <ul className="mt-1 space-y-1 text-xs text-muted-foreground">
            {history.data.map((h) => (
              <li key={h.id}>{h.createdAt.slice(0, 10)} · {h.changeKind} · {h.relationType}{h.explanation ? ` · «${h.explanation}»` : ''}</li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  );
}
