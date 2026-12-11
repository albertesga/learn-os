import { Archive, ArchiveRestore, ArrowLeft, Pencil, Star, Timer } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { IpcError } from '@/lib/ipc/core';
import {
  APPLICATION_KIND_LABELS,
  applicationKindSchema,
  SOURCE_KIND_LABELS,
  STATUS_LABELS,
  type ItemDetail,
  type KnowledgeStatus,
  type RetrievalOutcome,
} from '@/lib/ipc/knowledge';
import { cn } from '@/lib/utils';
import { formatDate, formatHistoricalDate, formatTimestamp, REGISTER_LABELS, todayIso, type HistoricalDateValue } from './format';
import {
  useArchiveItem,
  useChangeStatus,
  useItemVersion,
  useItemVersions,
  useRecordApplication,
  useRecordEvidence,
  useRestoreVersion,
  useStatusHistory,
} from './useKnowledge';
import { flattenTree } from './tree';
import { useImportRecord } from './useImport';
import { useCollections, useSetFavorite, useTopics } from './useOrganization';
import { MemoryPanel } from '@/features/review/MemoryPanel';
import { ConnectionsPanel } from '@/features/graph/ConnectionsPanel';
import { PromptsPanel } from './PromptsPanel';

const TABS = ['Contenido', 'Preguntas', 'Memoria', 'Procedencia', 'Conexiones', 'Evidencia y aplicaciones', 'Historial'] as const;
type Tab = (typeof TABS)[number];

const errorText = (e: unknown) =>
  e instanceof IpcError && e.issues.length > 0 ? [e.message, ...e.issues.map((i) => i.message)] : [e instanceof Error ? e.message : 'Error'];

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-wrap text-sm">{children}</dd>
    </div>
  );
}

function renderValue(kind: string, value: unknown): ReactNode {
  if (value === null || value === undefined || value === '') return null;
  if (kind === 'historical_date') return formatHistoricalDate(value as HistoricalDateValue);
  if (Array.isArray(value)) return value.length ? <ul className="list-disc pl-5">{value.map((v, i) => <li key={i}>{String(v)}</li>)}</ul> : null;
  if (kind === 'choice') return REGISTER_LABELS[String(value)] ?? String(value);
  return String(value);
}

