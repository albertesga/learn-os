import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Field, Input, Textarea } from '@/components/ui/field';
import { useTopics } from '@/features/knowledge/useOrganization';
import { flattenTree } from '@/features/knowledge/tree';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { localDateTime } from '@/features/practice/format';
import { IpcError } from '@/lib/ipc/core';
import { ORIGIN_LABELS, type DailyPlan, type FocusOrigin, type FocusSetup, type FocusStartInput } from '@/lib/ipc/focus';
import { cn } from '@/lib/utils';
import { FocusSessionView } from './FocusSessionView';
import { FocusSummaryView, minutesOf } from './FocusSummary';
import { useDailyPlan, useFocusHistory, useFocusSession, useFocusSetup, useOpenSession, usePlanPreview, useStartSession } from './useFocus';

export interface FocusEntry {
  /** Card to study (button in the card detail); absent when launched from the calendar. */
  itemId?: number;
  itemTitle?: string;
  domainId: string;
  /** Topic to study (starter path module from the daily plan). */
  topicId?: number;
  /** Prefilled from a calendar entry. */
  minutes?: number;
  objective?: string;
}

interface Props {
  /** Start from a card (button in the card detail). */
  entry?: FocusEntry;
  /** Hides the app shell while a session runs (distraction-free mode). */
  onImmersiveChange?: (on: boolean) => void;
}

type View = { kind: 'home' } | { kind: 'session'; id: number } | { kind: 'summary'; id: number };

/** Focus sessions: daily plan, start form, open session and history. */
export function FocusHome({ entry, onImmersiveChange }: Props) {
  const [view, setView] = useState<View>({ kind: 'home' });
  useEffect(() => {
    onImmersiveChange?.(view.kind === 'session');
  }, [view.kind, onImmersiveChange]);
  useEffect(() => () => onImmersiveChange?.(false), [onImmersiveChange]);

  if (view.kind === 'session') {
    return (
      <FocusSessionView
        sessionId={view.id}
        onExit={() => setView({ kind: 'home' })}
        onCompleted={(id) => setView({ kind: 'summary', id })}
      />
    );
  }
  if (view.kind === 'summary') return <SummaryLoader id={view.id} onBack={() => setView({ kind: 'home' })} />;
  return <Home entry={entry} onOpen={(id) => setView({ kind: 'session', id })} onSummary={(id) => setView({ kind: 'summary', id })} />;
}

function SummaryLoader({ id, onBack }: { id: number; onBack: () => void }) {
  const s = useFocusSession(id);
  if (s.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (s.isError) return <p role="alert" className="text-destructive">{s.error.message}</p>;
  return <FocusSummaryView session={s.data} onBack={onBack} />;
}

function Home({ entry, onOpen, onSummary }: { entry?: FocusEntry; onOpen: (id: number) => void; onSummary: (id: number) => void }) {
  const open = useOpenSession();
  const plan = useDailyPlan();
  const history = useFocusHistory();
  const [fromPlan, setFromPlan] = useState<DailyPlan | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Sesión Focus</h1>
        <p className="text-sm text-muted-foreground">Estudio profundo en un lugar tranquilo. Las etapas son opcionales.</p>
      </div>

      {open.data && (
        <Card role="region" aria-label="Sesión abierta" className="space-y-2">
          <CardTitle>{open.data.status === 'paused' ? 'Tienes una sesión en pausa' : 'Tienes una sesión en curso'}</CardTitle>
          <CardDescription>
            {open.data.domainName} · {ORIGIN_LABELS[open.data.origin]} · {minutesOf(open.data.activeSeconds)} min dedicados de {open.data.plannedMinutes}
          </CardDescription>
          <div>
            <Button onClick={() => onOpen(open.data!.id)}>{open.data.status === 'paused' ? 'Reanudar sesión' : 'Volver a la sesión'}</Button>
          </div>
        </Card>
      )}

      {!open.data && plan.data && <PlanCard plan={plan.data} onUse={() => setFromPlan(plan.data)} />}

      {!open.data && !open.isPending && (
        <StartForm key={fromPlan ? 'plan' : 'manual'} entry={entry} plan={fromPlan?.status === 'ready' ? fromPlan : null} onStarted={onOpen} />
      )}

      <section className="space-y-2" aria-label="Historial">
        <h2 className="text-lg font-semibold">Historial</h2>
        {history.data?.length === 0 && <p className="text-sm text-muted-foreground">Aún no hay sesiones.</p>}
        <ul className="space-y-2">
          {history.data
            ?.filter((h) => h.status === 'completed')
            .map((h) => (
              <li key={h.id}>
                <button type="button" className="w-full rounded-md border bg-card p-3 text-left text-sm hover:bg-muted" onClick={() => onSummary(h.id)}>
                  <span className="font-medium">{localDateTime(h.startedAt)}</span> · {h.domainName} · {ORIGIN_LABELS[h.origin]}
                  {h.topicName ? ` «${h.topicName}»` : ''}
                  {h.itemTitle ? ` «${h.itemTitle}»` : ''}
                  <span className="block text-muted-foreground">
                    Tiempo dedicado: {minutesOf(h.activeSeconds)} min · Aprendizaje demostrado: {h.results.reviewsSuccess} de {h.results.reviewsCompleted}{' '}
                    recuperaciones y reconocimientos acertados, {h.results.productionsSuccess} producciones completas
                  </span>
                </button>
              </li>
            ))}
        </ul>
      </section>
    </div>
  );
}

