import { BookOpenText, Plus, Video } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/field';
import { IpcError } from '@/lib/ipc/core';
import { SOURCE_KIND_LABELS, sourceKindSchema, type SourceKind } from '@/lib/ipc/knowledge';
import { emptyLearningSource, learningSourceInputSchema, MEDIA_KIND_LABELS, type LearningSource, type SourceDetail } from '@/lib/ipc/sources';
import { useDebounced } from '@/features/knowledge/useDebounced';
import { toVideoInput } from '@/lib/ipc/video';
import { useCreateVideoSource, useUpdateVideoSource, useVideoPlayer } from '@/features/video/useVideo';
import { TranscriptPanel } from '@/features/video/TranscriptPanel';
import { VideoPlayerView } from '@/features/video/VideoPlayerView';
import { SourceDetailView } from './SourceDetailView';
import { SourceForm } from './SourceForm';
import { useCreateSource, useLearningSource, useLearningSources, useUpdateSource } from './useSources';

type View = { kind: 'list' } | { kind: 'new' } | { kind: 'detail'; id: number } | { kind: 'edit'; id: number } | { kind: 'watch'; id: number };

interface Props {
  onOpenItem?: (id: number) => void;
  /** Optional card-extraction panel for a source (added by the extraction feature). */
  renderExtraction?: (detail: SourceDetail) => ReactNode;
  initialSourceId?: number | null;
}

const issuesOf = (e: unknown) =>
  e instanceof IpcError ? Object.fromEntries(e.issues.map((i) => [i.path, i.message])) : ({} as Record<string, string>);

export function SourcesHome({ onOpenItem, renderExtraction, initialSourceId }: Props) {
  const [view, setView] = useState<View>(initialSourceId ? { kind: 'detail', id: initialSourceId } : { kind: 'list' });
  switch (view.kind) {
    case 'new':
      return <NewSource onDone={(id) => setView({ kind: 'detail', id })} onCancel={() => setView({ kind: 'list' })} />;
    case 'edit':
      return <EditSource id={view.id} onDone={() => setView({ kind: 'detail', id: view.id })} />;
    case 'watch':
      return (
        <VideoPlayerView
          sourceId={view.id}
          onBack={() => setView({ kind: 'detail', id: view.id })}
          onEdit={() => setView({ kind: 'edit', id: view.id })}
          extras={TranscriptPanel}
        />
      );
    case 'detail':
      return (
        <DetailLoader
          id={view.id}
          onBack={() => setView({ kind: 'list' })}
          onEdit={() => setView({ kind: 'edit', id: view.id })}
          onWatch={() => setView({ kind: 'watch', id: view.id })}
          onOpenItem={onOpenItem}
          renderExtraction={renderExtraction}
        />
      );
    default:
      return <SourceList onOpen={(id) => setView({ kind: 'detail', id })} onNew={() => setView({ kind: 'new' })} />;
  }
}