export function CardDetail({
  item,
  domainName,
  onBack,
  onEdit,
  onStartFocus,
}: {
  item: ItemDetail;
  domainName: string;
  onBack: () => void;
  onEdit: () => void;
  /** Starts a Focus session from this card. */
  onStartFocus?: () => void;
}) {
  const [tab, setTab] = useState<Tab>('Contenido');
  const archive = useArchiveItem();
  const favorite = useSetFavorite();
  const topics = useTopics();
  const collections = useCollections();
  const c = item.content;
  const topicPaths = flattenTree(topics.data ?? []).filter((t) => c.topicIds.includes(t.id)).map((t) => t.path);
  const collectionPaths = flattenTree(collections.data ?? []).filter((t) => c.collectionIds.includes(t.id)).map((t) => t.path);
  return (
    <article className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft /> Biblioteca
        </Button>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            aria-pressed={item.isFavorite}
            onClick={() => favorite.mutate({ id: item.id, favorite: !item.isFavorite })}
          >
            <Star className={cn(item.isFavorite && 'fill-accent text-accent')} />
            {item.isFavorite ? 'Favorita' : 'Marcar favorita'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => archive.mutate({ id: item.id, archived: !item.archivedAt })}>
            {item.archivedAt ? <ArchiveRestore /> : <Archive />}
            {item.archivedAt ? 'Desarchivar' : 'Archivar'}
          </Button>
          {onStartFocus && (
            <Button variant="outline" size="sm" onClick={onStartFocus} disabled={!!item.archivedAt}>
              <Timer /> Sesión Focus
            </Button>
          )}
          <Button size="sm" onClick={onEdit} disabled={!!item.archivedAt}>
            <Pencil /> Editar
          </Button>
        </div>
      </div>
      <header className="space-y-1">
        <p className="text-sm text-muted-foreground">
          {domainName} · {item.cardType.label} · versión {item.currentVersion}
          {item.archivedAt ? ' · archivada' : ''}
          {item.capturedFrom ? ` · Creada desde captura (${formatDate(item.capturedFrom.createdAt)})` : ''}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">{c.title}</h1>
        {c.shortDefinition && <p className="text-muted-foreground">{c.shortDefinition}</p>}
        {c.tags.length > 0 && (
          <p className="flex flex-wrap gap-1 pt-1">
            {c.tags.map((t) => (
              <span key={t} className="rounded-full bg-muted px-2 py-0.5 text-xs">
                {t}
              </span>
            ))}
          </p>
        )}
        {(topicPaths.length > 0 || collectionPaths.length > 0) && (
          <p className="text-xs text-muted-foreground">
            {topicPaths.length > 0 && <>Temas: {topicPaths.join(' · ')}</>}
            {topicPaths.length > 0 && collectionPaths.length > 0 && ' — '}
            {collectionPaths.length > 0 && <>Colecciones: {collectionPaths.join(' · ')}</>}
          </p>
        )}
      </header>

      <StatusPanel item={item} />

      <div role="tablist" aria-label="Secciones de la tarjeta" className="flex flex-wrap gap-1 border-b">
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            type="button"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn('-mb-px border-b-2 px-3 py-2 text-sm', tab === t ? 'border-primary font-medium' : 'border-transparent text-muted-foreground')}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Contenido' && (
        <dl className="space-y-4">
          {item.cardType.fields.map((f) => {
            const v = renderValue(f.kind, c.typeFields[f.key]);
            return v ? (
              <Row key={f.key} label={f.archived ? `${f.label} (campo retirado)` : f.label}>
                {v}
              </Row>
            ) : null;
          })}
          {c.explanation && <Row label="Explicación">{c.explanation}</Row>}
          {c.ownExplanation && <Row label="Con mis palabras">{c.ownExplanation}</Row>}
          {c.context && <Row label="Contexto">{c.context}</Row>}
          {c.examples.length > 0 && (
            <Row label="Ejemplos">
              <ul className="space-y-1">
                {c.examples.map((e) => (
                  <li key={e.id}>
                    <span className="text-xs text-muted-foreground">{e.kind === 'counterexample' ? 'Contraejemplo: ' : e.kind === 'own' ? 'Propio: ' : ''}</span>
                    {e.text}
                    {e.translation && <span className="text-muted-foreground"> — {e.translation}</span>}
                  </li>
                ))}
              </ul>
            </Row>
          )}
          {c.questions.length > 0 && (
            <Row label="Preguntas y tareas">
              <ul className="space-y-1">
                {c.questions.map((q) => (
                  <li key={q.id}>
                    {q.kind === 'practice_task' ? 'Tarea: ' : ''}
                    {q.prompt}
                  </li>
                ))}
              </ul>
            </Row>
          )}
          {(c.relatedConcepts.length > 0 || item.related.length > 0) && (
            <Row label="Conceptos relacionados">{[...item.related.map((r) => r.title), ...c.relatedConcepts].join(' · ')}</Row>
          )}
          {c.notes && <Row label="Notas">{c.notes}</Row>}
          {c.personalExample && <Row label="Ejemplo personal">{c.personalExample}</Row>}
          {c.realWorldApplication && <Row label="Aplicación real">{c.realWorldApplication}</Row>}
          {c.writingApplication && <Row label="En escritura">{c.writingApplication}</Row>}
          {c.speakingApplication && <Row label="En conversación">{c.speakingApplication}</Row>}
          {c.relatedSkills.length > 0 && <Row label="Habilidades relacionadas">{c.relatedSkills.join(' · ')}</Row>}
          <Row label="Aprendizaje">
            Dificultad {c.difficulty ?? '—'} · Confianza {c.confidence ?? '—'} · Último repaso{' '}
            {item.lastReviewedAt ? formatDate(item.lastReviewedAt) : '—'} · Próximo repaso {c.nextReviewAt ? formatDate(c.nextReviewAt) : '—'}
          </Row>
        </dl>
      )}

      {tab === 'Procedencia' &&
        (item.citations.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin referencias. Añádelas desde «Editar».</p>
        ) : (
          <ul className="space-y-3">
            {item.citations.map((cit) => (
              <li key={cit.id} className="rounded-md border p-3 text-sm">
                <p className="font-medium">
                  {SOURCE_KIND_LABELS[cit.source.kind]}: {cit.source.title}
                  {cit.source.author && ` — ${cit.source.author}`}
                </p>
                <p className="text-muted-foreground">
                  {[cit.page && `p. ${cit.page}`, cit.timestampSeconds != null && formatTimestamp(cit.timestampSeconds), cit.capturedAt && `capturado ${formatDate(cit.capturedAt)}`]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {cit.source.url && <p className="break-all text-xs">{cit.source.url}</p>}
                {cit.excerpt && <blockquote className="mt-2 border-l-2 pl-3 italic">{cit.excerpt}</blockquote>}
                {cit.source.reliabilityNotes && <p className="mt-1 text-xs">Fiabilidad: {cit.source.reliabilityNotes}</p>}
              </li>
            ))}
          </ul>
        ))}

      {tab === 'Preguntas' && <PromptsPanel itemId={item.id} />}
      {tab === 'Memoria' && <MemoryPanel itemId={item.id} />}
      {tab === 'Conexiones' && <ConnectionsPanel itemId={item.id} title={c.title} />}
      {tab === 'Evidencia y aplicaciones' && <EvidencePanel item={item} />}
      {tab === 'Historial' && <HistoryPanel item={item} />}
    </article>
  );
}

