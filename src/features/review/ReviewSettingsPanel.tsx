import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/field';
import { IpcError } from '@/lib/ipc/core';
import { KNOWLEDGE_STATES, KNOWLEDGE_STATE_LABELS, isDeclarative } from '@/lib/ipc/retrieval';
import type { ConsolidationPolicy, ReviewSettings } from '@/lib/ipc/review';
import { usePolicies, useReviewSettings, useUpdatePolicy, useUpdateReviewSettings } from './useReview';

const errorText = (e: unknown) =>
  e instanceof IpcError && e.issues.length > 0 ? e.issues.map((i) => i.message).join(' ') : e instanceof Error ? e.message : 'Error';

export function ReviewSettingsPanel() {
  const settings = useReviewSettings();
  const policies = usePolicies();
  if (settings.isPending || policies.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (settings.isError) return <p role="alert" className="text-destructive">{settings.error.message}</p>;
  return (
    <div className="space-y-6">
      <LoadForm initial={settings.data} />
      <Policies policies={policies.data ?? []} />
    </div>
  );
}

function LoadForm({ initial }: { initial: ReviewSettings }) {
  const update = useUpdateReviewSettings();
  const [v, setV] = useState({
    reviews: String(initial.maxReviewsPerDay),
    minutes: String(initial.maxMinutesPerDay),
    news: String(initial.newPerDay),
    retention: String(initial.desiredRetention),
    start: initial.windows[0]?.start ?? '',
    end: initial.windows[0]?.end ?? '',
  });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((x) => ({ ...x, [k]: e.target.value }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    update.mutate({
      ...initial,
      maxReviewsPerDay: Number(v.reviews),
      maxMinutesPerDay: Number(v.minutes),
      newPerDay: Number(v.news),
      desiredRetention: Number(v.retention),
      windows: v.start && v.end ? [{ start: v.start, end: v.end }] : [],
    });
  };
  return (
    <Card>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <CardTitle>Carga de repasos</CardTitle>
          <CardDescription>
            Valores por defecto de la app (convenciones configurables, no recomendaciones científicas). Lo que no quepa se aplaza y se te explica.
          </CardDescription>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Repasos máximos al día">{(id) => <Input id={id} type="number" min={1} value={v.reviews} onChange={set('reviews')} />}</Field>
          <Field label="Minutos máximos al día">{(id) => <Input id={id} type="number" min={1} value={v.minutes} onChange={set('minutes')} />}</Field>
          <Field label="Preguntas nuevas al día">{(id) => <Input id={id} type="number" min={0} value={v.news} onChange={set('news')} />}</Field>
          <Field label="Retención deseada (0,70–0,97)" hint="Más alta = repasos más frecuentes. Es un parámetro del modelo FSRS.">
            {(id, d) => <Input id={id} aria-describedby={d} type="number" step="0.01" min={0.7} max={0.97} value={v.retention} onChange={set('retention')} />}
          </Field>
          <Field label="Ventana preferida: desde" hint="Solo orientativa; la cola no se bloquea fuera de ella.">
            {(id, d) => <Input id={id} aria-describedby={d} type="time" value={v.start} onChange={set('start')} />}
          </Field>
          <Field label="Ventana preferida: hasta">{(id) => <Input id={id} type="time" value={v.end} onChange={set('end')} />}</Field>
        </div>
        {update.isError && (
          <p role="alert" className="text-sm text-destructive">
            {errorText(update.error)}
          </p>
        )}
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={update.isPending}>
            Guardar
          </Button>
          {update.isSuccess && <span className="text-sm text-muted-foreground">Guardado</span>}
        </div>
      </form>
    </Card>
  );
}

function Policies({ policies }: { policies: ConsolidationPolicy[] }) {
  return (
    <Card className="space-y-4">
      <div>
        <CardTitle>Política de consolidación</CardTitle>
        <CardDescription>
          Qué evidencia pides para marcar una tarjeta como «Consolidada». Es una regla tuya, no una certeza científica: la app muestra la evidencia,
          no certifica que algo esté memorizado.
        </CardDescription>
      </div>
      <ul className="space-y-3">
        {policies.map((p) => (
          <PolicyRow key={`${p.domainId ?? '*'}:${p.cardTypeKey ?? '*'}`} policy={p} />
        ))}
      </ul>
    </Card>
  );
}

function PolicyRow({ policy }: { policy: ConsolidationPolicy }) {
  const update = useUpdatePolicy();
  const [draft, setDraft] = useState(policy);
  const toggle = (s: ConsolidationPolicy['requiredStates'][number]) =>
    setDraft((d) => ({ ...d, requiredStates: d.requiredStates.includes(s) ? d.requiredStates.filter((x) => x !== s) : [...d.requiredStates, s] }));
  const name = policy.domainId ? `${policy.domainId} · ${policy.cardTypeKey ?? 'todos los tipos'}` : 'General';
  return (
    <li className="space-y-2 rounded-md border p-3">
      <p className="text-sm font-medium">{name}</p>
      <fieldset className="flex flex-wrap gap-3 text-sm">
        <legend className="sr-only">Estados exigidos para {name}</legend>
        {KNOWLEDGE_STATES.filter(isDeclarative).map((s) => (
          <label key={s} className="flex items-center gap-1">
            <input type="checkbox" checked={draft.requiredStates.includes(s)} onChange={() => toggle(s)} />
            {KNOWLEDGE_STATE_LABELS[s]}
          </label>
        ))}
      </fieldset>
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <label className="flex items-center gap-2">
          Días sin repasar para el acierto final
          <Input
            aria-label={`Días de intervalo largo para ${name}`}
            className="w-20"
            type="number"
            min={1}
            value={draft.longIntervalDays}
            onChange={(e) => setDraft((d) => ({ ...d, longIntervalDays: Number(e.target.value) }))}
          />
        </label>
        <label className="flex items-center gap-1">
          <input type="checkbox" checked={draft.needsApplication} onChange={(e) => setDraft((d) => ({ ...d, needsApplication: e.target.checked }))} />
          Exigir una aplicación registrada
        </label>
        <Button size="sm" variant="outline" disabled={update.isPending} onClick={() => update.mutate(draft)}>
          Guardar
        </Button>
      </div>
      {update.isError && (
        <p role="alert" className="text-xs text-destructive">
          {errorText(update.error)}
        </p>
      )}
    </li>
  );
}
