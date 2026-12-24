import { Play, SlidersHorizontal } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Field, Input, Textarea } from '@/components/ui/field';
import { useTopics } from '@/features/knowledge/useOrganization';
import { flattenTree } from '@/features/knowledge/tree';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { localDateTime } from '@/features/practice/format';
import { domainClass } from '@/lib/domainTheme';
import { IpcError } from '@/lib/ipc/core';
import { counted } from '@/lib/plural';
import { ORIGIN_LABELS, type DailyPlan, type FocusOrigin, type FocusResults, type FocusSetup, type FocusStartInput, type PlanPreviewStage } from '@/lib/ipc/focus';
import { cn } from '@/lib/utils';
import { FocusSessionView } from './FocusSessionView';
import { FocusSummaryView, minutesOf } from './FocusSummary';
import { useDailyPlan, useFocusHistory, useFocusSession, useFocusSetup, useOpenSession, usePlanPreview, useStartSession } from './useFocus';

export interface FocusEntry {
  /** Card to study (button in the card detail); absent when launched from the calendar. */
  itemId?: number;
  itemTitle?: string;
  domainId: string;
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
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="page-title">Sesión a medida</h1>
        <p className="mt-2 text-lg text-muted-foreground">Estudio largo y sin distracciones, con las etapas que tú quieras.</p>
      </div>

      {open.data && (
        <Card role="region" aria-label="Sesión abierta" className="space-y-2">
          <CardTitle>{open.data.status === 'paused' ? 'Tienes una sesión en pausa' : 'Tienes una sesión en curso'}</CardTitle>
          <CardDescription>
            {open.data.domainName}, {minutesOf(open.data.activeSeconds)} min dedicados de {open.data.plannedMinutes}
          </CardDescription>
          <div>
            <Button onClick={() => onOpen(open.data!.id)}>{open.data.status === 'paused' ? 'Reanudar sesión' : 'Volver a la sesión'}</Button>
          </div>
        </Card>
      )}

      {!open.data && !open.isPending && !plan.isPending && (
        // The plan of the day is the default; a card or a calendar entry brings its own.
        <StartForm entry={entry} plan={!entry && plan.data?.status === 'ready' ? plan.data : null} onStarted={onOpen} />
      )}
      {!entry && plan.data?.status === 'unavailable' && <p className="text-muted-foreground">{plan.data.reason}</p>}
      <History onSummary={onSummary} />
    </div>
  );
}

/** What the session has to show, without figures that do not exist. */
const demonstrated = (r: FocusResults) =>
  [
    r.reviewsCompleted > 0 && `${r.reviewsSuccess} de ${counted(r.reviewsCompleted, 'acierto', 'aciertos')}`,
    r.productionsSuccess > 0 && counted(r.productionsSuccess, 'producción completa', 'producciones completas'),
  ].filter((x) => x !== false);