function SourceList({ onOpen, onNew }: { onOpen: (id: number) => void; onNew: () => void }) {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<SourceKind | ''>('');
  const [archived, setArchived] = useState(false);
  const q = useDebounced(query, 200);
  const list = useLearningSources({ query: q || undefined, kind: kind || null, includeArchived: archived });
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Fuentes</h1>
        <Button onClick={onNew}>
          <Plus /> Nueva fuente
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">Libros, artículos y vídeos de los que aprendes. Una fuente puede alimentar muchas tarjetas.</p>
      <div className="flex flex-wrap gap-2">
        <Input aria-label="Buscar fuentes" placeholder="Buscar por título, autor o URL" className="max-w-xs" value={query} onChange={(e) => setQuery(e.target.value)} />
        <Select aria-label="Filtrar por tipo" className="w-40" value={kind} onChange={(e) => setKind(e.target.value ? sourceKindSchema.parse(e.target.value) : '')}>
          <option value="">Todos los tipos</option>
          {Object.entries(SOURCE_KIND_LABELS).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </Select>
        <label className="flex items-center gap-1.5 text-sm">
          <input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} /> Incluir archivadas
        </label>
      </div>
      {list.isError && <p role="alert" className="text-destructive">{list.error.message}</p>}
      {list.data?.length === 0 && <p className="text-sm text-muted-foreground">Aún no hay fuentes.</p>}
      <ul className="space-y-2" aria-label="Fuentes">
        {list.data?.map((s) => (
          <li key={s.id}>
            <button type="button" onClick={() => onOpen(s.id)} className="flex w-full items-start gap-3 rounded-md border bg-card p-3 text-left hover:bg-muted">
              {s.kind === 'video' ? <Video aria-hidden className="mt-0.5 size-4" /> : <BookOpenText aria-hidden className="mt-0.5 size-4" />}
              <span>
                <span className="font-medium">{s.title}</span>
                <span className="block text-xs text-muted-foreground">
                  {SOURCE_KIND_LABELS[s.kind]}
                  {s.mediaKind ? ` · ${MEDIA_KIND_LABELS[s.mediaKind]}` : ''}
                  {s.author ? ` · ${s.author}` : ''} · {s.cardCount} tarjetas · {s.excerptCount} citas
                  {s.kind === 'video' ? ` · ${s.timestampCount} marcas` : ''}
                  {s.archivedAt ? ' · Archivada' : ''}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function NewSource({ onDone, onCancel }: { onDone: (id: number) => void; onCancel: () => void }) {
  const create = useCreateSource();
  const createVideo = useCreateVideoSource();
  const error = create.error ?? createVideo.error;
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Nueva fuente</h1>
      {error && <p role="alert" className="text-sm text-destructive">{error.message}</p>}
      <SourceForm
        initial={emptyLearningSource()}
        errors={issuesOf(error)}
        submitting={create.isPending || createVideo.isPending}
        submitLabel="Crear fuente"
        onSubmit={(input, video) =>
          video
            ? createVideo.mutate({ input, video }, { onSuccess: (p) => onDone(p.source.id) })
            : create.mutate(input, { onSuccess: (d) => onDone(d.source.id) })
        }
        onCancel={onCancel}
      />
    </section>
  );
}

/** Editable part of a stored source (Zod drops the server-only fields). */
const toInput = (s: LearningSource) => learningSourceInputSchema.parse(s);

function EditSource({ id, onDone }: { id: number; onDone: () => void }) {
  const detail = useLearningSource(id);
  const update = useUpdateSource();
  const updateVideo = useUpdateVideoSource();
  const isVideo = detail.data?.source.kind === 'video';
  const player = useVideoPlayer(isVideo ? id : null);
  if (detail.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (detail.isError) return <p role="alert" className="text-destructive">{detail.error.message}</p>;
  if (isVideo && player.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  const input = toInput(detail.data.source);
  const error = update.error ?? updateVideo.error;
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Editar «{detail.data.source.title}»</h1>
      {error && <p role="alert" className="text-sm text-destructive">{error.message}</p>}
      <SourceForm
        initial={input}
        initialVideo={player.data ? toVideoInput(player.data.video) : undefined}
        errors={issuesOf(error)}
        submitting={update.isPending || updateVideo.isPending}
        submitLabel="Guardar cambios"
        onSubmit={(next, video) =>
          video
            ? updateVideo.mutate({ id, input: next, video }, { onSuccess: onDone })
            : update.mutate({ id, input: next }, { onSuccess: onDone })
        }
        onCancel={onDone}
      />
    </section>
  );
}

function DetailLoader({
  id,
  onBack,
  onEdit,
  onWatch,
  onOpenItem,
  renderExtraction,
}: {
  id: number;
  onBack: () => void;
  onEdit: () => void;
  onWatch: () => void;
  onOpenItem?: (id: number) => void;
  renderExtraction?: (d: SourceDetail) => ReactNode;
}) {
  const detail = useLearningSource(id);
  if (detail.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (detail.isError) return <p role="alert" className="text-destructive">{detail.error.message}</p>;
  return (
    <SourceDetailView
      detail={detail.data}
      onBack={onBack}
      onEdit={onEdit}
      onWatch={onWatch}
      onOpenItem={onOpenItem}
      extraction={renderExtraction?.(detail.data)}
    />
  );
}
