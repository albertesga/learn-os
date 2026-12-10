import { Archive, ArchiveRestore, ArrowLeft, ExternalLink, Pencil, Play, Plus } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { Tabs } from '@/components/ui/tabs';
import { IpcError } from '@/lib/ipc/core';
import { SOURCE_KIND_LABELS } from '@/lib/ipc/knowledge';
import {
  ATTACHMENT_KIND_LABELS,
  ATTACHMENT_ORIGIN_LABELS,
  attachmentKindSchema,
  attachmentOriginSchema,
  MEDIA_KIND_LABELS,
  type AttachmentInput,
  type SourceDetail,
  type SourcePart,
} from '@/lib/ipc/sources';
import { formatDate, formatTimestamp } from '@/features/knowledge/format';
import { openVideoAt } from '@/lib/ipc/video';
import { useAddAttachment, useAddExcerpt, useAddTimestamp, useArchivePart, useArchiveSource, useOpenSource } from './useSources';

type Tab = 'data' | 'excerpts' | 'timestamps' | 'attachments' | 'cards' | 'extract';

interface Props {
  detail: SourceDetail;
  onBack: () => void;
  onEdit: () => void;
  /** Opens the video player (videos only). */
  onWatch?: () => void;
  onOpenItem?: (id: number) => void;
  /** Extra panel for card extraction (rendered in its own tab). */
  extraction?: ReactNode;
}

const issuesOf = (e: unknown) =>
  e instanceof IpcError ? Object.fromEntries(e.issues.map((i) => [i.path, i.message])) : ({} as Record<string, string>);

export function SourceDetailView({ detail, onBack, onEdit, onWatch, onOpenItem, extraction }: Props) {
  const s = detail.source;
  const isVideo = s.kind === 'video';
  const [tab, setTab] = useState<Tab>('data');
  const archive = useArchiveSource();
  const open = useOpenSource();
  const tabs: { id: Tab; label: string }[] = [
    { id: 'data', label: 'Datos' },
    { id: 'excerpts', label: `Citas (${detail.excerpts.filter((e) => !e.archivedAt).length})` },
    ...(isVideo ? [{ id: 'timestamps' as const, label: `Marcas (${detail.timestamps.filter((t) => !t.archivedAt).length})` }] : []),
    { id: 'attachments', label: 'Adjuntos' },
    { id: 'cards', label: `Tarjetas (${new Set(detail.linkedItems.filter((l) => !l.removedAt).map((l) => l.itemId)).size})` },
    ...(extraction ? [{ id: 'extract' as const, label: 'Extraer tarjetas' }] : []),
  ];

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft /> Fuentes
          </Button>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{s.title}</h1>
          <p className="text-sm text-muted-foreground">
            {SOURCE_KIND_LABELS[s.kind]}
            {isVideo && s.mediaKind ? ` · ${MEDIA_KIND_LABELS[s.mediaKind]}` : ''}
            {s.author ? ` · ${s.author}` : ''}
            {s.archivedAt ? ' · Archivada' : ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isVideo && onWatch && (
            <Button size="sm" onClick={onWatch}>
              <Play /> Ver vídeo
            </Button>
          )}
          {s.url && (
            <Button variant="outline" size="sm" onClick={() => open.mutate({ sourceId: s.id })}>
              <ExternalLink /> Abrir en el navegador
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={onEdit}>
            <Pencil /> Editar
          </Button>
          <Button variant="ghost" size="sm" onClick={() => archive.mutate({ id: s.id, archived: !s.archivedAt })}>
            {s.archivedAt ? <ArchiveRestore /> : <Archive />} {s.archivedAt ? 'Restaurar' : 'Archivar'}
          </Button>
        </div>
      </div>
      {open.data?.seekHint && (
        <p role="status" className="rounded-md border bg-muted px-3 py-2 text-sm">
          {open.data.seekHint}
        </p>
      )}
      {open.error && (
        <p role="alert" className="text-sm text-destructive">
          {open.error.message}
        </p>
      )}
      <Tabs label="Secciones de la fuente" tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'data' && <DataPanel detail={detail} />}
      {tab === 'excerpts' && <ExcerptsPanel detail={detail} />}
      {tab === 'timestamps' && <TimestampsPanel detail={detail} onOpen={(id) => open.mutate({ sourceId: s.id, timestampId: id })} />}
      {tab === 'attachments' && <AttachmentsPanel detail={detail} />}
      {tab === 'cards' && <CardsPanel detail={detail} onOpenItem={onOpenItem} />}
      {tab === 'extract' && extraction}
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  if (children === '' || children == null) return null;
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="whitespace-pre-wrap text-sm">{children}</dd>
    </div>
  );
}

