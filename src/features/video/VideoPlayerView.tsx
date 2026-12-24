import { ArrowLeft, ChevronDown, ExternalLink, FastForward, Pause, Play, Rewind, Timer } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { chapterAt, PLAYBACK_RATES, SKIP_SECONDS } from '@/lib/domain/video';
import { assetUrl, IpcError } from '@/lib/ipc/core';
import { SOURCE_KIND_LABELS } from '@/lib/ipc/knowledge';
import {
  getYoutubeEmbed,
  openLocalVideo,
  openVideoAt,
  prepareLocalVideo,
  VIDEO_KIND_LABELS,
  type Marker,
  type VideoPlayer,
} from '@/lib/ipc/video';
import { formatTimestamp, parseTimestamp } from '@/features/knowledge/format';
import { cn } from '@/lib/utils';
import { useAddMarker, useViewingClock, useVideoPlayer } from './useVideo';

interface Props {
  sourceId: number;
  onBack: () => void;
  onEdit?: () => void;
  /** Extra panels rendered under the player (transcripts, session tools). */
  extras?: React.ComponentType<PlayerContext>;
  /** In a session its panel goes right under the player and the rest is folded. */
  inSession?: boolean;
}

/** What other panels need to know about the running player. */
export interface PlayerContext {
  player: VideoPlayer;
  position: number;
  seekTo: (seconds: number) => void;
  /** Pauses what the app can pause (local video or the viewing clock; not a YouTube iframe). */
  pause: () => void;
}

const issuesOf = (e: unknown) =>
  e instanceof IpcError ? Object.fromEntries(e.issues.map((i) => [i.path, i.message])) : ({} as Record<string, string>);

export function VideoPlayerView({ sourceId, onBack, onEdit, extras, inSession }: Props) {
  const q = useVideoPlayer(sourceId);
  if (q.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (q.isError) return <p role="alert" className="text-destructive">{q.error.message}</p>;
  return <Loaded player={q.data} onBack={onBack} onEdit={onEdit} Extras={extras} inSession={inSession} />;
}

function Loaded({
  player,
  onBack,
  onEdit,
  Extras,
  inSession,
}: Pick<Props, 'onBack' | 'onEdit' | 'inSession'> & { player: VideoPlayer; Extras?: Props['extras'] }) {
  const s = player.source;
  const v = player.video;
  const isLocal = v.location === 'local';
  const localReady = isLocal && v.fileExists === true;
  const clock = useViewingClock();
  const [localPosition, setLocalPosition] = useState(0);
  const videoEl = useRef<HTMLVideoElement>(null);
  const position = localReady ? localPosition : clock.position;

  const chapters = useMemo(() => player.markers.filter((m) => m.kind === 'chapter'), [player.markers]);
  const marks = useMemo(() => player.markers.filter((m) => m.kind === 'mark'), [player.markers]);
  const current = chapterAt(chapters, position);

  const [embed, setEmbed] = useState<string | null>(null);
  const [embedKey, setEmbedKey] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fail = useCallback((e: unknown) => setError(e instanceof Error ? e.message : 'Error desconocido'), []);

  const loadEmbed = (start: number) =>
    getYoutubeEmbed(s.id, start)
      .then((url) => {
        setEmbed(url);
        setEmbedKey((k) => k + 1);
      })
      .catch(fail);

  const seekTo = (seconds: number) => {
    setError(null);
    if (localReady && videoEl.current) {
      videoEl.current.currentTime = seconds;
      setLocalPosition(seconds);
    } else {
      clock.set(seconds);
      if (embed) void loadEmbed(seconds);
    }
  };

  const pause = useCallback(() => {
    if (localReady) videoEl.current?.pause();
    else clock.pause();
  }, [localReady, clock]);

  const openOutside = () => {
    setError(null);
    if (isLocal) return void openLocalVideo(s.id).catch(fail);
    openVideoAt(s.id, position)
      .then((r) => {
        setNotice(r.seekHint);
        // The pauses follow this clock: it runs while the video does.
        clock.start();
      })
      .catch(fail);
  };

  const markForm = <MarkForm sourceId={s.id} position={position} />;
  const details = (
    <>
      <Metadata player={player} />
      <MarkerList title="Capítulos" markers={chapters} currentId={current?.id} onJump={seekTo} />
      <MarkerList title="Marcas" markers={marks} onJump={seekTo} />
    </>
  );

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft /> Volver
          </Button>
          <h1 className="page-title mt-1">{s.title}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {(isLocal || embed) && (
            <Button variant="outline" size="sm" onClick={openOutside}>
              <ExternalLink /> {isLocal ? 'Abrir con la app del sistema' : 'Abrir en el navegador'}
            </Button>
          )}
          {onEdit && (
            <Button variant="outline" size="sm" onClick={onEdit}>
              Editar
            </Button>
          )}
        </div>
      </div>
      {error && <p role="alert" className="rounded-md border border-destructive/40 px-3 py-2 text-sm text-destructive">{error}</p>}
      {notice && <p role="status" className="rounded-md border bg-muted px-3 py-2 text-sm">{notice}</p>}

      <div className={cn('grid gap-5', !inSession && 'lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]')}>
        <div className="space-y-3">
          {localReady ? (
            <LocalPlayer sourceId={s.id} videoRef={videoEl} onPosition={setLocalPosition} onError={fail} />
          ) : isLocal ? (
            <MissingFile onEdit={onEdit} />
          ) : embed ? (
            <div className="space-y-2">
              <iframe
                key={embedKey}
                title="Reproductor de YouTube"
                src={embed}
                className="aspect-video w-full rounded-2xl border"
                sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
                referrerPolicy="strict-origin-when-cross-origin"
                allow="encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
              />
              <p className="text-sm text-muted-foreground">
                Si YouTube muestra un error, usa «Abrir en el navegador». La app no puede leer por dónde vas: pon en marcha el reloj cuando empiece.
              </p>
            </div>
          ) : (
            <div className="grid justify-items-start gap-3 rounded-2xl bg-muted p-6">
              <p className="text-lg">
                {clock.running
                  ? 'El vídeo está en tu navegador y el reloj va contando. Vuelve aquí cuando toque una pausa; si paras el vídeo, para también el reloj.'
                  : 'El vídeo se abre en tu navegador. El reloj de visionado empieza a contar para avisarte de las pausas.'}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button onClick={openOutside}>
                  <ExternalLink /> Abrir en el navegador
                </Button>
                {player.youtubeId && (
                  <Button variant="outline" onClick={() => void loadEmbed(position)}>
                    <Play /> Ver en la app
                  </Button>
                )}
              </div>
            </div>
          )}

          {localReady ? (
            <LocalControls videoRef={videoEl} position={position} />
          ) : (
            <ClockControls clock={clock} onJump={(sec) => seekTo(sec)} />
          )}
          <p className="text-sm" aria-live="polite">
            Posición: <strong>{formatTimestamp(position)}</strong>
            {' · '}
            {current ? <>Capítulo actual: <strong>{current.label}</strong></> : 'Sin capítulo actual'}
          </p>
          {!inSession && markForm}
        </div>
        {!inSession && <aside className="space-y-4">{details}</aside>}
      </div>
      {Extras && <Extras player={player} position={position} seekTo={seekTo} pause={pause} />}
      {inSession && (
        <details className="group rounded-2xl border-2">
          <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-3 px-5 font-semibold">
            Marcas, capítulos y datos del vídeo
            <ChevronDown aria-hidden className="size-5 transition-transform group-open:rotate-180" />
          </summary>
          <div className="grid gap-5 px-5 pb-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            {markForm}
            <div className="space-y-4">{details}</div>
          </div>
        </details>
      )}
    </section>
  );
}

