import { FileUp } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { currentSegmentIndex } from '@/lib/domain/video';
import { IpcError } from '@/lib/ipc/core';
import { ATTACHMENT_ORIGIN_LABELS, attachmentOriginSchema, type AttachmentOrigin } from '@/lib/ipc/sources';
import { pickTranscriptFile, type Segment, type Transcript } from '@/lib/ipc/transcripts';
import { useAddTranscript, useExcerptFromSegments, useTranscripts } from './useTranscripts';
import type { PlayerContext } from './VideoPlayerView';

const issuesOf = (e: unknown) =>
  e instanceof IpcError ? Object.fromEntries(e.issues.map((i) => [i.path, i.message])) : ({} as Record<string, string>);

/** Transcript of the video: paste or import, follow the playback, select excerpts for cards. */
export function TranscriptPanel({ player, position, seekTo }: PlayerContext) {
  const sourceId = player.source.id;
  const q = useTranscripts(sourceId);
  const [chosen, setChosen] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  if (q.isPending) return <p className="text-sm text-muted-foreground">Cargando transcripción…</p>;
  if (q.isError) return <p role="alert" className="text-sm text-destructive">{q.error.message}</p>;
  const list = q.data;
  const active = list.find((t) => t.attachmentId === chosen) ?? list[list.length - 1] ?? null;
  return (
    <section aria-label="Transcripción" className="space-y-3 rounded-md border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">Transcripción</h2>
        <div className="flex items-center gap-2">
          {list.length > 1 && (
            <Select aria-label="Transcripción activa" className="w-56" value={active?.attachmentId ?? ''} onChange={(e) => setChosen(Number(e.target.value))}>
              {list.map((t) => (
                <option key={t.attachmentId} value={t.attachmentId}>
                  {t.title || `Transcripción ${t.attachmentId}`}
                </option>
              ))}
            </Select>
          )}
          {active && !adding && (
            <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
              Añadir otra
            </Button>
          )}
        </div>
      </div>
      {!active && !adding && (
        <div className="space-y-2 text-sm">
          <p>Sin transcripción. Pega una o importa un archivo .srt, .vtt o .txt: la app no la descarga ni la genera.</p>
          <Button size="sm" onClick={() => setAdding(true)}>
            Añadir transcripción
          </Button>
        </div>
      )}
      {adding && <AddTranscript sourceId={sourceId} onDone={() => setAdding(false)} />}
      {active && <Segments key={active.attachmentId} sourceId={sourceId} transcript={active} position={position} seekTo={seekTo} />}
    </section>
  );
}

