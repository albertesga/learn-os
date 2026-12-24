import { ChevronDown, Clapperboard } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { DocumentaryGallery } from '@/features/documentaries/DocumentaryGallery';
import type { Watching } from '@/features/documentaries/DocumentaryList';
import { PractiseTopic } from '@/features/documentaries/PractiseTopic';
import { useLearningSources } from '@/features/sources/useSources';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { IpcError } from '@/lib/ipc/core';
import { localDateTime } from '@/features/practice/format';
import type { FocusEntry } from '@/features/focus/FocusHome';
import { ConsolidationView } from './ConsolidationView';
import { FollowUpView } from './FollowUpView';
import { SessionExtras, SessionIdContext } from './SessionPanel';
import { useDueFollowUps, usePendingVerification, useVerifyNote, useVideoHistory } from './useConsolidation';
import { useOpenVideoSession, useStartVideoSession, useVideoSetup } from './useVideoSessions';
import { VideoPlayerView } from './VideoPlayerView';

type View =
  | { kind: 'home' }
  | { kind: 'watch'; sessionId: number; sourceId: number }
  | { kind: 'consolidation'; sessionId: number }
  | { kind: 'follow-up'; id: number };

interface Props {
  initialSourceId?: number;
  /** Session to go on watching, started from another screen. */
  initialWatching?: Watching;
  /** Opens a topic of the path, to practise what a documentary told. */
  onOpenTopic?: (domainId: string, moduleKey: string) => void;
  onOpenItem?: (id: number) => void;
  onStartFocus?: (e: FocusEntry) => void;
  /** Opens the form of a new video source. */
  onAddVideo?: () => void;
}

/** Active video sessions: start one on a saved video, resume the open one, consolidate and follow up. */
export function VideoSessionsHome({ initialSourceId, initialWatching, onOpenTopic, onOpenItem, onStartFocus, onAddVideo }: Props) {
  const [view, setView] = useState<View>(initialWatching ? { kind: 'watch', ...initialWatching } : { kind: 'home' });
  const home = () => setView({ kind: 'home' });
  if (view.kind === 'watch') {
    return (
      <SessionIdContext.Provider value={{ id: view.sessionId, onFinished: (id) => setView({ kind: 'consolidation', sessionId: id }) }}>
        <VideoPlayerView sourceId={view.sourceId} onBack={home} extras={SessionExtras} inSession />
      </SessionIdContext.Provider>
    );
  }
  if (view.kind === 'consolidation') {
    return (
      <ConsolidationView
        sessionId={view.sessionId}
        onBack={home}
        onOpenItem={onOpenItem}
        next={onOpenTopic && ((sourceId) => <PractiseTopic sourceId={sourceId} onOpenTopic={onOpenTopic} />)}
      />
    );
  }
  if (view.kind === 'follow-up') return <FollowUpView id={view.id} onBack={home} onOpenItem={onOpenItem} onStartFocus={onStartFocus} />;
  return (
    <Home
      initialSourceId={initialSourceId}
      onAddVideo={onAddVideo}
      onOpen={(sessionId, sourceId) => setView({ kind: 'watch', sessionId, sourceId })}
      onConsolidate={(sessionId) => setView({ kind: 'consolidation', sessionId })}
      onFollowUp={(id) => setView({ kind: 'follow-up', id })}
    />
  );
}

