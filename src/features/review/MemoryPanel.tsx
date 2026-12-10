import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { IpcError } from '@/lib/ipc/core';
import { KNOWLEDGE_STATE_LABELS, SCHEDULER_LABELS } from '@/lib/ipc/retrieval';
import { cn } from '@/lib/utils';
import { useCardMemory, usePromptHistory, useSetPriority, useSetReviewDate } from './useReview';

const PRIORITIES = [
  { v: 0, label: 'Baja' },
  { v: 1, label: 'Normal' },
  { v: 2, label: 'Alta' },
] as const;

const errorText = (e: unknown) =>
  e instanceof IpcError && e.issues.length > 0 ? e.issues.map((i) => i.message).join(' ') : e instanceof Error ? e.message : 'Error';

const day = (iso: string | null) => (iso ? iso.slice(0, 10) : '—');

/** Per-question memory of a card, by knowledge state. Recall and application are never merged. */
export function MemoryPanel({ itemId }: { itemId: number }) {
  const memory = useCardMemory(itemId);
  const priority = useSetPriority();
  const setDate = useSetReviewDate();
  const [date, setDateValue] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const history = usePromptHistory(open);

  if (memory.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (memory.isError) return <p role="alert" className="text-destructive">{memory.error.message}</p>;
  const m = memory.data;

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">{m.note}</p>
      <ul className="flex flex-wrap gap-2 text-xs" aria-label="Hitos de evidencia">
        {m.milestones.map((x) => (
          <li key={x.key} className={cn('rounded-full border px-2 py-0.5', x.reached ? 'border-primary text-foreground' : 'text-muted-foreground')}>
            {x.reached ? '✓ ' : ''}
            {x.label}
          </li>
        ))}
      </ul>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground">
            <tr>
              <th className="py-1 pr-3">Pregunta</th>
              <th className="pr-3">Estado</th>
              <th className="pr-3">Repasos</th>
              <th className="pr-3">Último</th>
              <th className="pr-3">Próximo</th>
              <th className="pr-3" title="Estimación del modelo FSRS, no una medida de lo que sabes">
                Retención estimada
              </th>
              <th />
            </tr>
          </thead>
          <tbody>
            {m.prompts.map((p) => (
              <tr key={p.prompt.id} className="border-t align-top">
                <td className="py-2 pr-3">{p.prompt.prompt}</td>
                <td className="pr-3">{KNOWLEDGE_STATE_LABELS[p.prompt.knowledgeState]}</td>
                <td className="pr-3">
                  {p.prompt.scheduler === 'fsrs' ? (
                    <>
                      {p.reps}
                      {p.lapses > 0 && ` (${p.lapses} olvidos)`}
                    </>
                  ) : (
                    <span className="text-muted-foreground">{SCHEDULER_LABELS[p.prompt.scheduler]}</span>
                  )}
                </td>
                <td className="pr-3">{p.lastRatingLabel ? `${p.lastRatingLabel} · ${day(p.lastReviewedAt)}` : '—'}</td>
                <td className="pr-3">{p.prompt.scheduler === 'fsrs' ? day(p.dueAt) : '—'}</td>
                <td className="pr-3">{p.modelRetrievability !== null ? `${Math.round(p.modelRetrievability * 100)} %` : '—'}</td>
                <td>
                  {p.reps > 0 && (
                    <Button size="sm" variant="ghost" onClick={() => setOpen(open === p.prompt.id ? null : p.prompt.id)}>
                      {open === p.prompt.id ? 'Ocultar historial' : 'Historial'}
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {open !== null && history.data && (
        <ol className="space-y-1 rounded-md border p-3 text-sm" aria-label="Historial de repasos">
          {history.data.map((h) => (
            <li key={h.id} className={cn(h.superseded && 'text-muted-foreground line-through')}>
              {day(h.reviewedAt)} · {h.ratingLabel} · intervalo {Math.round(h.intervalDays * 10) / 10} d
              {h.correctsReviewId !== null && ' · corrección'}
              {h.superseded && ' · sustituido por una corrección'}
              {h.feedback && h.correctsReviewId === null && ` · ${h.feedback}`}
            </li>
          ))}
        </ol>
      )}
      <div className="flex flex-wrap items-end gap-4 border-t pt-3 text-sm">
        <label className="flex items-center gap-2">
          Prioridad
          <select
            className="rounded-md border bg-card px-2 py-1"
            value={m.priority}
            onChange={(e) => priority.mutate({ itemId, priority: Number(e.target.value) as 0 | 1 | 2 })}
          >
            {PRIORITIES.map((p) => (
              <option key={p.v} value={p.v}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2">
            Repasar en esta fecha
            <Input className="w-40" type="date" value={date} onChange={(e) => setDateValue(e.target.value)} />
          </label>
          <Button size="sm" variant="outline" disabled={!date || setDate.isPending} onClick={() => setDate.mutate({ itemId, date })}>
            Fijar
          </Button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">Fijar una fecha mueve las preguntas de esta tarjeta; no cuenta como repaso.</p>
      {(setDate.isError || priority.isError) && (
        <p role="alert" className="text-sm text-destructive">
          {errorText(setDate.error ?? priority.error)}
        </p>
      )}
    </div>
  );
}