function LocalPlayer({
  sourceId,
  videoRef,
  onPosition,
  onError,
}: {
  sourceId: number;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  onPosition: (s: number) => void;
  onError: (e: unknown) => void;
}) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    prepareLocalVideo(sourceId)
      .then((path) => alive && setSrc(assetUrl(path)))
      .catch(onError);
    return () => {
      alive = false;
    };
  }, [sourceId, onError]);
  if (!src) return <p className="text-sm text-muted-foreground">Preparando el vídeo…</p>;
  return (
    <video
      ref={videoRef}
      src={src}
      aria-label="Vídeo local"
      className="aspect-video w-full rounded-md border bg-black"
      onTimeUpdate={(e) => onPosition(Math.floor(e.currentTarget.currentTime))}
    />
  );
}

function MissingFile({ onEdit }: { onEdit?: () => void }) {
  return (
    <div role="alert" className="space-y-2 rounded-md border border-destructive/40 p-4 text-sm">
      <p>No se encuentra el archivo. La ruta guardada se conserva; si lo has movido, elige el nuevo archivo al editar la fuente.</p>
      {onEdit && (
        <Button variant="outline" size="sm" onClick={onEdit}>
          Elegir otro archivo
        </Button>
      )}
    </div>
  );
}

function LocalControls({ videoRef, position }: { videoRef: React.RefObject<HTMLVideoElement | null>; position: number }) {
  const [playing, setPlaying] = useState(false);
  const el = () => videoRef.current;
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Controles de reproducción">
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          const e = el();
          if (!e) return;
          if (e.paused) void e.play();
          else e.pause();
          setPlaying(!e.paused);
        }}
      >
        {playing ? <Pause /> : <Play />} {playing ? 'Pausar' : 'Reproducir'}
      </Button>
      <Button variant="outline" size="sm" onClick={() => { const e = el(); if (e) e.currentTime = Math.max(0, position - SKIP_SECONDS); }}>
        <Rewind /> −{SKIP_SECONDS} s
      </Button>
      <Button variant="outline" size="sm" onClick={() => { const e = el(); if (e) e.currentTime = position + SKIP_SECONDS; }}>
        <FastForward /> +{SKIP_SECONDS} s
      </Button>
      <Select aria-label="Velocidad" className="w-24" defaultValue="1" onChange={(e) => { const x = el(); if (x) x.playbackRate = Number(e.target.value); }}>
        {PLAYBACK_RATES.map((r) => (
          <option key={r} value={r}>
            {String(r).replace('.', ',')}×
          </option>
        ))}
      </Select>
    </div>
  );
}

