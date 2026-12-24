import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { formatTimestamp } from '@/features/knowledge/format';
import {
  NOTE_KIND_LABELS,
  OUTCOME_LABELS,
  RECALL_LABELS,
  nextVideoPrompt,
  touchVideoSession,
  type ActivityResult,
  type ActivityType,
  type NoteKind,
  type Outcome,
  type RecallLevel,
  type VideoPrompt,
  type VideoSession,
} from '@/lib/ipc/videoSessions';
import { IpcError } from '@/lib/ipc/core';
import { ActivityForm } from './ActivityForm';
import {
  useAddNote,
  useArchiveNote,
  useFinishSession,
  usePauseMode,
  usePredictionOutcome,
  useRecordActivity,
  useResolvePrompt,
  useSelfCheck,
  useVideoEvent,
  useVideoSession,
  useVideoSetup,
} from './useVideoSessions';
import { TranscriptPanel } from './TranscriptPanel';
import type { PlayerContext } from './VideoPlayerView';
import { createContext, useContext } from 'react';

export const SessionIdContext = createContext<{ id: number; onFinished: (id: number) => void } | null>(null);

const HEARTBEAT_MS = 15000;

/** Extra panels of a watch view that belongs to an active session: prompts, notes, activities. */
export function SessionExtras(ctx: PlayerContext) {
  const s = useContext(SessionIdContext);
  return (
    <div className="space-y-5">
      {s && <SessionPanel sessionId={s.id} onFinished={s.onFinished} {...ctx} />}
      <TranscriptPanel {...ctx} />
    </div>
  );
}