function AddTranscript({ sourceId, onDone }: { sourceId: number; onDone: () => void }) {
  const add = useAddTranscript(sourceId);
  const [body, setBody] = useState('');
  const [title, setTitle] = useState('');
  const [origin, setOrigin] = useState<AttachmentOrigin>('user_provided');
  const [originUrl, setOriginUrl] = useState('');
  const [pickError, setPickError] = useState<string | null>(null);
  const errors = issuesOf(add.error);
  const lineIssue = (add.error instanceof IpcError ? add.error.issues : []).filter((i) => i.path.startsWith('line'));

  const pick = () => {
    setPickError(null);
    pickTranscriptFile()
      .then((f) => {
        if (!f) return;
        setBody(f.text);
        setTitle((t) => t || f.fileName);
      })
      .catch((e: unknown) => setPickError(e instanceof Error ? e.message : 'No se pudo importar el archivo'));
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    add.mutate({ title, body, origin, originUrl }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="space-y-3 rounded-md border p-3" aria-label="Añadir transcripción" noValidate>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={pick}>
          <FileUp /> Importar archivo…
        </Button>
        {pickError && <p role="alert" className="text-xs text-destructive">{pickError}</p>}
      </div>
      <Field
        label="Texto de la transcripción"
        hint="Pega texto con marcas como [0:05] Ana: Hola, o importa un .srt o .vtt. Si una línea no tiene marca, queda sin tiempo."
        error={errors.body}
      >
        {(id, d) => <Textarea id={id} aria-describedby={d} className="min-h-32" value={body} onChange={(e) => setBody(e.target.value)} />}
      </Field>
      {lineIssue.length > 0 && (
        <ul role="alert" className="text-xs text-destructive">
          {lineIssue.map((i) => (
            <li key={i.path}>
              {i.path}: {i.message}
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Título">{(id) => <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
        <Field label="Origen del texto">
          {(id) => (
            <Select id={id} value={origin} onChange={(e) => setOrigin(attachmentOriginSchema.parse(e.target.value))}>
              {Object.entries(ATTACHMENT_ORIGIN_LABELS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {origin !== 'user_provided' && (
          <Field label="URL de origen" error={errors.originUrl}>
            {(id) => <Input id={id} type="url" value={originUrl} onChange={(e) => setOriginUrl(e.target.value)} />}
          </Field>
        )}
      </div>
      {add.error && !errors.body && !errors.originUrl && lineIssue.length === 0 && (
        <p role="alert" className="text-sm text-destructive">{add.error.message}</p>
      )}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={add.isPending}>
          Guardar transcripción
        </Button>
        <Button variant="ghost" size="sm" onClick={onDone}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}

function Segments({ sourceId, transcript, position, seekTo }: { sourceId: number; transcript: Transcript; position: number; seekTo: (s: number) => void }) {
  const excerpt = useExcerptFromSegments(sourceId);
  const [selected, setSelected] = useState<number[]>([]);
  const [created, setCreated] = useState<string | null>(null);
  const current = currentSegmentIndex(
    transcript.segments.map((s) => s.startSeconds),
    position,
  );
  const toggle = (o: number) => setSelected((s) => (s.includes(o) ? s.filter((x) => x !== o) : [...s, o].sort((a, b) => a - b)));
  const create = () => {
    setCreated(null);
    excerpt.mutate(
      { attachmentId: transcript.attachmentId, ordinals: selected },
      {
        onSuccess: (r) => {
          setSelected([]);
          setCreated(r.candidate.title);
        },
      },
    );
  };

  const shownGaps = new Set<number>();
  const rows: React.ReactNode[] = [];
  transcript.segments.forEach((seg: Segment, i) => {
    const gap = transcript.gaps.find((g) => g.toSeconds === seg.startSeconds && !shownGaps.has(g.fromSeconds));
    if (gap) {
      shownGaps.add(gap.fromSeconds);
      rows.push(
        <li key={`gap-${gap.fromSeconds}`} className="px-2 py-1 text-xs italic text-muted-foreground">
          {gap.label}
        </li>,
      );
    }
    rows.push(
      <li
        key={seg.id}
        aria-current={i === current ? 'true' : undefined}
        className="flex items-start gap-2 rounded-md px-2 py-1 text-sm aria-[current=true]:bg-muted"
      >
        <input type="checkbox" aria-label={`Seleccionar segmento ${seg.ordinal + 1}`} checked={selected.includes(seg.ordinal)} onChange={() => toggle(seg.ordinal)} className="mt-1" />
        {seg.startSeconds != null ? (
          <button type="button" className="font-mono text-xs underline" onClick={() => seekTo(seg.startSeconds!)} aria-label={`Ir a ${seg.startDisplay}`}>
            {seg.startDisplay}
          </button>
        ) : (
          <span className="font-mono text-xs text-muted-foreground" title="Sin tiempo">
            --:--
          </span>
        )}
        <span>
          {seg.speaker && <strong>{seg.speaker}: </strong>}
          {seg.text}
          {seg.section && <span className="ml-2 text-xs text-muted-foreground">· {seg.section}</span>}
        </span>
      </li>,
    );
  });

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">
        Origen: {ATTACHMENT_ORIGIN_LABELS[transcript.origin]}
        {transcript.originUrl ? ` (${transcript.originUrl})` : ''} · {transcript.segments.length} segmentos
      </p>
      {transcript.segments.length === 0 ? (
        <p className="text-sm text-muted-foreground">Este texto no se pudo dividir en segmentos.</p>
      ) : (
        <ul aria-label="Segmentos de la transcripción" className="max-h-80 space-y-0.5 overflow-y-auto">
          {rows}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" disabled={selected.length === 0 || excerpt.isPending} onClick={create}>
          Crear propuesta de tarjeta
        </Button>
        <span className="text-xs text-muted-foreground">Selecciona segmentos contiguos; la tarjeta solo se crea cuando la apruebes.</span>
      </div>
      {excerpt.error && <p role="alert" className="text-sm text-destructive">{excerpt.error.message}</p>}
      {created && (
        <p role="status" className="rounded-md border bg-muted px-3 py-2 text-sm">
          Propuesta creada: «{created}». Apruébala en la ficha de la fuente, pestaña «Extraer tarjetas».
        </p>
      )}
    </div>
  );
}
