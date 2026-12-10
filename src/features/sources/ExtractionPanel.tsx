import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Plus, Sparkles, Undo2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/field';
import { IpcError } from '@/lib/ipc/core';
import type { ItemInput } from '@/lib/ipc/knowledge';
import type { LearningDomain } from '@/lib/ipc/profile';
import {
  addManualCandidate,
  approveCandidate,
  generateCandidates,
  listCandidates,
  prepareCardFromCandidate,
  setCandidateRejected,
  type Candidate,
  type SourceDetail,
} from '@/lib/ipc/sources';
import { CardEditor } from '@/features/knowledge/CardEditor';
import { KNOWLEDGE_KEY, useCardTypes } from '@/features/knowledge/useKnowledge';
import { SOURCES_KEY } from './useSources';

const issuesOf = (e: unknown) =>
  e instanceof IpcError ? Object.fromEntries(e.issues.map((i) => [i.path, i.message])) : ({} as Record<string, string>);

/**
 * Card proposals from a source. Proposals only carry text the user already wrote in the source;
 * no card is created until the user approves it in the card editor.
 */
export function ExtractionPanel({ detail, domains, onOpenItem }: { detail: SourceDetail; domains: LearningDomain[]; onOpenItem?: (id: number) => void }) {
  const sourceId = detail.source.id;
  const qc = useQueryClient();
  const key = [...SOURCES_KEY, 'candidates', sourceId];
  const list = useQuery({ queryKey: key, queryFn: () => listCandidates(sourceId) });
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: key });
    void qc.invalidateQueries({ queryKey: [...SOURCES_KEY, 'detail', sourceId] });
    void qc.invalidateQueries({ queryKey: KNOWLEDGE_KEY });
  };
  const generate = useMutation({ mutationFn: () => generateCandidates(sourceId), onSuccess: refresh });
  const reject = useMutation({ mutationFn: ({ id, rejected }: { id: number; rejected: boolean }) => setCandidateRejected(id, rejected), onSuccess: refresh });
  const [approving, setApproving] = useState<Candidate | null>(null);

  if (approving)
    return (
      <ApproveCandidate
        candidate={approving}
        domains={domains}
        onDone={() => {
          setApproving(null);
          refresh();
        }}
      />
    );

  const items = list.data ?? [];
  const pending = items.filter((c) => c.status === 'pending');
  const approved = items.filter((c) => c.status === 'approved');
  const rejected = items.filter((c) => c.status === 'rejected');
  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">
        Las propuestas salen de los conceptos principales, las citas y las marcas con etiqueta de esta fuente, sin añadir nada que no hayas escrito. Ninguna tarjeta se crea hasta que la apruebes.
      </p>
      <Button onClick={() => generate.mutate()} disabled={generate.isPending}>
        <Sparkles /> Proponer tarjetas
      </Button>
      {generate.data && generate.data.missing.length > 0 && (
        <div role="status" className="rounded-md border bg-muted px-3 py-2 text-sm">
          <p>No hay nada que proponer todavía:</p>
          <ul className="list-disc pl-5">
            {generate.data.missing.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}
      {generate.data && generate.data.missing.length === 0 && (
        <p role="status" className="text-sm text-muted-foreground">
          {generate.data.created === 0 ? 'No hay propuestas nuevas.' : `${generate.data.created} propuesta(s) nueva(s).`}
        </p>
      )}
      {(reject.error ?? generate.error) && <p role="alert" className="text-sm text-destructive">{(reject.error ?? generate.error)!.message}</p>}

      <section aria-label="Propuestas pendientes" className="space-y-2">
        <h2 className="font-semibold">Pendientes ({pending.length})</h2>
        {pending.map((c) => (
          <CandidateRow key={c.id} c={c}>
            <Button size="sm" onClick={() => setApproving(c)} aria-label={`Aprobar «${c.title}»`}>
              <Check /> Aprobar
            </Button>
            <Button size="sm" variant="ghost" onClick={() => reject.mutate({ id: c.id, rejected: true })} aria-label={`Descartar «${c.title}»`}>
              <X /> Descartar
            </Button>
          </CandidateRow>
        ))}
      </section>
      <ManualCandidate detail={detail} onAdded={refresh} />
      {approved.length > 0 && (
        <section aria-label="Propuestas aprobadas" className="space-y-2">
          <h2 className="font-semibold">Aprobadas ({approved.length})</h2>
          {approved.map((c) => (
            <CandidateRow key={c.id} c={c}>
              {c.itemId != null && (
                <Button size="sm" variant="outline" onClick={() => onOpenItem?.(c.itemId!)}>
                  Ver tarjeta
                </Button>
              )}
            </CandidateRow>
          ))}
        </section>
      )}
      {rejected.length > 0 && (
        <section aria-label="Propuestas descartadas" className="space-y-2">
          <h2 className="font-semibold">Descartadas ({rejected.length})</h2>
          {rejected.map((c) => (
            <CandidateRow key={c.id} c={c}>
              <Button size="sm" variant="ghost" onClick={() => reject.mutate({ id: c.id, rejected: false })} aria-label={`Recuperar «${c.title}»`}>
                <Undo2 /> Recuperar
              </Button>
            </CandidateRow>
          ))}
        </section>
      )}
    </div>
  );
}

