import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { useLearningSources } from '@/features/sources/useSources';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { IpcError } from '@/lib/ipc/core';
import { SessionExtras, SessionIdContext } from './SessionPanel';
import { useOpenVideoSession, useStartVideoSession, useVideoSetup } from './useVideoSessions';
import { VideoPlayerView } from './VideoPlayerView';

type View = { kind: 'home' } | { kind: 'watch'; sessionId: number; sourceId: number };

/** Active video sessions: start one on a saved video, resume the open one. */
export function VideoSessionsHome({ initialSourceId }: { initialSourceId?: number }) {
  const [view, setView] = useState<View>({ kind: 'home' });
  const [done, setDone] = useState(false);
  if (view.kind === 'watch') {
    return (
      <SessionIdContext.Provider
        value={{
          id: view.sessionId,
          onFinished: () => {
            setDone(true);
            setView({ kind: 'home' });
          },
        }}
      >
        <VideoPlayerView sourceId={view.sourceId} onBack={() => setView({ kind: 'home' })} extras={SessionExtras} />
      </SessionIdContext.Provider>
    );
  }
  return (
    <Home
      initialSourceId={initialSourceId}
      done={done}
      onOpen={(sessionId, sourceId) => {
        setDone(false);
        setView({ kind: 'watch', sessionId, sourceId });
      }}
    />
  );
}

function Home({ initialSourceId, done, onOpen }: { initialSourceId?: number; done: boolean; onOpen: (sessionId: number, sourceId: number) => void }) {
  const open = useOpenVideoSession();
  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Vídeo</h1>
        <p className="text-sm text-muted-foreground">Mira con pausas activas: predice, recuerda y anota en lugar de solo ver.</p>
      </header>
      {done && <p role="status" className="rounded-md border bg-muted px-3 py-2 text-sm">Sesión terminada. Tus notas y marcas quedan en la fuente.</p>}
      {open.isPending ? (
        <p className="text-muted-foreground">Cargando…</p>
      ) : open.data ? (
        <Card className="space-y-2 p-4">
          <CardTitle>Sesión abierta</CardTitle>
          <CardDescription>
            {open.data.sourceTitle} · {open.data.status === 'active' ? 'en curso' : 'pausada'}
          </CardDescription>
          <Button onClick={() => onOpen(open.data!.id, open.data!.sourceId)}>Reanudar sesión</Button>
        </Card>
      ) : (
        <StartForm initialSourceId={initialSourceId} onStarted={onOpen} />
      )}
    </section>
  );
}

function StartForm({ initialSourceId, onStarted }: { initialSourceId?: number; onStarted: (sessionId: number, sourceId: number) => void }) {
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
    return <p className="rounded-md border bg-muted p-4 text-sm">Aún no tienes fuentes de vídeo. Añade una en la sección Fuentes (tipo Vídeo) y vuelve aquí.</p>;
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