function DataPanel({ detail }: { detail: SourceDetail }) {
  const s = detail.source;
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      <Row label="URL">{s.url}</Row>
      <Row label={s.kind === 'video' ? 'Canal o plataforma' : 'Editorial o medio'}>{s.publisher}</Row>
      <Row label="Fecha de publicación">{s.publishedOn}</Row>
      <Row label="Notas de fiabilidad">{s.reliabilityNotes}</Row>
      <div className="sm:col-span-2">
        <Row label="Resumen con tus palabras">{s.summary}</Row>
      </div>
      {s.mainConcepts.length > 0 && (
        <div className="sm:col-span-2">
          <Row label="Conceptos principales">
            <ul className="list-disc pl-5">
              {s.mainConcepts.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </Row>
        </div>
      )}
      <div className="sm:col-span-2">
        <Row label="Notas personales">{s.personalNotes}</Row>
      </div>
      <Row label="Creada">{formatDate(s.createdAt)}</Row>
    </dl>
  );
}

function ArchiveToggle({ part, id, archived, label }: { part: SourcePart; id: number; archived: boolean; label: string }) {
  const m = useArchivePart();
  return (
    <Button variant="ghost" size="sm" aria-label={`${archived ? 'Restaurar' : 'Archivar'} ${label}`} onClick={() => m.mutate({ part, id, archived: !archived })}>
      {archived ? <ArchiveRestore /> : <Archive />}
    </Button>
  );
}

