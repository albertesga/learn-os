import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Field, Textarea } from '@/components/ui/field';
import { useRegistry } from '@/features/methods/useRegistry';
import { FocusReview } from '@/features/review/FocusReview';
import { ExerciseRunner } from '@/features/practice/ExerciseRunner';
import { mmss } from '@/features/practice/format';
import { IpcError } from '@/lib/ipc/core';
import { ORIGIN_LABELS, type FocusSession, type SessionStage } from '@/lib/ipc/focus';
import { cn } from '@/lib/utils';
import { InputStage } from './InputStage';
import { STAGE_STATE_LABELS } from './FocusSummary';
import { FOCUS_KEY, useCompleteSession, useFocusEvent, useFocusSession, useFocusSetup, useSaveNotes } from './useFocus';

interface Props {
  sessionId: number;
  /** Leaves the session view (the session is paused first if it is running). */
  onExit: () => void;
  onCompleted: (id: number) => void;
}

/** Seconds elapsed on this device since the server computed a value (no animation: one tick per second). */
function useTicker(running: boolean, since: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [running]);
  return running ? Math.max(0, Math.floor((now - since) / 1000)) : 0;
}

/** Distraction-free session: timers, stages, current activity, notes, pause/resume and completion. */
export function FocusSessionView({ sessionId, onExit, onCompleted }: Props) {
  const session = useFocusSession(sessionId);
  if (session.isPending) return <p className="p-8 text-muted-foreground">Cargando sesión…</p>;
  if (session.isError) return <p role="alert" className="p-8 text-destructive">{session.error.message}</p>;
  return <Running key={session.data.id} session={session.data} fetchedAt={session.dataUpdatedAt} onExit={onExit} onCompleted={onCompleted} />;
}

function Running({
  session: s,
  fetchedAt,
  onExit,
  onCompleted,
}: {
  session: FocusSession;
  /** When the session (and its computed time) was received. */
  fetchedAt: number;
  onExit: () => void;
  onCompleted: (id: number) => void;
}) {
  const event = useFocusEvent();
  const [finishing, setFinishing] = useState(false);
  const extra = useTicker(s.running, fetchedAt);
  const spent = s.activeSeconds + extra;
  const current = s.stages.find((st) => st.position === s.currentPosition) ?? null;
  const stageSpent = current ? current.activeSeconds + extra : 0;
  const paused = s.status === 'paused';
  const error = event.error instanceof IpcError ? event.error : null;
  const send = (kind: 'pause' | 'resume' | 'stage_complete' | 'stage_skip', position?: number) =>
    event.mutate({ sessionId: s.id, kind, position: position ?? null });

  return (
    <div className="mx-auto max-w-5xl space-y-4 px-6 py-6" data-testid="focus-session">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div>
          <p className="text-sm text-muted-foreground">
            {s.domainName} · {ORIGIN_LABELS[s.origin]}
            {s.topicName ? ` «${s.topicName}»` : ''}
            {s.itemTitle ? ` «${s.itemTitle}»` : ''}
          </p>
          {s.objective && <p className="text-sm">Objetivo: {s.objective}</p>}
        </div>
        <div className="text-right" role="timer" aria-label="Tiempo de la sesión">
          <p className="font-mono text-2xl tabular-nums">
            {mmss(spent)} <span className="text-base text-muted-foreground">/ {s.plannedMinutes}:00</span>
          </p>
          <p className="text-xs text-muted-foreground">{paused ? 'En pausa' : 'Tiempo dedicado'}</p>
          {spent >= s.plannedMinutes * 60 && <p className="text-xs">Tiempo de la sesión cumplido</p>}
        </div>
        <div className="flex gap-2">
          {paused ? (
            <Button onClick={() => send('resume')} disabled={event.isPending}>
              Reanudar
            </Button>
          ) : (
            <Button variant="outline" onClick={() => send('pause')} disabled={event.isPending}>
              Pausar
            </Button>
          )}
          <Button variant="outline" onClick={() => setFinishing(true)}>
            Terminar sesión
          </Button>
          <Button
            variant="ghost"
            onClick={() => (paused ? onExit() : event.mutate({ sessionId: s.id, kind: 'pause' }, { onSuccess: onExit }))}
          >
            Salir
          </Button>
        </div>
      </header>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error.message}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[14rem_1fr]">
        <aside className="space-y-4">
          <nav aria-label="Etapas">
            <ol className="space-y-1">
              {s.stages.map((st) => (
                <li
                  key={st.position}
                  aria-current={st.state === 'current' ? 'step' : undefined}
                  className={cn('rounded-md border px-2 py-1 text-sm', st.state === 'current' && 'border-primary bg-muted font-medium', (st.state === 'done' || st.state === 'skipped') && 'text-muted-foreground')}
                >
                  {st.label} · {st.plannedMinutes} min
                  <span className="block text-xs text-muted-foreground">{STAGE_STATE_LABELS[st.state]}</span>
                </li>
              ))}
            </ol>
          </nav>
          <Notes session={s} />
        </aside>

        <main className="min-w-0 space-y-4">
          {finishing ? (
            <CompletePanel session={s} onCancel={() => setFinishing(false)} onDone={onCompleted} />
          ) : paused ? (
            <Card role="status">
              <CardTitle>Sesión en pausa</CardTitle>
              <CardDescription>El tiempo no corre. Reanuda para seguir con la etapa.</CardDescription>
            </Card>
          ) : current ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="text-xl font-semibold">{current.label}</h1>
                  <p className="text-sm text-muted-foreground" role="timer" aria-label="Tiempo de la etapa">
                    {mmss(stageSpent)} de {current.plannedMinutes}:00
                    {stageSpent >= current.plannedMinutes * 60 ? ' · Tiempo de la etapa cumplido' : ''}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => send('stage_complete', current.position)} disabled={event.isPending}>
                    Etapa completada
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => send('stage_skip', current.position)} disabled={event.isPending}>
                    Saltar etapa
                  </Button>
                </div>
              </div>
              <StagePanel key={current.position} session={s} stage={current} onCompleted={onCompleted} />
            </>
          ) : (
            <NoCurrentStage session={s} onStart={(p) => event.mutate({ sessionId: s.id, kind: 'stage_start', position: p })} onFinish={() => setFinishing(true)} />
          )}
        </main>
      </div>
    </div>
  );
}

