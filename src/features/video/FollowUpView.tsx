import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Textarea } from '@/components/ui/field';
import { NOTE_KIND_LABELS } from '@/lib/ipc/videoSessions';
import type { FocusEntry } from '@/features/focus/FocusHome';
import { useCompleteFollowUp, useFollowUp } from './useConsolidation';

/** Follow-up review: answer the key questions from memory first; the notes are shown afterwards. */
export function FollowUpView({
  id,
  onBack,
  onOpenItem,
  onStartFocus,
}: {
  id: number;
  onBack: () => void;
  onOpenItem?: (id: number) => void;
  onStartFocus?: (e: FocusEntry) => void;
}) {
  const q = useFollowUp(id);
  const done = useCompleteFollowUp();
  const [answers, setAnswers] = useState<Record<number, string>>({});

  if (done.data) {
    const r = done.data;
    return (
      <section className="space-y-4">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft /> Volver
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">Seguimiento hecho</h1>
        <section aria-label="Tus notas" className="space-y-1 rounded-md border bg-card p-4 text-sm">
          <h2 className="font-semibold">Tus notas de la sesión</h2>
          {r.notes.length === 0 && <p className="text-muted-foreground">No tomaste notas.</p>}
          {r.notes.map((n) => (
            <p key={n.id}>
              <span className="text-muted-foreground">{n.display ? `${n.display} · ` : ''}{NOTE_KIND_LABELS[n.kind]} · </span>
              {n.body}
            </p>
          ))}
        </section>
        {r.cards.length > 0 && (
          <section aria-label="Tarjetas de este vídeo" className="space-y-2 rounded-md border bg-card p-4 text-sm">
            <h2 className="font-semibold">Tarjetas creadas desde este vídeo</h2>
            {r.cards.map((c) => (
              <div key={c.itemId} className="flex items-center justify-between gap-2">
                <span>{c.title}</span>
                <span className="flex gap-2">
                  {onStartFocus && (
                    <Button size="sm" onClick={() => onStartFocus({ itemId: c.itemId, itemTitle: c.title, domainId: c.domainId })}>
                      Practicar
                    </Button>
                  )}
                  {onOpenItem && (
                    <Button size="sm" variant="outline" onClick={() => onOpenItem(c.itemId)}>
                      Abrir
                    </Button>
                  )}
                </span>
              </div>
            ))}
          </section>
        )}
      </section>
    );
  }

  if (q.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (q.isError) return <p role="alert" className="text-destructive">{q.error.message}</p>;
  const { followUp, questions, concepts } = q.data;
  return (
    <section className="space-y-4">
      <Button variant="ghost" size="sm" onClick={onBack}>
        <ArrowLeft /> Volver
      </Button>
      <h1 className="text-2xl font-semibold tracking-tight">Seguimiento: {followUp.sourceTitle}</h1>
      <p className="text-sm text-muted-foreground">Responde de memoria, sin mirar tus notas. Después las verás.</p>
      {concepts.length > 0 && <p className="text-sm">Conceptos del vídeo: {concepts.join(', ')}</p>}
      <form
        className="space-y-3"
        aria-label="Preguntas de seguimiento"
        onSubmit={(e) => {
          e.preventDefault();
          done.mutate({ id, answers: questions.map((x) => ({ noteId: x.id, answer: answers[x.id] ?? '' })) });
        }}
      >
        {questions.length === 0 && <p className="text-sm text-muted-foreground">No anotaste preguntas en esta sesión.</p>}
        {questions.map((x) => (
          <Field key={x.id} label={x.body}>
            {(fid, d) => <Textarea id={fid} aria-describedby={d} rows={3} value={answers[x.id] ?? ''} onChange={(e) => setAnswers({ ...answers, [x.id]: e.target.value })} />}
          </Field>
        ))}
        {done.isError && <p role="alert" className="text-sm text-destructive">{done.error.message}</p>}
        <Button type="submit" disabled={done.isPending}>
          {questions.length ? 'Guardar respuestas y ver mis notas' : 'Ver mis notas'}
        </Button>
      </form>
    </section>
  );
}
