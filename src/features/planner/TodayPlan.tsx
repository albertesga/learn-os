import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input, Select } from '@/components/ui/field';
import { IpcError } from '@/lib/ipc/core';
import type { AcceptBlock, PlanBlock } from '@/lib/ipc/planning';
import { useAcceptBlocks, useDailyPlan } from './usePlanning';
import { useEntryKinds } from './usePlanner';

const KIND_LABEL: Record<PlanBlock['kind'], string> = { review: 'Repaso', new: 'Material nuevo', skill: 'Práctica de habilidad' };

const errorText = (e: unknown) =>
  e instanceof IpcError && e.issues.length > 0 ? e.issues.map((i) => i.message).join(' ') : e instanceof Error ? e.message : 'Error';

interface Edit {
  minutes: string;
  entryKind: string;
}

/** Today's proposed plan. Every block shows why it is there; nothing starts or is saved until accepted. */
export function TodayPlan() {
  const [light, setLight] = useState(false);
  const plan = useDailyPlan(light);
  const kinds = useEntryKinds();
  const accept = useAcceptBlocks();
  const [edits, setEdits] = useState<Record<string, Edit>>({});
  const [ignored, setIgnored] = useState<string[]>([]);
  const [accepted, setAccepted] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  if (plan.isPending) return <p className="text-muted-foreground">Calculando el plan…</p>;
  if (plan.isError) return <p role="alert" className="text-destructive">{plan.error.message}</p>;
  const p = plan.data;
  const visible = p.blocks.filter((b) => !ignored.includes(b.id) && !accepted.includes(b.id));
  const editOf = (b: PlanBlock): Edit => edits[b.id] ?? { minutes: String(b.minutes), entryKind: b.entryKind };
  const setEdit = (b: PlanBlock, patch: Partial<Edit>) => setEdits((e) => ({ ...e, [b.id]: { ...editOf(b), ...patch } }));
  const toAccept = (b: PlanBlock): AcceptBlock => {
    const e = editOf(b);
    return {
      kindKey: e.entryKind,
      domainId: b.domainId,
      title: b.title,
      minutes: Number(e.minutes),
      linkedKind: b.linkedKind,
      linkedId: b.linkedId,
      notes: b.reasons.map((r) => r.text).join(' '),
    };
  };
  const run = (blocks: PlanBlock[]) => {
    setError(null);
    accept.mutate(
      { date: p.date, blocks: blocks.map(toAccept) },
      { onSuccess: () => setAccepted((a) => [...a, ...blocks.map((b) => b.id)]), onError: (err) => setError(errorText(err)) },
    );
  };

  return (
    <section aria-label="Plan de hoy" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-medium">Plan de hoy{p.light && ' (ligero)'}</h2>
        {p.status === 'ready' && <p className="text-sm text-muted-foreground">Tiempo disponible: {p.budgetMinutes} min · propuesto: {p.plannedMinutes} min</p>}
      </div>
      {p.status === 'no_profile' && <p className="text-sm text-muted-foreground">{p.notes[0]}</p>}
      {p.status === 'rest' && (
        <Card className="space-y-2">
          <p>{p.notes[0]}</p>
          <Button size="sm" variant="outline" onClick={() => setLight(true)}>Planificar algo ligero</Button>
        </Card>
      )}
      {p.status === 'ready' && (
        <>
          {p.light && <Button size="sm" variant="ghost" onClick={() => setLight(false)}>Volver al día de descanso</Button>}
          <ul className="space-y-2">
            {visible.map((b) => {
              const e = editOf(b);
              return (
                <li key={b.id} className="space-y-2 rounded-md border bg-card p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-medium">{b.title}</p>
                      <p className="text-xs text-muted-foreground">{KIND_LABEL[b.kind]} · {b.domainName}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      <Input aria-label={`Minutos de ${b.title}`} className="w-20" type="number" min={5} value={e.minutes} onChange={(ev) => setEdit(b, { minutes: ev.target.value })} />
                      <Select aria-label={`Formato de ${b.title}`} className="w-40" value={e.entryKind} onChange={(ev) => setEdit(b, { entryKind: ev.target.value })}>
                        {(kinds.data ?? []).map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}
                      </Select>
                      <Button size="sm" onClick={() => run([b])}>Aceptar</Button>
                      <Button size="sm" variant="ghost" onClick={() => setIgnored((i) => [...i, b.id])}>Ignorar</Button>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-medium">Por qué está aquí</p>
                    <ul className="list-disc space-y-0.5 pl-5 text-xs text-muted-foreground">
                      {b.reasons.map((r, n) => <li key={n}>{r.text}</li>)}
                    </ul>
                  </div>
                </li>
              );
            })}
          </ul>
          {accepted.length > 0 && <p role="status" className="text-sm text-muted-foreground">{accepted.length} bloque(s) añadidos al calendario de hoy. No se ha iniciado nada.</p>}
          {visible.length > 1 && <Button size="sm" onClick={() => run(visible)}>Aceptar todo</Button>}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {p.notes.length > 0 && (
            <Card className="space-y-1">
              <CardTitle>Notas del plan</CardTitle>
              <ul className="list-disc space-y-0.5 pl-5 text-sm text-muted-foreground">{p.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
            </Card>
          )}
        </>
      )}
    </section>
  );
}