function StatusPanel({ item }: { item: ItemDetail }) {
  const change = useChangeStatus();
  const [target, setTarget] = useState<KnowledgeStatus | ''>('');
  const [reason, setReason] = useState('');
  const option = item.statusOptions.find((o) => o.status === target);
  const currentIndex = item.statusOptions.findIndex((o) => o.status === item.status);
  const targetIndex = item.statusOptions.findIndex((o) => o.status === target);
  const goingDown = target !== '' && targetIndex < currentIndex;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!target) return;
    change.mutate({ id: item.id, to: target, reason }, { onSuccess: () => { setTarget(''); setReason(''); } });
  };

  return (
    <section aria-label="Estado" className="rounded-lg border bg-card p-4">
      <p className="text-sm">
        Estado: <strong>{STATUS_LABELS[item.status]}</strong>
      </p>
      <p className="mt-1 text-xs text-muted-foreground">El estado resume la evidencia que has registrado; no certifica que lo hayas aprendido.</p>
      <form onSubmit={submit} className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Field label="Cambiar a">
          {(id) => (
            <Select id={id} value={target} onChange={(e) => setTarget(e.target.value as KnowledgeStatus | '')}>
              <option value="">—</option>
              {item.statusOptions
                .filter((o) => o.status !== item.status)
                .map((o) => (
                  <option key={o.status} value={o.status}>
                    {o.label}
                    {!o.allowed && item.statusOptions.indexOf(o) > currentIndex ? ' (falta evidencia)' : ''}
                  </option>
                ))}
            </Select>
          )}
        </Field>
        {goingDown ? (
          <Field label="Motivo">{(id) => <Input id={id} value={reason} onChange={(e) => setReason(e.target.value)} />}</Field>
        ) : (
          <div />
        )}
        <Button type="submit" disabled={!target || change.isPending || (!goingDown && option?.allowed === false)}>
          Aplicar
        </Button>
      </form>
      {option && !goingDown && option.missing.length > 0 && (
        <div className="mt-3 text-sm">
          <p className="font-medium">Para «{option.label}» falta:</p>
          <ul className="list-disc pl-5 text-muted-foreground">
            {option.missing.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
          {target === 'consolidated' || target === 'consolidating' ? (
            <p className="mt-1 text-xs text-muted-foreground">
              Umbrales configurables del producto, basados en el principio de recuperación espaciada; no son cifras científicas.
            </p>
          ) : null}
        </div>
      )}
      {change.isError && (
        <ul role="alert" className="mt-2 text-sm text-destructive">
          {errorText(change.error).map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

const OUTCOME_LABELS: Record<RetrievalOutcome, string> = { success: 'Acertado', partial: 'Parcial', fail: 'Fallido' };

function EvidencePanel({ item }: { item: ItemDetail }) {
  const evidence = useRecordEvidence();
  const application = useRecordApplication();
  const [evKind, setEvKind] = useState<'retrieval' | 'practice'>('retrieval');
  const [outcome, setOutcome] = useState<RetrievalOutcome>('success');
  const [evDate, setEvDate] = useState(todayIso());
  const [evNotes, setEvNotes] = useState('');
  const [appKind, setAppKind] = useState<'personal' | 'real_world' | 'writing' | 'speaking' | 'other'>('speaking');
  const [appDesc, setAppDesc] = useState('');
  const [appDate, setAppDate] = useState(todayIso());

  const addEvidence = (e: FormEvent) => {
    e.preventDefault();
    evidence.mutate(
      { itemId: item.id, kind: evKind, outcome: evKind === 'retrieval' ? outcome : null, notes: evNotes, occurredAt: `${evDate}T12:00:00Z` },
      { onSuccess: () => setEvNotes('') },
    );
  };
  const addApplication = (e: FormEvent) => {
    e.preventDefault();
    application.mutate({ itemId: item.id, kind: appKind, description: appDesc, occurredOn: appDate }, { onSuccess: () => setAppDesc('') });
  };

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="font-semibold">Práctica y recuperación</h2>
        <p className="text-xs text-muted-foreground">Recupera de memoria antes de mirar la tarjeta. Los registros no se pueden borrar.</p>
        <form onSubmit={addEvidence} className="grid gap-3 sm:grid-cols-4 sm:items-end">
          <Field label="Tipo">
            {(id) => (
              <Select id={id} value={evKind} onChange={(e) => setEvKind(e.target.value as 'retrieval' | 'practice')}>
                <option value="retrieval">Recuperación de memoria</option>
                <option value="practice">Práctica</option>
              </Select>
            )}
          </Field>
          {evKind === 'retrieval' ? (
            <Field label="Resultado">
              {(id) => (
                <Select id={id} value={outcome} onChange={(e) => setOutcome(e.target.value as RetrievalOutcome)}>
                  {Object.entries(OUTCOME_LABELS).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          ) : (
            <div />
          )}
          <Field label="Fecha">{(id) => <Input id={id} type="date" value={evDate} onChange={(e) => setEvDate(e.target.value)} />}</Field>
          <Button type="submit" disabled={evidence.isPending}>
            Registrar
          </Button>
          <div className="sm:col-span-4">
            <Field label="Notas de la evidencia">{(id) => <Input id={id} value={evNotes} onChange={(e) => setEvNotes(e.target.value)} />}</Field>
          </div>
        </form>
        {evidence.isError && <p role="alert" className="text-sm text-destructive">{errorText(evidence.error).join(' ')}</p>}
        <ul className="space-y-1 text-sm">
          {item.evidence.map((ev) => (
            <li key={ev.id} className={cn(ev.corrected && 'text-muted-foreground line-through')}>
              {formatDate(ev.occurredAt)} · {ev.kind === 'retrieval' ? `Recuperación ${OUTCOME_LABELS[ev.outcome ?? 'success'].toLowerCase()}` : 'Práctica'}
              {ev.notes && ` — ${ev.notes}`}
              {ev.correctsId && ' (corrección)'}
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">Aplicaciones</h2>
        <form onSubmit={addApplication} className="grid gap-3 sm:grid-cols-[12rem_1fr_10rem_auto] sm:items-end">
          <Field label="Ámbito">
            {(id) => (
              <Select id={id} value={appKind} onChange={(e) => setAppKind(applicationKindSchema.parse(e.target.value))}>
                {Object.entries(APPLICATION_KIND_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Qué hiciste">{(id) => <Textarea id={id} className="min-h-9" value={appDesc} onChange={(e) => setAppDesc(e.target.value)} />}</Field>
          <Field label="Fecha de la aplicación">{(id) => <Input id={id} type="date" value={appDate} onChange={(e) => setAppDate(e.target.value)} />}</Field>
          <Button type="submit" disabled={application.isPending || !appDesc.trim()}>
            Registrar aplicación
          </Button>
        </form>
        {application.isError && <p role="alert" className="text-sm text-destructive">{errorText(application.error).join(' ')}</p>}
        <ul className="space-y-1 text-sm">
          {item.applications.map((a) => (
            <li key={a.id} className={cn(a.corrected && 'text-muted-foreground line-through')}>
              {a.occurredOn} · {APPLICATION_KIND_LABELS[a.kind]} — {a.description}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** Where an imported version came from, with access to the original record. */
function ImportOrigin({ recordId }: { recordId: number }) {
  const record = useImportRecord(recordId);
  const [open, setOpen] = useState(false);
  if (!record.data) return null;
  const r = record.data;
  return (
    <div className="rounded-md bg-muted p-2 text-xs">
      <p>
        Importada de «{r.fileName}» ({r.format}, {r.position}) el {formatDate(r.importedAt)}.
      </p>
      <button type="button" className="underline" onClick={() => setOpen((o) => !o)}>
        {open ? 'Ocultar registro original' : 'Ver registro original'}
      </button>
      {open && <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap">{r.rawText}</pre>}
    </div>
  );
}

function HistoryPanel({ item }: { item: ItemDetail }) {
  const versions = useItemVersions(item.id);
  const statuses = useStatusHistory(item.id);
  const [selected, setSelected] = useState<number | null>(null);
  const snapshot = useItemVersion(item.id, selected);
  const restore = useRestoreVersion();
  const KIND: Record<string, string> = { create: 'Creación', edit: 'Edición', restore: 'Restauración', import: 'Importación' };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <section className="space-y-2">
        <h2 className="font-semibold">Versiones</h2>
        <ul className="space-y-1 text-sm">
          {(versions.data ?? []).map((v) => (
            <li key={v.versionNo}>
              <button type="button" className="underline-offset-2 hover:underline" onClick={() => setSelected(v.versionNo)}>
                v{v.versionNo} · {KIND[v.changeKind] ?? v.changeKind} · {formatDate(v.createdAt)}
              </button>
            </li>
          ))}
        </ul>
        {snapshot.data && (
          <div className="space-y-2 rounded-md border p-3 text-sm">
            <p className="font-medium">
              Versión {snapshot.data.versionNo}: {snapshot.data.payload.content.title}
            </p>
            {snapshot.data.payload.content.shortDefinition && <p>{snapshot.data.payload.content.shortDefinition}</p>}
            {snapshot.data.payload.content.ownExplanation && <p className="text-muted-foreground">{snapshot.data.payload.content.ownExplanation}</p>}
            <p className="text-xs text-muted-foreground">
              {snapshot.data.payload.content.examples.length} ejemplos · {snapshot.data.payload.citations.length} referencias
            </p>
            {snapshot.data.payload.importRecordId != null && <ImportOrigin recordId={snapshot.data.payload.importRecordId} />}
            {snapshot.data.versionNo !== item.currentVersion && (
              <Button
                size="sm"
                variant="outline"
                disabled={restore.isPending || !!item.archivedAt}
                onClick={() => restore.mutate({ id: item.id, versionNo: snapshot.data.versionNo, expectedVersion: item.currentVersion })}
              >
                Restaurar esta versión
              </Button>
            )}
            {restore.isError && <p role="alert" className="text-destructive">{errorText(restore.error).join(' ')}</p>}
          </div>
        )}
      </section>
      <section className="space-y-2">
        <h2 className="font-semibold">Cambios de estado</h2>
        <ul className="space-y-1 text-sm">
          {(statuses.data ?? []).map((s) => (
            <li key={s.id}>
              {formatDate(s.createdAt)} · {s.fromStatus ? `${STATUS_LABELS[s.fromStatus as KnowledgeStatus] ?? s.fromStatus} → ` : ''}
              {STATUS_LABELS[s.toStatus as KnowledgeStatus] ?? s.toStatus}
              {s.reason && ` — ${s.reason}`}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