function ClockControls({ clock, onJump }: { clock: ReturnType<typeof useViewingClock>; onJump: (s: number) => void }) {
  const [text, setText] = useState('');
  const [bad, setBad] = useState(false);
  const adjust = (e: FormEvent) => {
    e.preventDefault();
    const secs = parseTimestamp(text);
    if (secs == null) return setBad(true);
    setBad(false);
    onJump(secs);
    setText('');
  };
  return (
    <form onSubmit={adjust} className="flex flex-wrap items-end gap-2" aria-label="Reloj de visionado">
      <Button variant="outline" size="sm" onClick={clock.running ? clock.pause : clock.start}>
        {clock.running ? <Pause /> : <Timer />} {clock.running ? 'Pausar reloj' : 'Iniciar reloj'}
      </Button>
      <Field label="Ajustar a" error={bad ? 'Usa h:mm:ss, mm:ss o segundos' : undefined}>
        {(id) => <Input id={id} className="w-28" placeholder="3:00" value={text} onChange={(e) => setText(e.target.value)} />}
      </Field>
      <Button type="submit" variant="outline" size="sm">
        Ajustar
      </Button>
    </form>
  );
}

function MarkForm({ sourceId, position }: { sourceId: number; position: number }) {
  const add = useAddMarker();
  const [at, setAt] = useState('');
  const [label, setLabel] = useState('');
  const [notes, setNotes] = useState('');
  const errors = issuesOf(add.error);
  const save = (kind: 'mark' | 'chapter') => {
    add.mutate(
      { sourceId, kind, at: at || formatTimestamp(position), label, notes },
      {
        onSuccess: () => {
          setAt('');
          setLabel('');
          setNotes('');
        },
      },
    );
  };
  return (
    <form
      className="space-y-3 rounded-md border bg-card p-3"
      aria-label="Marcar momento"
      onSubmit={(e) => {
        e.preventDefault();
        save('mark');
      }}
    >
      <div className="flex flex-wrap items-end gap-2">
        <Button type="button" variant="accent" size="sm" onClick={() => setAt(formatTimestamp(position))}>
          Marcar
        </Button>
        <Field label="Minuto" error={errors.at}>
          {(id) => <Input id={id} className="w-28" placeholder={formatTimestamp(position)} value={at} onChange={(e) => setAt(e.target.value)} />}
        </Field>
        <Field label="Etiqueta" error={errors.label}>
          {(id) => <Input id={id} value={label} onChange={(e) => setLabel(e.target.value)} />}
        </Field>
      </div>
      <Field label="Nota">{(id) => <Textarea id={id} className="min-h-14" value={notes} onChange={(e) => setNotes(e.target.value)} />}</Field>
      {add.error && !errors.at && !errors.label && <p role="alert" className="text-sm text-destructive">{add.error.message}</p>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={add.isPending}>
          Guardar marca
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={add.isPending} onClick={() => save('chapter')}>
          Guardar como capítulo
        </Button>
      </div>
    </form>
  );
}

function MarkerList({ title, markers, currentId, onJump }: { title: string; markers: Marker[]; currentId?: number; onJump: (s: number) => void }) {
  return (
    <div className="space-y-1.5">
      <h2 className="text-sm font-semibold">{title}</h2>
      {markers.length === 0 ? (
        <p className="text-xs text-muted-foreground">Aún no hay {title.toLowerCase()}.</p>
      ) : (
        <ul aria-label={title} className="space-y-1">
          {markers.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => onJump(m.seconds)}
                aria-current={m.id === currentId ? 'true' : undefined}
                className="flex w-full items-baseline gap-2 rounded-md border px-2 py-1 text-left text-sm hover:bg-muted aria-[current=true]:border-primary"
              >
                <span className="font-mono text-xs">{m.display}</span>
                <span>{m.label || '(sin etiqueta)'}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Metadata({ player }: { player: VideoPlayer }) {
  const s = player.source;
  const v = player.video;
  const rows: [string, string][] = [
    ['Tipo', SOURCE_KIND_LABELS[s.kind]],
    ['Subtipo', VIDEO_KIND_LABELS[v.videoKind]],
    ['Autor o canal', [s.author, s.publisher].filter(Boolean).join(' · ')],
    ['Publicado', s.publishedOn],
    ['Duración', v.durationDisplay],
    ['Idioma', v.language],
    [v.location === 'local' ? 'Archivo' : 'Enlace', v.location === 'local' ? v.localPath : s.url],
    ['Fiabilidad', s.reliabilityNotes],
    ['Conceptos', s.mainConcepts.join(', ')],
  ];
  return (
    <div className="space-y-1.5">
      <h2 className="text-sm font-semibold">Metadatos de la fuente</h2>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        {rows
          .filter(([, value]) => value)
          .map(([k, value]) => (
            <div key={k} className="contents">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="break-words">{value}</dd>
            </div>
          ))}
      </dl>
    </div>
  );
}