function ExcerptsPanel({ detail }: { detail: SourceDetail }) {
  const add = useAddExcerpt();
  const [text, setText] = useState('');
  const [chapter, setChapter] = useState('');
  const [page, setPage] = useState('');
  const [notes, setNotes] = useState('');
  const errors = issuesOf(add.error);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    add.mutate(
      { sourceId: detail.source.id, input: { text, chapter, page, notes } },
      { onSuccess: () => [setText, setChapter, setPage, setNotes].forEach((f) => f('')) },
    );
  };
  return (
    <div className="space-y-4">
      {detail.excerpts.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aún no hay citas. Copia aquí las frases exactas que quieras conservar.</p>
      ) : (
        <ul className="space-y-2" aria-label="Citas">
          {detail.excerpts.map((x) => (
            <li key={x.id} className={`flex justify-between gap-2 rounded-md border p-3 text-sm ${x.archivedAt ? 'opacity-60' : ''}`}>
              <div>
                <blockquote className="italic">«{x.text}»</blockquote>
                <p className="mt-1 text-xs text-muted-foreground">
                  {[
                    x.startSeconds != null &&
                      `${formatTimestamp(x.startSeconds)}${x.endSeconds != null && x.endSeconds !== x.startSeconds ? `–${formatTimestamp(x.endSeconds)}` : ''}`,
                    x.chapter && (x.startSeconds != null ? x.chapter : `Cap. ${x.chapter}`),
                    x.page && `p. ${x.page}`,
                    x.notes,
                    x.archivedAt && 'Archivada',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {x.startSeconds != null && detail.source.url && (
                  <Button variant="ghost" size="sm" className="mt-1" onClick={() => void openVideoAt(detail.source.id, x.startSeconds!)}>
                    <ExternalLink /> Abrir en {formatTimestamp(x.startSeconds)}
                  </Button>
                )}
              </div>
              <ArchiveToggle part="excerpt" id={x.id} archived={!!x.archivedAt} label="cita" />
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={submit} className="space-y-3 rounded-md border p-3" noValidate>
        <h2 className="text-sm font-medium">Nueva cita literal</h2>
        <Field label="Cita exacta" hint="Solo el texto que aportes tú; no se podrá editar después" error={errors.text}>
          {(id, d) => <Textarea id={id} aria-describedby={d} value={text} onChange={(e) => setText(e.target.value)} />}
        </Field>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Capítulo">{(id) => <Input id={id} value={chapter} onChange={(e) => setChapter(e.target.value)} />}</Field>
          <Field label="Página">{(id) => <Input id={id} value={page} onChange={(e) => setPage(e.target.value)} />}</Field>
          <Field label="Nota">{(id) => <Input id={id} value={notes} onChange={(e) => setNotes(e.target.value)} />}</Field>
        </div>
        <Button type="submit" size="sm" disabled={add.isPending}>
          <Plus /> Guardar cita
        </Button>
      </form>
    </div>
  );
}

function TimestampsPanel({ detail, onOpen }: { detail: SourceDetail; onOpen: (id: number) => void }) {
  const add = useAddTimestamp();
  const [at, setAt] = useState('');
  const [label, setLabel] = useState('');
  const [notes, setNotes] = useState('');
  const errors = issuesOf(add.error);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    add.mutate({ sourceId: detail.source.id, input: { at, label, notes } }, { onSuccess: () => [setAt, setLabel, setNotes].forEach((f) => f('')) });
  };
  return (
    <div className="space-y-4">
      {!detail.supportsSeek && detail.source.url && (
        <p className="text-xs text-muted-foreground">Esta plataforma no admite abrir en un minuto concreto: se abrirá el vídeo y te indicaremos el minuto.</p>
      )}
      {detail.timestamps.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aún no hay marcas de tiempo.</p>
      ) : (
        <ul className="space-y-2" aria-label="Marcas de tiempo">
          {detail.timestamps.map((t) => (
            <li key={t.id} className={`flex items-start justify-between gap-2 rounded-md border p-3 text-sm ${t.archivedAt ? 'opacity-60' : ''}`}>
              <div>
                <p>
                  <span className="font-mono font-medium">{t.display}</span> {t.label}
                </p>
                {t.notes && <p className="text-muted-foreground">{t.notes}</p>}
              </div>
              <div className="flex gap-1">
                {detail.source.url && (
                  <Button variant="ghost" size="sm" aria-label={`Abrir en ${t.display}`} onClick={() => onOpen(t.id)}>
                    <ExternalLink />
                  </Button>
                )}
                <ArchiveToggle part="timestamp" id={t.id} archived={!!t.archivedAt} label={`marca ${t.display}`} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={submit} className="space-y-3 rounded-md border p-3" noValidate>
        <h2 className="text-sm font-medium">Nueva marca</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Minuto" hint="h:mm:ss, mm:ss o segundos" error={errors.at}>
            {(id, d) => <Input id={id} aria-describedby={d} value={at} onChange={(e) => setAt(e.target.value)} />}
          </Field>
          <Field label="Etiqueta" error={errors.label}>
            {(id) => <Input id={id} value={label} onChange={(e) => setLabel(e.target.value)} />}
          </Field>
          <Field label="Nota personal">{(id) => <Input id={id} value={notes} onChange={(e) => setNotes(e.target.value)} />}</Field>
        </div>
        <Button type="submit" size="sm" disabled={add.isPending}>
          <Plus /> Añadir marca
        </Button>
      </form>
    </div>
  );
}

const emptyAttachment = (): AttachmentInput => ({ kind: 'transcript', title: '', body: '', origin: 'user_provided', originUrl: '' });

function AttachmentsPanel({ detail }: { detail: SourceDetail }) {
  const add = useAddAttachment();
  const [draft, setDraft] = useState<AttachmentInput>(emptyAttachment);
  const errors = issuesOf(add.error);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    add.mutate({ sourceId: detail.source.id, input: draft }, { onSuccess: () => setDraft(emptyAttachment()) });
  };
  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        LEARN OS no descarga transcripciones ni vídeos. Pega una transcripción propia o de una fuente lícita e indica su origen.
      </p>
      {detail.missingTranscript && (
        <p role="status" className="rounded-md border bg-muted px-3 py-2 text-sm">
          Sin transcripción. Puedes pegar una abajo.
        </p>
      )}
      {detail.attachments.length > 0 && (
        <ul className="space-y-2" aria-label="Adjuntos">
          {detail.attachments.map((a) => (
            <li key={a.id} className={`rounded-md border p-3 text-sm ${a.archivedAt ? 'opacity-60' : ''}`}>
              <div className="flex justify-between gap-2">
                <p className="font-medium">
                  {ATTACHMENT_KIND_LABELS[a.kind]}
                  {a.title ? `: ${a.title}` : ''}
                  <span className="font-normal text-muted-foreground">
                    {' '}
                    · {ATTACHMENT_ORIGIN_LABELS[a.origin]}
                    {a.originUrl ? ` (${a.originUrl})` : ''} · {formatDate(a.createdAt)}
                  </span>
                </p>
                <ArchiveToggle part="attachment" id={a.id} archived={!!a.archivedAt} label="adjunto" />
              </div>
              <details className="mt-1">
                <summary className="cursor-pointer text-xs text-muted-foreground">Ver texto</summary>
                <p className="mt-1 max-h-64 overflow-auto whitespace-pre-wrap">{a.body}</p>
              </details>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={submit} className="space-y-3 rounded-md border p-3" noValidate>
        <h2 className="text-sm font-medium">Nuevo adjunto de texto</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Tipo de adjunto">
            {(id) => (
              <Select id={id} value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: attachmentKindSchema.parse(e.target.value) })}>
                {Object.entries(ATTACHMENT_KIND_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Origen">
            {(id) => (
              <Select id={id} value={draft.origin} onChange={(e) => setDraft({ ...draft, origin: attachmentOriginSchema.parse(e.target.value) })}>
                {Object.entries(ATTACHMENT_ORIGIN_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="URL del origen" error={errors.originUrl}>
            {(id) => <Input id={id} type="url" value={draft.originUrl} onChange={(e) => setDraft({ ...draft, originUrl: e.target.value })} />}
          </Field>
        </div>
        <Field label="Título del adjunto">{(id) => <Input id={id} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />}</Field>
        <Field label="Texto" error={errors.body}>
          {(id) => <Textarea id={id} className="min-h-32" value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />}
        </Field>
        <Button type="submit" size="sm" disabled={add.isPending}>
          <Plus /> Guardar adjunto
        </Button>
      </form>
    </div>
  );
}

function CardsPanel({ detail, onOpenItem }: { detail: SourceDetail; onOpenItem?: (id: number) => void }) {
  if (detail.linkedItems.length === 0)
    return <p className="text-sm text-muted-foreground">Ninguna tarjeta enlaza aún esta fuente.</p>;
  const excerptById = new Map(detail.excerpts.map((x) => [x.id, x]));
  return (
    <ul className="space-y-2" aria-label="Tarjetas enlazadas">
      {detail.linkedItems.map((l) => (
        <li key={l.citationId} className={`rounded-md border p-3 text-sm ${l.removedAt ? 'opacity-60' : ''}`}>
          <button type="button" className="font-medium hover:underline" onClick={() => onOpenItem?.(l.itemId)}>
            {l.title}
          </button>
          <span className="text-muted-foreground">
            {' '}
            · {l.cardTypeLabel}
            {l.timestampSeconds != null ? ` · ${formatTimestamp(l.timestampSeconds)}` : ''}
            {l.page ? ` · p. ${l.page}` : ''}
            {l.removedAt ? ' · Referencia retirada' : ''}
          </span>
          {l.excerptId != null && excerptById.get(l.excerptId) && (
            <p className="italic text-muted-foreground">«{excerptById.get(l.excerptId)!.text}»</p>
          )}
        </li>
      ))}
    </ul>
  );
}