function Home({
  initialSourceId,
  onAddVideo,
  onOpen,
  onConsolidate,
  onFollowUp,
}: {
  initialSourceId?: number;
  onAddVideo?: () => void;
  onOpen: (sessionId: number, sourceId: number) => void;
  onConsolidate: (sessionId: number) => void;
  onFollowUp: (id: number) => void;
}) {
  const open = useOpenVideoSession();
  return (
    <section className="space-y-6">
      <header>
        <h1 className="page-title">Vídeos</h1>
        <p className="mt-2 text-lg text-muted-foreground">Documentales y charlas sobre los temas del camino, con pausas para recordar lo que ves.</p>
      </header>
      <DueFollowUps onFollowUp={onFollowUp} />
      {open.data && (
        <Card className="space-y-2 p-4">
          <CardTitle>Sesión abierta</CardTitle>
          <CardDescription>
            {open.data.sourceTitle} · {open.data.status === 'active' ? 'en curso' : 'pausada'}
          </CardDescription>
          <Button onClick={() => onOpen(open.data!.id, open.data!.sourceId)}>Reanudar sesión</Button>
        </Card>
      )}
      <DocumentaryGallery onWatch={(w) => onOpen(w.sessionId, w.sourceId)} />
      {open.isSuccess && !open.data && (
        <details className="group rounded-2xl border-2" open={initialSourceId !== undefined}>
          <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-3 px-5 text-lg font-semibold">
            Ver un vídeo tuyo
            <ChevronDown aria-hidden className="size-5 transition-transform group-open:rotate-180" />
          </summary>
          <div className="px-5 pb-5">
            <StartForm initialSourceId={initialSourceId} onAddVideo={onAddVideo} onStarted={onOpen} />
          </div>
        </details>
      )}
      <PendingVerification />
      <History onConsolidate={onConsolidate} />
    </section>
  );
}