function History({ onSummary }: { onSummary: (id: number) => void }) {
  const history = useFocusHistory();
  const done = history.data?.filter((h) => h.status === 'completed') ?? [];
  if (done.length === 0) return null;
  return (
    <details>
      <summary className="inline-block min-h-11 cursor-pointer py-2.5 font-semibold">Sesiones anteriores ({done.length})</summary>
      <ul className="mt-2 grid gap-2">
        {done.map((h) => (
          <li key={h.id}>
            <button type="button" className="w-full rounded-2xl bg-muted px-5 py-3 text-left hover:bg-border" onClick={() => onSummary(h.id)}>
              <span className="font-semibold">
                {h.domainName}
                {h.topicName ? `, «${h.topicName}»` : ''}
                {h.itemTitle ? `, «${h.itemTitle}»` : ''}
              </span>
              <span className="block text-[15px] text-muted-foreground">
                {[localDateTime(h.startedAt), `${minutesOf(h.activeSeconds)} min`, ...demonstrated(h.results)].join('. ')}.
              </span>
            </button>
          </li>
        ))}
      </ul>
    </details>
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
  const [origin, setOrigin] = useState<FocusOrigin>(plan ? 'daily_plan' : entry?.itemId ? 'card' : 'domain');
  const [topicId, setTopicId] = useState<number | null>(null);
  const [objective, setObjective] = useState(entry?.objective ?? '');
  const [minutes, setMinutes] = useState<number | null>(plan?.minutes ?? entry?.minutes ?? null);
  const [custom, setCustom] = useState('');
  const [choices, setChoices] = useState<Record<string, StageChoice> | null>(null);
  const [customise, setCustomise] = useState(false);
  const start = useStartSession();

  const total = minutes ?? setup.data?.defaultMinutes ?? 25;
  const stages = useMemo(() => setup.data?.stages ?? [], [setup.data]);
  // The stages of the plan belong to its domain.
  const picked = choices ?? defaultChoices(setup.data, current === plan?.domainId ? plan?.stages : undefined);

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
    if (o === 'card' && !entry?.itemId) return 'Abre una tarjeta en la Biblioteca y pulsa «Estudiar en una sesión».';
    if (o === 'card' && entry?.itemId && entry.domainId !== current) return 'La tarjeta es de otro dominio.';
    if (o === 'review_queue' && setup.data?.dueCount === 0) return 'No hay repasos vencidos en este dominio.';
    if (o === 'daily_plan' && plan?.domainId !== current) return 'Hoy no hay un plan para este dominio.';
    return null;
  };

  const chooseDomain = (id: string) => {
    setDomainId(id);
    setChoices(null);
    setTopicId(null);
    setOrigin(id === plan?.domainId ? 'daily_plan' : entry?.itemId && entry.domainId === id ? 'card' : 'domain');
  };

  return (
    <form
      aria-label="Nueva sesión"
      className={cn('grid gap-6 rounded-3xl bg-domain-soft p-8', domainClass(current))}
      onSubmit={(e) => {
        e.preventDefault();
        if (input && preview.data) start.mutate(input, { onSuccess: (s) => onStarted(s.id) });
      }}
    >
      <div role="group" aria-label="Qué quieres estudiar" className="grid gap-3">
        <h2 className="text-xl font-bold">Qué quieres estudiar</h2>
        <div className="flex flex-wrap gap-2">
          {domains.map((d) => (
            <button
              key={d.id}
              type="button"
              aria-pressed={d.id === current}
              onClick={() => chooseDomain(d.id)}
              className={cn('min-h-11 rounded-xl px-5 text-[15px] font-semibold', d.id === current ? 'bg-domain text-domain-on' : 'bg-background hover:bg-muted')}
            >
              {d.name}
            </button>
          ))}
        </div>
        {origin === 'card' && entry?.itemId && <p>Tarjeta: {entry.itemTitle}</p>}
        {origin === 'daily_plan' && plan && (
          <details>
            <summary className="cursor-pointer">Es la propuesta de hoy. Ver por qué</summary>
            <ul className="mt-2 list-disc pl-5">
              {plan.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </details>
        )}
      </div>

      <div role="group" aria-label="Cuánto tiempo" className="grid gap-3">
        <h2 className="text-xl font-bold">Cuánto tiempo</h2>
        <div className="flex flex-wrap items-center gap-2">
          {[...new Set([...(setup.data?.presetMinutes ?? [15, 25, 45, 60]), ...(custom === '' ? [total] : [])])]
            .sort((a, b) => a - b)
            .map((m) => {
              const on = total === m && custom === '';
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setMinutes(m);
                    setCustom('');
                  }}
                  className={cn('min-h-11 rounded-xl px-5 text-[15px] font-semibold', on ? 'bg-domain text-domain-on' : 'bg-background hover:bg-muted')}
                >
                  {m} min
                </button>
              );
            })}
        </div>
      </div>

      {preview.data && <StageBar stages={preview.data} />}

      {(previewError ?? startError) && (
        <p role="alert" className="rounded-xl bg-background px-4 py-3 text-destructive">
          {(startError ?? previewError)!.message}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="lg" disabled={!input || !preview.data || start.isPending}>
          <Play className="fill-current" /> Empezar sesión
        </Button>
        <Button variant="ghost" aria-expanded={customise} className="hover:bg-background/60" onClick={() => setCustomise((v) => !v)}>
          <SlidersHorizontal /> Personalizar
        </Button>
      </div>

      {customise && (
        <div className="grid gap-5 rounded-2xl bg-background p-6">
          <fieldset>
            <legend className="mb-2 font-semibold">Empezar desde</legend>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {(['domain', 'topic', 'card', 'review_queue', 'objective', 'daily_plan'] as FocusOrigin[]).map((o) => {
                const why = originDisabled(o);
                return (
                  <label key={o} className={cn('flex items-center gap-1.5', why && 'text-muted-foreground')} title={why ?? undefined}>
                    <input type="radio" name="origin" checked={origin === o} disabled={!!why} onChange={() => setOrigin(o)} />
                    {ORIGIN_LABELS[o]}
                    {o === 'review_queue' && setup.data ? ` (${setup.data.dueCount})` : ''}
                  </label>
                );
              })}
            </div>
            {setup.data?.dueCount === 0 && <p className="mt-1 text-sm text-muted-foreground">Cola de repaso: {originDisabled('review_queue')}</p>}
          </fieldset>
          {(origin === 'topic' || origin === 'objective') && current && (
            <TopicSelect domainId={current} value={topicId} onChange={setTopicId} optional={origin === 'objective'} />
          )}
          {origin === 'objective' && (
            <Field label="Objetivo de aprendizaje" error={startError?.issues.find((i) => i.path === 'objective')?.message}>
              {(id, d) => <Textarea id={id} aria-describedby={d} value={objective} onChange={(e) => setObjective(e.target.value)} />}
            </Field>
          )}
          <label className="flex items-center gap-2">
            <span className="font-semibold">Otra duración</span>
            <Input
              className="w-24"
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
            min
          </label>
          <fieldset className="space-y-2">
            <legend className="mb-2 font-semibold">Etapas (ninguna es obligatoria)</legend>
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
          </fieldset>
        </div>
      )}
    </form>
  );
}

/** How the time is shared out: one part per stage, as wide as its minutes. */
function StageBar({ stages }: { stages: PlanPreviewStage[] }) {
  return (
    <ol className="flex gap-1.5" data-testid="plan-preview" aria-label="Reparto del tiempo">
      {stages.map((s) => (
        <li key={s.position} className="grid min-w-0 content-start gap-1.5" style={{ flex: `${s.minutes} 1 0` }}>
          <span aria-hidden className="h-3 rounded-full bg-domain" />
          <span className="text-[15px] leading-tight">
            <span className="font-semibold">{s.label}</span> {s.minutes} min
          </span>
        </li>
      ))}
    </ol>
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