/** One line is an objective; several are the questions of a documentary. */
function Objective({ text }: { text: string }) {
  const lines = text.split('\n').filter((l) => l.trim());
  if (lines.length < 2) return lines[0] ? <p className="text-muted-foreground">Objetivo: {lines[0]}</p> : null;
  return (
    <div className="mt-1">
      <p>Mientras lo ves, busca:</p>
      <ul className="list-disc pl-5">
        {lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </div>
  );
}

interface Running {
  type: ActivityType;
  windowStart?: number;
  fromPrompt: boolean;
}

function SessionPanel({ sessionId, onFinished, position, pause }: PlayerContext & { sessionId: number; onFinished: (id: number) => void }) {
  const q = useVideoSession(sessionId);
  const session = q.data;
  const [prompt, setPrompt] = useState<VideoPrompt | null>(null);
  const [running, setRunning] = useState<Running | null>(null);
  const [result, setResult] = useState<ActivityResult | null>(null);
  const [finishing, setFinishing] = useState(false);
  const ev = useVideoEvent();
  const resolve = useResolvePrompt();
  const record = useRecordActivity();
  const positionRef = useRef(position);
  const asking = useRef(false);

  useEffect(() => {
    positionRef.current = position;
  });

  const status = session?.status;
  const nextAt = session?.nextPauseAt ?? null;

  // Heartbeat: saves the position and lets the backend pause a session whose app was closed.
  useEffect(() => {
    if (status !== 'active') return;
    const t = setInterval(() => void touchVideoSession(sessionId, positionRef.current).catch(() => undefined), HEARTBEAT_MS);
    return () => clearInterval(t);
  }, [status, sessionId]);

  // Pause prompt: due every N minutes of video, never when viewing continuously.
  useEffect(() => {
    if (status !== 'active' || prompt || running || nextAt == null || position < nextAt || asking.current) return;
    asking.current = true;
    nextVideoPrompt(sessionId, position)
      .then((p) => {
        if (!p) return;
        setPrompt(p);
        pause();
        ev.mutate({ id: sessionId, event: 'pause', position });
      })
      .catch(() => undefined)
      .finally(() => {
        asking.current = false;
      });
  }, [status, prompt, running, nextAt, position, sessionId, pause, ev]);

  const resume = useCallback(() => ev.mutate({ id: sessionId, event: 'resume', position: positionRef.current }), [ev, sessionId]);

  if (q.isPending) return <p className="text-sm text-muted-foreground">Cargando sesión…</p>;
  if (q.isError) return <p role="alert" className="text-sm text-destructive">{q.error.message}</p>;
  const s = q.data;
  if (s.status === 'completed') {
    return <p className="rounded-md border bg-muted p-3 text-sm">Sesión terminada ({Math.round(s.activeSeconds / 60)} min de visionado).</p>;
  }

  const startPrompted = () => {
    if (!prompt) return;
    setRunning({ type: prompt.activity, windowStart: prompt.windowStart, fromPrompt: true });
    setPrompt(null);
  };
  const skipPrompt = (action: 'skip' | 'snooze') => {
    if (!prompt) return;
    resolve.mutate({ id: sessionId, position: prompt.position, action }, { onSuccess: () => { setPrompt(null); resume(); } });
  };
  const closeActivity = () => {
    const wasPrompt = running?.fromPrompt;
    setRunning(null);
    setResult(null);
    record.reset();
    if (wasPrompt) resume();
  };

  return (
    <section aria-label="Sesión de vídeo" className="space-y-4 rounded-md border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">Sesión de vídeo</h2>
          <Objective text={s.objective} />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span aria-live="polite">{s.status === 'active' ? 'En curso' : 'Pausada'} · {Math.floor(s.activeSeconds / 60)} min</span>
          {s.status === 'active' ? (
            <Button size="sm" variant="outline" onClick={() => ev.mutate({ id: sessionId, event: 'pause', position })}>
              Pausar sesión
            </Button>
          ) : (
            <Button size="sm" variant="outline" onClick={resume}>
              Reanudar sesión
            </Button>
          )}
          <Button size="sm" onClick={() => setFinishing(true)}>
            Terminar
          </Button>
        </div>
      </div>
      {ev.isError && <p role="alert" className="text-sm text-destructive">{ev.error.message}</p>}

      <PauseMode session={s} position={position} />

      {prompt && !running && (
        <div role="alertdialog" aria-label="Pausa de la sesión" className="space-y-3 rounded-md border-2 border-primary p-3">
          <p className="font-medium">Pausa: {prompt.activity.label}</p>
          <p className="text-sm text-muted-foreground">
            Tramo de {formatTimestamp(prompt.windowStart)} a {formatTimestamp(prompt.position)}. Pausa el vídeo si no se ha pausado.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={startPrompted}>Hacer la actividad</Button>
            <Button size="sm" variant="outline" onClick={() => skipPrompt('snooze')}>Un minuto más</Button>
            <Button size="sm" variant="ghost" onClick={() => skipPrompt('skip')}>Saltar</Button>
          </div>
        </div>
      )}

      {running ? (
        result ? (
          <ActivityOutcome result={result} type={running.type} onDone={closeActivity} />
        ) : (
          <ActivityForm
            type={running.type}
            pending={record.isPending}
            error={record.error}
            onCancel={closeActivity}
            cancelLabel={running.fromPrompt ? 'Cancelar y seguir' : 'Cancelar'}
            onSubmit={(response) =>
              record.mutate(
                { sessionId, typeKey: running.type.key, seconds: position, windowStart: running.windowStart, response, fromPrompt: running.fromPrompt },
                { onSuccess: setResult },
              )
            }
          />
        )
      ) : (
        <ActivityPicker session={s} onPick={(type) => setRunning({ type, fromPrompt: false })} />
      )}

      <NotesSection session={s} position={position} />
      <ActivityList session={s} />

      {finishing && <FinishForm session={s} position={position} onCancel={() => setFinishing(false)} onFinished={onFinished} />}
    </section>
  );
}

function PauseMode({ session, position }: { session: VideoSession; position: number }) {
  const mode = usePauseMode();
  const setup = useVideoSetup(session.domainId);
  const [minutes, setMinutes] = useState(String(session.pauseIntervalMinutes ?? 10));
  const continuous = session.pauseIntervalMinutes == null;
  const keys = session.activityKeys;
  const error = mode.error instanceof IpcError ? mode.error.message : null;
  const apply = (interval: number | null, k: string[] | null = null) => mode.mutate({ id: session.id, interval, keys: k, position });
  return (
    <div className="space-y-2 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={continuous}
            onChange={(e) => {
              if (e.target.checked) apply(null);
              else apply(Number.parseInt(minutes, 10) || 10, keys.length ? null : setup.data?.types.slice(0, 1).map((t) => t.key) ?? null);
            }}
          />
          Visionado continuo (sin pausas)
        </label>
        {!continuous && (
          <>
            <label className="inline-flex items-center gap-2">
              Pausa cada
              <Input
                aria-label="Minutos entre pausas"
                className="w-16"
                inputMode="numeric"
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                onBlur={() => {
                  const n = Number.parseInt(minutes, 10);
                  if (Number.isFinite(n) && n !== session.pauseIntervalMinutes) apply(n);
                }}
              />
              min
            </label>
            {session.nextPauseAt != null && <span className="text-muted-foreground">Próxima pausa: {formatTimestamp(session.nextPauseAt)}</span>}
          </>
        )}
      </div>
      {error && <p role="alert" className="text-destructive">{error}</p>}
    </div>
  );
}

function ActivityPicker({ session, onPick }: { session: VideoSession; onPick: (t: ActivityType) => void }) {
  const setup = useVideoSetup(session.domainId);
  const [key, setKey] = useState('');
  const types = setup.data?.types ?? [];
  return (
    <div className="flex flex-wrap items-end gap-2">
      <Field label="Actividad">
        {(id) => (
          <Select id={id} value={key} onChange={(e) => setKey(e.target.value)} className="w-72">
            <option value="">Elige una actividad…</option>
            {types.map((t) => (
              <option key={t.key} value={t.key}>{t.label}</option>
            ))}
          </Select>
        )}
      </Field>
      <Button variant="outline" disabled={!key} onClick={() => { const t = types.find((x) => x.key === key); if (t) onPick(t); }}>
        Empezar actividad
      </Button>
    </div>
  );
}

/** After saving: the reveal of "pause and recall" (only now), the rubric and the prediction check. */
function ActivityOutcome({ result, type, onDone }: { result: ActivityResult; type: ActivityType; onDone: () => void }) {
  const check = useSelfCheck();
  const outcome = usePredictionOutcome();
  const [criteria, setCriteria] = useState<string[]>([]);
  const [recall, setRecall] = useState<RecallLevel | null>(null);
  const a = result.activity;
  const rev = result.reveal;
  const needsCheck = type.retrievalFirst || type.criteria.length > 0;
  const saved = check.isSuccess;
  return (
    <div className="space-y-3 rounded-md border p-3" aria-label="Resultado de la actividad">
      <p className="text-sm font-medium">Respuesta guardada.</p>
      {rev && (
        <div className="space-y-2 text-sm">
          <h3 className="font-semibold">Lo que tienes del tramo {formatTimestamp(rev.windowStart)}–{formatTimestamp(rev.windowEnd)}</h3>
          {rev.notes.length === 0 && rev.marks.length === 0 && rev.segments.length === 0 && (
            <p className="text-muted-foreground">No hay notas ni marcas tuyas en este tramo.</p>
          )}
          {rev.notes.map((n) => <p key={n.id}>📝 {n.display ? `${n.display} · ` : ''}{n.body}</p>)}
          {rev.marks.map((m) => <p key={m.seconds + m.label}>🔖 {m.display} · {m.label}{m.notes ? ` — ${m.notes}` : ''}</p>)}
          {rev.noTranscript ? (
            <p className="text-muted-foreground">Sin transcripción para este tramo.</p>
          ) : (
            rev.segments.map((g, i) => <p key={i}>{g.display} · {g.speaker ? `${g.speaker}: ` : ''}{g.text}</p>)
          )}
        </div>
      )}
      {needsCheck && !saved && (
        <div className="space-y-2 text-sm">
          {type.retrievalFirst && (
            <fieldset className="space-y-1">
              <legend className="font-medium">¿Cuánto recordabas?</legend>
              {(Object.keys(RECALL_LABELS) as RecallLevel[]).map((r) => (
                <label key={r} className="flex items-center gap-2">
                  <input type="radio" name="recall" checked={recall === r} onChange={() => setRecall(r)} />
                  {RECALL_LABELS[r]}
                </label>
              ))}
            </fieldset>
          )}
          {type.criteria.length > 0 && (
            <fieldset className="space-y-1">
              <legend className="font-medium">{type.rubricLabel ?? 'Autoevaluación'}</legend>
              {type.criteria.map((c) => (
                <label key={c.key} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={criteria.includes(c.key)}
                    onChange={(e) => setCriteria(e.target.checked ? [...criteria, c.key] : criteria.filter((k) => k !== c.key))}
                  />
                  {c.label}
                </label>
              ))}
            </fieldset>
          )}
          <Button size="sm" disabled={(type.retrievalFirst && !recall) || check.isPending} onClick={() => check.mutate({ activityId: a.id, criteria, recall })}>
            Guardar autoevaluación
          </Button>
          {check.isError && <p role="alert" className="text-destructive">{check.error.message}</p>}
        </div>
      )}
      {type.key === 'predict' && <p className="text-sm text-muted-foreground">Podrás comprobar la predicción más adelante, en la lista de actividades.</p>}
      {outcome.isError && <p role="alert" className="text-sm text-destructive">{outcome.error.message}</p>}
      <Button size="sm" onClick={onDone}>
        {rev ? 'Seguir viendo' : 'Hecho'}
      </Button>
    </div>
  );
}

function NotesSection({ session, position }: { session: VideoSession; position: number }) {
  const add = useAddNote();
  const archive = useArchiveNote();
  const [kind, setKind] = useState<NoteKind>('note');
  const [body, setBody] = useState('');
  const [at, setAt] = useState<string | null>(null);
  const when = at ?? formatTimestamp(position);
  const err = add.error instanceof IpcError ? Object.fromEntries(add.error.issues.map((i) => [i.path, i.message])) : {};
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold">Notas</h3>
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          add.mutate({ id: session.id, at: when, kind, body }, { onSuccess: () => { setBody(''); setAt(null); } });
        }}
      >
        <div className="flex flex-wrap gap-2">
          <Field label="Tipo">
            {(id) => (
              <Select id={id} value={kind} onChange={(e) => setKind(e.target.value as NoteKind)}>
                {(Object.keys(NOTE_KIND_LABELS) as NoteKind[]).map((k) => <option key={k} value={k}>{NOTE_KIND_LABELS[k]}</option>)}
              </Select>
            )}
          </Field>
          <Field label="Minuto" error={err['at']}>
            {(id, d) => <Input id={id} aria-describedby={d} className="w-24" value={when} onChange={(e) => setAt(e.target.value)} />}
          </Field>
        </div>
        <Field label="Texto de la nota" error={err['body']}>
          {(id, d) => <Textarea id={id} aria-describedby={d} rows={2} value={body} onChange={(e) => setBody(e.target.value)} />}
        </Field>
        <Button type="submit" size="sm" disabled={add.isPending}>Añadir nota</Button>
      </form>
      <ul className="space-y-1 text-sm">
        {session.notes.map((n) => (
          <li key={n.id} className={n.archivedAt ? 'text-muted-foreground line-through' : ''}>
            <span className="text-muted-foreground">{n.display ? `${n.display} · ` : ''}{NOTE_KIND_LABELS[n.kind]} · </span>
            {n.body}{' '}
            <button type="button" className="text-xs underline" onClick={() => archive.mutate({ noteId: n.id, archived: !n.archivedAt })}>
              {n.archivedAt ? 'Restaurar' : 'Archivar'}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ActivityList({ session }: { session: VideoSession }) {
  const outcome = usePredictionOutcome();
  if (session.activities.length === 0) return null;
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">Actividades de esta sesión</h3>
      <ul className="space-y-2 text-sm">
        {session.activities.map((a) => (
          <li key={a.id} className="rounded-md border p-2">
            <p>
              <strong>{a.label}</strong>
              <span className="text-muted-foreground"> · {a.seconds != null ? formatTimestamp(a.seconds) : ''}</span>
            </p>
            {a.typeKey === 'predict' && (
              <div className="mt-1">
                <p>{String(a.response['prediction'] ?? '')}</p>
                {a.outcome ? (
                  <p className="text-muted-foreground">Comprobada: {OUTCOME_LABELS[a.outcome as Outcome]}</p>
                ) : (
                  <div className="mt-1 flex flex-wrap gap-2">
                    <span className="text-muted-foreground">¿Qué pasó?</span>
                    {(Object.keys(OUTCOME_LABELS) as Outcome[]).map((o) => (
                      <Button key={o} size="sm" variant="outline" disabled={outcome.isPending} onClick={() => outcome.mutate({ activityId: a.id, outcome: o })}>
                        {OUTCOME_LABELS[o]}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      {outcome.isError && <p role="alert" className="text-sm text-destructive">{outcome.error.message}</p>}
    </div>
  );
}

function FinishForm({ session, position, onCancel, onFinished }: { session: VideoSession; position: number; onCancel: () => void; onFinished: (id: number) => void }) {
  const fin = useFinishSession();
  const [reflection, setReflection] = useState('');
  return (
    <form
      className="space-y-2 rounded-md border p-3"
      aria-label="Terminar sesión"
      onSubmit={(e) => {
        e.preventDefault();
        fin.mutate({ id: session.id, reflection, position }, { onSuccess: (s) => onFinished(s.id) });
      }}
    >
      <Field label="Reflexión final (opcional)" hint="Qué te llevas de este vídeo, con tus palabras.">
        {(id, d) => <Textarea id={id} aria-describedby={d} rows={3} value={reflection} onChange={(e) => setReflection(e.target.value)} />}
      </Field>
      {fin.isError && <p role="alert" className="text-sm text-destructive">{fin.error.message}</p>}
      <div className="flex gap-2">
        <Button type="submit" disabled={fin.isPending}>Terminar sesión</Button>
        <Button type="button" variant="ghost" onClick={onCancel}>Seguir viendo</Button>
      </div>
    </form>
  );
}