function PlanCard({ plan, onUse }: { plan: DailyPlan; onUse: () => void }) {
  if (plan.status === 'unavailable') {
    return (
      <Card role="region" aria-label="Plan diario">
        <CardTitle>Plan diario</CardTitle>
        <CardDescription>{plan.reason}</CardDescription>
      </Card>
    );
  }
  return (
    <Card role="region" aria-label="Plan diario" className="space-y-2">
      <CardTitle>
        Plan recomendado para hoy: {plan.domainName}, {plan.minutes} min
      </CardTitle>
      <ul className="list-disc pl-5 text-sm text-muted-foreground">
        {plan.reasons.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <div>
        <Button variant="outline" size="sm" onClick={onUse}>
          Usar este plan
        </Button>
      </div>
    </Card>
  );
}

interface StageChoice {
  on: boolean;
  methodKey: string | null;
  minutes: string;
}

function StartForm({ entry, plan, onStarted }: { entry?: FocusEntry; plan: Extract<DailyPlan, { status: 'ready' }> | null; onStarted: (id: number) => void }) {
  const profile = useLearningProfile();
  const domains = profile.data?.catalog ?? [];
  const [domainId, setDomainId] = useState<string | null>(plan?.domainId ?? entry?.domainId ?? null);
  const current = domainId ?? domains[0]?.id ?? null;
  const setup = useFocusSetup(current);
  const [origin, setOrigin] = useState<FocusOrigin>(plan ? 'daily_plan' : entry?.itemId ? 'card' : entry?.topicId ? 'topic' : 'domain');
  const [topicId, setTopicId] = useState<number | null>(entry?.topicId ?? null);
  const [objective, setObjective] = useState(entry?.objective ?? '');
  const [minutes, setMinutes] = useState<number | null>(plan?.minutes ?? entry?.minutes ?? null);
  const [custom, setCustom] = useState('');
  const [choices, setChoices] = useState<Record<string, StageChoice> | null>(null);
  const start = useStartSession();

  const total = minutes ?? setup.data?.defaultMinutes ?? 25;
  const stages = useMemo(() => setup.data?.stages ?? [], [setup.data]);
  const picked = choices ?? defaultChoices(setup.data, plan?.stages);

  const input: FocusStartInput | null = current
    ? {
        domainId: current,
        origin,
        topicId: origin === 'topic' || origin === 'objective' ? topicId : null,
        itemId: origin === 'card' ? (entry?.itemId ?? null) : null,
        objective,
        plannedMinutes: total,
        stages: stages
          .filter((s) => picked[s.key]?.on)
          .map((s) => {
            const c = picked[s.key]!;
            const m = Number.parseInt(c.minutes, 10);
            return { stage: s.key, methodKey: s.offersMethods ? c.methodKey : null, minutes: Number.isFinite(m) && m > 0 ? m : null };
          }),
      }
    : null;
  const preview = usePlanPreview(setup.data ? input : null);
  const previewError = preview.error instanceof IpcError ? preview.error : null;
  const startError = start.error instanceof IpcError ? start.error : null;

  const setChoice = (key: string, patch: Partial<StageChoice>) =>
    setChoices({ ...picked, [key]: { ...picked[key]!, ...patch } });

  if (profile.isPending) return <p className="text-muted-foreground">Cargando…</p>;

  const originDisabled = (o: FocusOrigin): string | null => {
    if (o === 'card' && !entry?.itemId) return 'Abre una tarjeta en la Biblioteca y pulsa «Sesión Focus».';
    if (o === 'card' && entry?.itemId && entry.domainId !== current) return 'La tarjeta es de otro dominio.';
    if (o === 'review_queue' && setup.data?.dueCount === 0) return 'No hay repasos vencidos en este dominio.';
    if (o === 'daily_plan' && !plan) return 'Pulsa «Usar este plan» en el plan diario.';
    return null;
  };

  return (
    <Card className="space-y-5" role="form" aria-label="Nueva sesión">
      <CardTitle>Nueva sesión</CardTitle>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm">
          <span className="mb-1 block font-medium">Dominio</span>
          <select
            className="w-full rounded-md border bg-card px-2 py-2"
            value={current ?? ''}
            onChange={(e) => {
              setDomainId(e.target.value);
              setChoices(null);
              setTopicId(null);
            }}
          >
            {domains.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="text-sm">
          <legend className="mb-1 font-medium">Empezar desde</legend>
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            {(['domain', 'topic', 'card', 'review_queue', 'objective', 'daily_plan'] as FocusOrigin[]).map((o) => {
              const why = originDisabled(o);
              return (
                <label key={o} className={cn('flex items-center gap-1', why && 'text-muted-foreground')} title={why ?? undefined}>
                  <input type="radio" name="origin" checked={origin === o} disabled={!!why} onChange={() => setOrigin(o)} />
                  {ORIGIN_LABELS[o]}
                  {o === 'review_queue' && setup.data ? ` (${setup.data.dueCount})` : ''}
                </label>
              );
            })}
          </div>
          {origin === 'card' && entry?.itemId && <p className="mt-1 text-muted-foreground">Tarjeta: {entry.itemTitle}</p>}
          {setup.data?.dueCount === 0 && <p className="mt-1 text-xs text-muted-foreground">Cola de repaso: {originDisabled('review_queue')}</p>}
        </fieldset>
      </div>

      {(origin === 'topic' || origin === 'objective') && current && (
        <TopicSelect domainId={current} value={topicId} onChange={setTopicId} optional={origin === 'objective'} />
      )}
      {origin === 'objective' && (
        <Field label="Objetivo de aprendizaje" error={startError?.issues.find((i) => i.path === 'objective')?.message}>
          {(id, d) => <Textarea id={id} aria-describedby={d} value={objective} onChange={(e) => setObjective(e.target.value)} />}
        </Field>
      )}

      <fieldset className="space-y-2 text-sm">
        <legend className="font-medium">Duración</legend>
        <div className="flex flex-wrap items-center gap-2">
          {(setup.data?.presetMinutes ?? [15, 25, 45, 60]).map((m) => (
            <Button
              key={m}
              size="sm"
              variant={total === m && custom === '' ? 'default' : 'outline'}
              aria-pressed={total === m && custom === ''}
              onClick={() => {
                setMinutes(m);
                setCustom('');
              }}
            >
              {m} min
            </Button>
          ))}
          <label className="flex items-center gap-1">
            Personalizada
            <Input
              className="w-20"
              type="number"
              min={setup.data?.minMinutes ?? 5}
              max={setup.data?.maxMinutes ?? 240}
              aria-label="Minutos personalizados"
              value={custom}
              onChange={(e) => {
                setCustom(e.target.value);
                const n = Number.parseInt(e.target.value, 10);
                setMinutes(Number.isFinite(n) ? n : null);
              }}
            />
          </label>
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Etapas (ninguna es obligatoria)</legend>
        <ul className="space-y-2">
          {stages.map((s) => {
            const c = picked[s.key];
            const planned = preview.data?.find((p) => p.stage === s.key);
            return (
              <li key={s.key} className="flex flex-wrap items-center gap-3 rounded-md border p-2 text-sm">
                <label className="flex min-w-40 items-center gap-2 font-medium">
                  <input type="checkbox" checked={!!c?.on} onChange={(e) => setChoice(s.key, { on: e.target.checked })} />
                  {s.label}
                </label>
                <span className="flex-1 text-xs text-muted-foreground">{s.description}</span>
                {s.offersMethods && c?.on && (
                  <select
                    aria-label={`Actividad de ${s.label}`}
                    className="rounded-md border bg-card px-2 py-1"
                    value={c.methodKey ?? ''}
                    onChange={(e) => setChoice(s.key, { methodKey: e.target.value })}
                  >
                    {s.methods.map((m) => (
                      <option key={m.key} value={m.key}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                )}
                {c?.on && (
                  <label className="flex items-center gap-1 text-xs">
                    <Input
                      className="w-16"
                      type="number"
                      min={1}
                      aria-label={`Minutos de ${s.label}`}
                      placeholder={planned ? String(planned.minutes) : ''}
                      value={c.minutes}
                      onChange={(e) => setChoice(s.key, { minutes: e.target.value })}
                    />
                    min
                  </label>
                )}
              </li>
            );
          })}
        </ul>
        {preview.data && (
          <p className="text-xs text-muted-foreground" data-testid="plan-preview">
            Reparto: {preview.data.map((p) => `${p.label} ${p.minutes} min`).join(' · ')}
          </p>
        )}
      </fieldset>

      {(previewError ?? startError) && (
        <p role="alert" className="text-sm text-destructive">
          {(startError ?? previewError)!.message}
        </p>
      )}
      <Button
        disabled={!input || !preview.data || start.isPending}
        onClick={() => input && start.mutate(input, { onSuccess: (s) => onStarted(s.id) })}
      >
        Empezar sesión
      </Button>
    </Card>
  );
}

function defaultChoices(setup: FocusSetup | undefined, planStages?: string[]): Record<string, StageChoice> {
  const out: Record<string, StageChoice> = {};
  const defaults = planStages ?? ['warm_up', 'retrieval', 'application', 'reflection'];
  for (const s of setup?.stages ?? []) {
    out[s.key] = { on: defaults.includes(s.key) && (!s.offersMethods || s.methods.length > 0), methodKey: s.methods[0]?.key ?? null, minutes: '' };
  }
  return out;
}

function TopicSelect({ domainId, value, onChange, optional }: { domainId: string; value: number | null; onChange: (id: number | null) => void; optional: boolean }) {
  const topics = useTopics();
  const flat = flattenTree(topics.data ?? []).filter((t) => !t.domainId || t.domainId === domainId);
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium">Tema{optional ? ' (opcional)' : ''}</span>
      <select
        className="w-full rounded-md border bg-card px-2 py-2"
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
      >
        <option value="">{optional ? 'Todo el dominio' : 'Elige un tema'}</option>
        {flat.map((t) => (
          <option key={t.id} value={t.id}>
            {t.path}
          </option>
        ))}
      </select>
      {flat.length === 0 && <span className="text-xs text-muted-foreground">No hay temas en este dominio. Créalos en la Biblioteca.</span>}
    </label>
  );
}
