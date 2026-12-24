import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs } from '@/components/ui/tabs';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import type { ReviewQueue } from '@/lib/ipc/review';
import { SkillsPanel } from './SkillsPanel';
import { ReviewSession } from './ReviewSession';
import { usePostpone, useReviewQueue } from './useReview';

type Tab = 'today' | 'skills' | 'deferred';
const TABS = [
  { id: 'today', label: 'Hoy' },
  { id: 'skills', label: 'Habilidades' },
  { id: 'deferred', label: 'Aplazados' },
] as const;

/** Daily review: what is due within the limits, what was left for later and why. */
export function ReviewHome({ onOpenSettings }: { onOpenSettings?: () => void } = {}) {
  const profile = useLearningProfile();
  const [domainId, setDomainId] = useState<string>('');
  const [tab, setTab] = useState<Tab>('today');
  const [running, setRunning] = useState(false);
  const queue = useReviewQueue(domainId || null);
  const domains = profile.data?.catalog ?? [];

  if (running && queue.data) {
    return <ReviewSession items={queue.data.items} onFinish={() => setRunning(false)} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">Repasar</h1>
          <p className="text-sm text-muted-foreground">Intenta recordar antes de ver la respuesta. Cada pregunta tiene su propio calendario.</p>
        </div>
        <label className="text-sm">
          <span className="mr-2">Dominio</span>
          <select className="rounded-md border bg-card px-2 py-1" value={domainId} onChange={(e) => setDomainId(e.target.value)}>
            <option value="">Todos</option>
            {domains.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Tabs label="Secciones del repaso" tabs={TABS} value={tab} onChange={setTab} />
      {tab === 'skills' && <SkillsPanel domainId={domainId} />}
      {tab !== 'skills' && queue.isPending && <p className="text-muted-foreground">Cargando…</p>}
      {tab !== 'skills' && queue.isError && (
        <p role="alert" className="text-destructive">
          {queue.error.message}
        </p>
      )}
      {tab === 'today' && queue.data && <Today queue={queue.data} domainId={domainId} onStart={() => setRunning(true)} onOpenSettings={onOpenSettings} />}
      {tab === 'deferred' && queue.data && <Deferred queue={queue.data} />}
    </div>
  );
}

function Today({ queue: q, domainId, onStart, onOpenSettings }: { queue: ReviewQueue; domainId: string; onStart: () => void; onOpenSettings?: () => void }) {
  const postpone = usePostpone();
  const news = q.items.filter((i) => i.isNew).length;
  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-4">
          <Stat label="Para hoy" value={q.items.length} />
          <Stat label="Preguntas nuevas" value={news} />
          <Stat label="Vencidas en total" value={q.dueTotal} />
          <Stat label="Hechas hoy" value={q.doneToday.reviews} />
        </div>
        {q.explanation && <p className="rounded-md bg-muted p-3 text-sm">{q.explanation}</p>}
        {q.catchUpDays !== null && q.catchUpDays > 1 && (
          <p className="text-sm text-muted-foreground">
            Al ritmo actual tardarías unos {q.catchUpDays} días en ponerte al día (estimación con tus límites).
          </p>
        )}
        {q.window.hasWindows && !q.window.inside && (
          <p className="text-sm text-muted-foreground">
            Estás fuera de tu ventana preferida
            {q.window.nextStart ? ` (la próxima empieza ${q.window.nextStart[0] === 0 ? 'hoy' : 'mañana'} a las ${q.window.nextStart[1]})` : ''}. Puedes repasar igualmente.
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button onClick={onStart} disabled={q.items.length === 0}>
            Empezar repaso ({q.items.length})
          </Button>
          <Button
            variant="outline"
            disabled={q.items.length === 0 || postpone.isPending}
            onClick={() => postpone.mutate({ scope: 'today', days: 1, ...(domainId ? { domainId } : {}) })}
          >
            Aplazar lo de hoy a mañana
          </Button>
          {onOpenSettings && (
            <Button variant="ghost" onClick={onOpenSettings}>
              Cambiar límites
            </Button>
          )}
        </div>
        {q.items.length === 0 && <p className="text-sm text-muted-foreground">No hay nada que repasar ahora.</p>}
        {postpone.isSuccess && <p className="text-sm text-muted-foreground">Aplazadas {postpone.data.postponed}. Aplazar no cuenta como repasar.</p>}
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-2xl font-semibold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function Deferred({ queue: q }: { queue: ReviewQueue }) {
  const postpone = usePostpone();
  return (
    <div className="space-y-4">
      <Card className="space-y-2">
        <h2 className="text-base font-semibold">Dejado para otro día por los límites</h2>
        {q.deferredCounts.length === 0 && <p className="text-sm text-muted-foreground">Nada: todo lo pendiente cabe hoy.</p>}
        <ul className="space-y-1 text-sm">
          {q.deferredCounts.map((c) => (
            <li key={c.reason}>
              <strong>{c.count}</strong> · {c.label}
            </li>
          ))}
        </ul>
        {q.deferred.length > 0 && (
          <details>
            <summary className="cursor-pointer text-sm underline">Ver preguntas</summary>
            <ul className="mt-2 space-y-1 text-sm">
              {q.deferred.map((d) => (
                <li key={d.promptId} className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {d.itemTitle}: {d.prompt}
                    <span className="ml-2 text-xs text-muted-foreground">{d.reasonLabel}</span>
                  </span>
                  <Button size="sm" variant="ghost" disabled={postpone.isPending} onClick={() => postpone.mutate({ scope: 'prompt', id: d.promptId, days: 1 })}>
                    Aplazar a mañana
                  </Button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </Card>
      <Card className="space-y-2">
        <h2 className="text-base font-semibold">Aplazadas por ti</h2>
        {q.postponed.length === 0 && <p className="text-sm text-muted-foreground">No hay preguntas aplazadas.</p>}
        <ul className="space-y-1 text-sm">
          {q.postponed.map((p) => (
            <li key={p.promptId}>
              {p.itemTitle}: {p.prompt} <span className="text-xs text-muted-foreground">· hasta {p.until.slice(0, 10)}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