function NoCurrentStage({ session: s, onStart, onFinish }: { session: FocusSession; onStart: (p: number) => void; onFinish: () => void }) {
  const pending = s.stages.filter((st) => st.state === 'pending');
  return (
    <Card className="space-y-2">
      <CardTitle>{pending.length ? 'Elige la siguiente etapa' : 'Has terminado todas las etapas'}</CardTitle>
      <div className="flex flex-wrap gap-2">
        {pending.map((st) => (
          <Button key={st.position} variant="outline" onClick={() => onStart(st.position)}>
            {st.label}
          </Button>
        ))}
        <Button onClick={onFinish}>Terminar sesión</Button>
      </div>
    </Card>
  );
}

function StagePanel({ session: s, stage, onCompleted }: { session: FocusSession; stage: SessionStage; onCompleted: (id: number) => void }) {
  const qc = useQueryClient();
  const registry = useRegistry(s.domainId);
  const setup = useFocusSetup(s.domainId);
  const [methodKey, setMethodKey] = useState(stage.methodKey);

  if (stage.stage === 'input') return <InputStage session={s} />;
  if (stage.stage === 'reflection') return <CompletePanel session={s} onDone={onCompleted} onCancel={null} inline />;
  if (s.origin === 'review_queue' && (stage.stage === 'warm_up' || stage.stage === 'retrieval')) {
    return <FocusReview domainId={s.domainId} sessionId={s.id} />;
  }
  if (!methodKey) return <p className="text-sm text-muted-foreground">Esta etapa no tiene actividad.</p>;
  if (registry.isPending) return <p className="text-muted-foreground">Cargando actividad…</p>;
  if (registry.isError) return <p role="alert" className="text-destructive">{registry.error.message}</p>;
  const all = [...registry.data.methods, ...registry.data.coreMethods];
  const method = all.find((m) => m.key === methodKey);
  const assessment = method && registry.data.assessments.find((a) => a.key === method.assessmentKey);
  const offered = setup.data?.stages.find((x) => x.key === stage.stage)?.methods ?? [];
  return (
    <div className="space-y-3">
      {offered.length > 1 && (
        <label className="flex items-center gap-2 text-sm">
          Cambiar de método
          <select className="rounded-md border bg-card px-2 py-1" value={methodKey} onChange={(e) => setMethodKey(e.target.value)}>
            {offered.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
      )}
      {method && assessment ? (
        <ExerciseRunner
          key={methodKey}
          domainId={s.domainId}
          method={method}
          assessment={assessment}
          focus={{
            sessionId: s.id,
            stagePosition: stage.position,
            onSaved: () => void qc.invalidateQueries({ queryKey: [...FOCUS_KEY, 'session', s.id] }),
          }}
        />
      ) : (
        <p role="alert" className="text-destructive">
          Método no disponible
        </p>
      )}
    </div>
  );
}

function Notes({ session: s }: { session: FocusSession }) {
  const [text, setText] = useState(s.notes);
  const save = useSaveNotes();
  const last = useRef(s.notes);
  const latest = useRef(text);
  const { mutate } = save;
  const id = s.id;
  const flush = useCallback(() => {
    if (latest.current === last.current) return;
    last.current = latest.current;
    mutate({ sessionId: id, notes: latest.current });
  }, [mutate, id]);
  useEffect(() => {
    latest.current = text;
    const t = setTimeout(flush, 1500);
    return () => clearTimeout(t);
  }, [text, flush]);
  // Leaving the session view saves pending notes.
  useEffect(() => () => flush(), [flush]);
  return (
    <Field label="Notas" hint={save.isError ? save.error.message : 'Se guardan solas.'}>
      {(id, d) => <Textarea id={id} aria-describedby={d} rows={8} value={text} onChange={(e) => setText(e.target.value)} onBlur={flush} />}
    </Field>
  );
}

function CompletePanel({
  session: s,
  onDone,
  onCancel,
  inline = false,
}: {
  session: FocusSession;
  onDone: (id: number) => void;
  onCancel: (() => void) | null;
  /** Shown as the Reflection stage rather than as the "finish" step. */
  inline?: boolean;
}) {
  const complete = useCompleteSession();
  const [difficulties, setDifficulties] = useState(s.difficulties);
  const [reflection, setReflection] = useState(s.reflection);
  const [confidence, setConfidence] = useState<number | null>(s.confidence);
  const pending = s.stages.filter((st) => st.state === 'pending' || st.state === 'current').length;
  const error = complete.error instanceof IpcError ? complete.error : null;
  return (
    <Card className="space-y-3" role="region" aria-label="Reflexión y cierre">
      <CardTitle>{inline ? 'Reflexión' : 'Terminar la sesión'}</CardTitle>
      {!inline && pending > 0 && <CardDescription>Quedan {pending} etapa(s) sin hacer; quedarán como no realizadas.</CardDescription>}
      <Field label="¿Qué te ha costado?">
        {(id) => <Textarea id={id} value={difficulties} onChange={(e) => setDifficulties(e.target.value)} />}
      </Field>
      <Field label="Reflexión libre (opcional)">
        {(id) => <Textarea id={id} value={reflection} onChange={(e) => setReflection(e.target.value)} />}
      </Field>
      <fieldset className="text-sm">
        <legend className="font-medium">Confianza percibida (opcional)</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <Button key={n} size="sm" variant={confidence === n ? 'default' : 'outline'} aria-pressed={confidence === n} onClick={() => setConfidence(confidence === n ? null : n)}>
              {n}
            </Button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">Valoración global de la sesión, no ligada a ningún intento.</p>
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error.message}
        </p>
      )}
      <div className="flex gap-2">
        <Button
          disabled={complete.isPending}
          onClick={() => complete.mutate({ sessionId: s.id, difficulties, reflection, confidence }, { onSuccess: (r) => onDone(r.id) })}
        >
          Guardar y terminar
        </Button>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Volver
          </Button>
        )}
      </div>
    </Card>
  );
}