function DueFollowUps({ onFollowUp }: { onFollowUp: (id: number) => void }) {
  const q = useDueFollowUps();
  const due = q.data ?? [];
  if (due.length === 0) return null;
  return (
    <section aria-label="Seguimientos vencidos" className="space-y-2 rounded-md border-2 border-primary p-4">
      <h2 className="text-base font-semibold">Seguimientos vencidos</h2>
      <ul className="space-y-2 text-sm">
        {due.map((f) => (
          <li key={f.id} className="flex items-center justify-between gap-2">
            <span>
              {f.sourceTitle} · {f.overdue ? `venció el ${f.dueOn}` : 'hoy'}
            </span>
            <Button size="sm" onClick={() => onFollowUp(f.id)}>Hacer seguimiento</Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PendingVerification() {
  const q = usePendingVerification();
  const verify = useVerifyNote();
  const list = q.data ?? [];
  if (list.length === 0) return null;
  return (
    <section aria-label="Pendientes de verificar" className="space-y-2">
      <h2 className="text-base font-semibold">Pendientes de verificar</h2>
      <ul className="space-y-1 text-sm">
        {list.map(({ note, sourceTitle }) => (
          <li key={note.id} className="flex items-center justify-between gap-2">
            <span>
              <span className="text-muted-foreground">{sourceTitle}{note.display ? ` · ${note.display}` : ''} · </span>
              {note.body}
            </span>
            <Button size="sm" variant="outline" disabled={verify.isPending} onClick={() => verify.mutate(note.id)}>
              Marcar como verificada
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function History({ onConsolidate }: { onConsolidate: (sessionId: number) => void }) {
  const q = useVideoHistory();
  const rows = (q.data ?? []).filter((r) => r.status === 'completed');
  if (rows.length === 0) return null;
  return (
    <section aria-label="Historial de vídeo" className="space-y-2">
      <h2 className="text-base font-semibold">Historial</h2>
      <ul className="space-y-2 text-sm">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-2">
            <div>
              <p className="font-medium">{r.sourceTitle}</p>
              <p className="text-xs text-muted-foreground">
                {localDateTime(r.startedAt)} · {r.domainId} · Tiempo dedicado: {Math.round(r.activeSeconds / 60)} min
              </p>
              <p className="text-xs text-muted-foreground">
                Notas: {r.noteCount} · Actividades: {r.activityCount} · Tarjetas creadas: {r.cardCount}
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => onConsolidate(r.id)}>
              Consolidación
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function StartForm({ initialSourceId, onAddVideo, onStarted }: { initialSourceId?: number; onAddVideo?: () => void; onStarted: (sessionId: number, sourceId: number) => void }) {
  const sources = useLearningSources({ kind: 'video' });
  const profile = useLearningProfile();
  const [sourceId, setSourceId] = useState<number | null>(initialSourceId ?? null);
  const [domainId, setDomainId] = useState<string | null>(null);
  const [objective, setObjective] = useState('');
  const [mode, setMode] = useState<'interval' | 'continuous'>('interval');
  const [minutes, setMinutes] = useState('10');
  const [keys, setKeys] = useState<string[] | null>(null);
  const start = useStartVideoSession();

  const domains = profile.data?.catalog ?? [];
  const domain = domainId ?? domains[0]?.id ?? null;
  const setup = useVideoSetup(domain);
  const types = setup.data?.types ?? [];
  const chosen = keys ?? types.filter((t) => t.key === 'pause_recall' || t.key === 'predict').map((t) => t.key);
  const errors = start.error instanceof IpcError ? Object.fromEntries(start.error.issues.map((i) => [i.path, i.message])) : {};
  const general = start.error && !Object.keys(errors).length ? start.error.message : null;
  const videos = sources.data ?? [];

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (sourceId == null || !domain) return;
    start.mutate(
      {
        sourceId,
        domainId: domain,
        objective,
        pauseIntervalMinutes: mode === 'continuous' ? null : Number.parseInt(minutes, 10) || 0,
        activityKeys: mode === 'continuous' ? [] : chosen,
      },
      { onSuccess: (s) => onStarted(s.id, s.sourceId) },
    );
  };

  if (sources.isPending || profile.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (videos.length === 0) {
    return (
      <EmptyState icon={Clapperboard} title="Aún no has guardado vídeos" action={onAddVideo && <Button onClick={onAddVideo}>Añadir un vídeo</Button>}>
        Guarda un documental o una charla y míralo con pausas para recordar lo que acabas de ver.
      </EmptyState>
    );
  }
  return (
    <form onSubmit={submit} className="max-w-2xl space-y-4" aria-label="Nueva sesión de vídeo">
      <Field label="Vídeo" error={errors['sourceId']}>
        {(id) => (
          <Select id={id} value={sourceId ?? ''} onChange={(e) => setSourceId(e.target.value ? Number(e.target.value) : null)}>
            <option value="">Elige un vídeo…</option>
            {videos.map((v) => (
              <option key={v.id} value={v.id}>{v.title}</option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Dominio" error={errors['domainId']}>
        {(id) => (
          <Select id={id} value={domain ?? ''} onChange={(e) => { setDomainId(e.target.value); setKeys(null); }}>
            {domains.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Objetivo (opcional)" error={errors['objective']}>
        {(id, d) => <Textarea id={id} aria-describedby={d} rows={2} value={objective} onChange={(e) => setObjective(e.target.value)} />}
      </Field>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Cómo verlo</legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="mode" checked={mode === 'interval'} onChange={() => setMode('interval')} />
          Con pausas activas
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="mode" checked={mode === 'continuous'} onChange={() => setMode('continuous')} />
          Visionado continuo (sin pausas; puedes anotar y marcar)
        </label>
      </fieldset>
      {mode === 'interval' && (
        <>
          <Field
            label="Minutos entre pausas"
            hint={`Entre ${setup.data?.minPauseMinutes ?? 2} y ${setup.data?.maxPauseMinutes ?? 60}. El valor por defecto es una convención del producto, no un dato científico.`}
            error={errors['pauseIntervalMinutes']}
          >
            {(id, d) => <Input id={id} aria-describedby={d} className="w-24" inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} />}
          </Field>
          <fieldset className="space-y-1">
            <legend className="text-sm font-medium">Actividades en las pausas (rotan por turnos)</legend>
            {types.map((t) => (
              <label key={t.key} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={chosen.includes(t.key)}
                  onChange={(e) => setKeys(e.target.checked ? [...chosen, t.key] : chosen.filter((k) => k !== t.key))}
                />
                {t.label}
              </label>
            ))}
            {errors['activityKeys'] && <p role="alert" className="text-xs text-destructive">{errors['activityKeys']}</p>}
          </fieldset>
        </>
      )}
      {general && <p role="alert" className="text-sm text-destructive">{general}</p>}
      <Button type="submit" disabled={sourceId == null || start.isPending}>
        Empezar sesión
      </Button>
    </form>
  );
}