function CandidateRow({ c, children }: { c: Candidate; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-2 rounded-md border p-3 text-sm">
      <div>
        <p className="font-medium">{c.title}</p>
        <p className="text-xs text-muted-foreground">Origen: {c.originLabel}</p>
        {c.body && <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{c.body}</p>}
      </div>
      <div className="flex shrink-0 gap-1">{children}</div>
    </div>
  );
}

function ManualCandidate({ detail, onAdded }: { detail: SourceDetail; onAdded: () => void }) {
  const [title, setTitle] = useState('');
  const [origin, setOrigin] = useState('');
  const add = useMutation({
    mutationFn: () => {
      const [k, id] = origin.split(':');
      return addManualCandidate({
        sourceId: detail.source.id,
        title,
        excerptId: k === 'e' ? Number(id) : null,
        timestampId: k === 't' ? Number(id) : null,
      });
    },
    onSuccess: () => {
      setTitle('');
      setOrigin('');
      onAdded();
    },
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    add.mutate();
  };
  return (
    <form onSubmit={submit} className="space-y-3 rounded-md border p-3" noValidate>
      <h2 className="text-sm font-medium">Propuesta manual</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Título de la propuesta" error={issuesOf(add.error).title}>
          {(id) => <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} />}
        </Field>
        <Field label="Origen en la fuente (opcional)">
          {(id) => (
            <Select id={id} value={origin} onChange={(e) => setOrigin(e.target.value)}>
              <option value="">Sin origen concreto</option>
              {detail.excerpts
                .filter((x) => !x.archivedAt)
                .map((x) => (
                  <option key={`e${x.id}`} value={`e:${x.id}`}>
                    Cita: «{x.text.slice(0, 60)}»
                  </option>
                ))}
              {detail.timestamps
                .filter((x) => !x.archivedAt)
                .map((x) => (
                  <option key={`t${x.id}`} value={`t:${x.id}`}>
                    Marca {x.display} {x.label}
                  </option>
                ))}
            </Select>
          )}
        </Field>
      </div>
      {add.error && !issuesOf(add.error).title && <p role="alert" className="text-sm text-destructive">{add.error.message}</p>}
      <Button type="submit" size="sm" variant="outline" disabled={add.isPending}>
        <Plus /> Añadir propuesta
      </Button>
    </form>
  );
}

export function ApproveCandidate({ candidate, domains, onDone }: { candidate: Candidate; domains: LearningDomain[]; onDone: () => void }) {
  // A candidate from a video session suggests a domain and a card type (a convention); the user can change both.
  const [domainId, setDomainId] = useState(candidate.suggestedDomainId ?? '');
  const [pickedType, setTypeId] = useState('');
  const [prepared, setPrepared] = useState<ItemInput | null>(null);
  const [prepError, setPrepError] = useState('');
  const types = useCardTypes(domainId || null);
  const approve = useMutation({ mutationFn: (input: ItemInput) => approveCandidate(candidate.id, input), onSuccess: onDone });
  const available = (types.data ?? []).filter((t) => !t.archived && (t.domainId === null || t.domainId === domainId));
  const suggested = domainId === candidate.suggestedDomainId ? available.find((t) => t.key === candidate.suggestedTypeKey) : undefined;
  const typeId = pickedType || (suggested ? String(suggested.id) : '');

  const prepare = async () => {
    setPrepError('');
    try {
      setPrepared(await prepareCardFromCandidate(candidate.id, domainId, Number(typeId)));
    } catch (e) {
      setPrepError(e instanceof Error ? e.message : 'No se pudo preparar la tarjeta');
    }
  };

  if (!prepared)
    return (
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Aprobar «{candidate.title}»</h2>
        <p className="text-sm text-muted-foreground">Elige dominio y tipo. Después revisarás la tarjeta en el editor antes de crearla.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Dominio" error={prepError || undefined}>
            {(id) => (
              <Select id={id} value={domainId} onChange={(e) => (setDomainId(e.target.value), setTypeId(''))}>
                <option value="">Elige un dominio…</option>
                {domains.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Tipo de tarjeta">
            {(id) => (
              <Select id={id} value={typeId} disabled={!domainId} onChange={(e) => setTypeId(e.target.value)}>
                <option value="">Elige un tipo…</option>
                {available.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        <div className="flex gap-2">
          <Button disabled={!domainId || !typeId} onClick={() => void prepare()}>
            Abrir editor
          </Button>
          <Button variant="ghost" onClick={onDone}>
            Cancelar
          </Button>
        </div>
      </section>
    );

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">Revisar tarjeta propuesta</h2>
      {approve.error && <p role="alert" className="text-sm text-destructive">{approve.error.message}</p>}
      <CardEditor
        initial={prepared}
        domains={domains}
        errors={issuesOf(approve.error)}
        submitting={approve.isPending}
        submitLabel="Aprobar y crear tarjeta"
        onSubmit={(input) => approve.mutate(input)}
        onCancel={onDone}
      />
    </section>
  );
}
