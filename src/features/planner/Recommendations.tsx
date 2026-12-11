import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { Recommendation } from '@/lib/ipc/planning';
import { addDays, toDateString } from './dates';
import { useDismiss, useRecommendations, useSnooze } from './usePlanning';

interface Props {
  onOpen?: (r: Recommendation) => void;
}

/** Rule-based suggestions: each shows its rule, its condition and the data that triggered it. */
export function Recommendations({ onOpen }: Props) {
  const [all, setAll] = useState(false);
  const recs = useRecommendations(all);
  const dismiss = useDismiss();
  const snooze = useSnooze();
  const feedback = (r: Recommendation, untilOn?: string) => ({ ruleKey: r.ruleKey, subjectKind: r.subjectKind, subjectId: r.subjectId, fingerprint: r.fingerprint, untilOn });

  if (recs.isPending) return <p className="text-muted-foreground">Buscando sugerencias…</p>;
  if (recs.isError) return <p role="alert" className="text-destructive">{recs.error.message}</p>;
  const { items, more } = recs.data;
  return (
    <section aria-label="Sugerencias" className="space-y-3">
      <h2 className="text-base font-medium">Sugerencias</h2>
      {items.length === 0 && <p className="text-sm text-muted-foreground">No hay sugerencias hoy.</p>}
      <ul className="space-y-2">
        {items.map((r) => (
          <li key={`${r.ruleKey}:${r.subjectId}`} className="space-y-2 rounded-md border bg-card p-3 text-sm">
            <p className="font-medium">{r.title}</p>
            <ul className="list-disc space-y-0.5 pl-5 text-xs text-muted-foreground">
              {r.why.map((w, n) => <li key={n}>{w.text}</li>)}
            </ul>
            <p className="text-xs text-muted-foreground">Regla: {r.ruleName}. {r.condition}</p>
            <div className="flex flex-wrap gap-1">
              <Button size="sm" variant="outline" onClick={() => onOpen?.(r)}>{r.action.label}</Button>
              <Button size="sm" variant="ghost" onClick={() => snooze.mutate(feedback(r, addDays(toDateString(new Date()), 7)))}>Posponer 7 días</Button>
              <Button size="sm" variant="ghost" onClick={() => dismiss.mutate(feedback(r))}>Descartar</Button>
            </div>
          </li>
        ))}
      </ul>
      {more > 0 && !all && <Button size="sm" variant="ghost" onClick={() => setAll(true)}>Ver más ({more})</Button>}
      {all && <Button size="sm" variant="ghost" onClick={() => setAll(false)}>Ver menos</Button>}
      {(dismiss.isError || snooze.isError) && <p role="alert" className="text-sm text-destructive">No se pudo guardar tu elección.</p>}
    </section>
  );
}
