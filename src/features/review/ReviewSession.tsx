import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field, Input, Textarea } from '@/components/ui/field';
import { IpcError } from '@/lib/ipc/core';
import { KNOWLEDGE_STATE_LABELS } from '@/lib/ipc/retrieval';
import { RATING_LABELS, RATINGS, type QueueItem, type RatingValue, type ReviewResult } from '@/lib/ipc/review';
import { cn } from '@/lib/utils';
import { PromptInteraction, type RevealInfo } from './PromptInteraction';
import { useCorrectReview, useIntervalPreview, useRecordReview } from './useReview';

const errorText = (e: unknown) =>
  e instanceof IpcError && e.issues.length > 0 ? e.issues.map((i) => i.message).join(' ') : e instanceof Error ? e.message : 'Error';

interface Props {
  items: QueueItem[];
  /** "focus" when the session runs inside a Focus session. */
  origin?: 'review' | 'focus';
  focusSessionId?: number;
  onFinish: (done: number) => void;
}

/**
 * Runs the queue one question at a time: attempt first, then the answer, then a rating. The detailed
 * feedback is optional. The last rating can be corrected (the original stays in the history).
 */
export function ReviewSession({ items, origin = 'review', focusSessionId, onFinish }: Props) {
  const [index, setIndex] = useState(0);
  const [reveal, setReveal] = useState<RevealInfo | null>(null);
  const [detail, setDetail] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [last, setLast] = useState<{ result: ReviewResult; title: string } | null>(null);
  const [done, setDone] = useState(0);
  const shownAt = useRef(new Date().toISOString());
  const record = useRecordReview();
  const correct = useCorrectReview();

  const doCorrect = (rating: RatingValue) => {
    if (!last) return;
    correct.mutate(
      { reviewId: last.result.reviewId, rating },
      { onSuccess: (result) => setLast({ result, title: last.title }) },
    );
  };

  const current = items[index];
  const preview = useIntervalPreview(current?.prompt.id ?? null, reveal !== null);

  if (!current) {
    return (
      <Card className="space-y-3">
        <h2 className="text-lg font-semibold">Sesión terminada</h2>
        <p className="text-sm text-muted-foreground">
          {done === 0 ? 'No has repasado ninguna pregunta.' : `Has repasado ${done} ${done === 1 ? 'pregunta' : 'preguntas'}.`} Lo que no cupo hoy sigue en
          «Aplazados».
        </p>
        {last && <Correction last={last} onCorrect={doCorrect} pending={correct.isPending} error={correct.error} />}
        <Button onClick={() => onFinish(done)}>Volver</Button>
      </Card>
    );
  }

  const rate = (rating: RatingValue) => {
    record.mutate(
      {
        promptId: current.prompt.id,
        rating,
        shownAt: shownAt.current,
        answerText: reveal?.answerText ?? '',
        feedback: feedback.trim(),
        ...(difficulty ? { perceivedDifficulty: Number(difficulty) } : {}),
        origin,
        ...(focusSessionId !== undefined ? { focusSessionId } : {}),
      },
      {
        onSuccess: (result) => {
          setLast({ result, title: current.itemTitle });
          setDone((n) => n + 1);
          setIndex((i) => i + 1);
          setReveal(null);
          setDetail(false);
          setFeedback('');
          setDifficulty('');
          shownAt.current = new Date().toISOString();
        },
      },
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Pregunta {index + 1} de {items.length}
        </span>
        <Button variant="ghost" size="sm" onClick={() => onFinish(done)}>
          Terminar
        </Button>
      </div>
      <Card className="space-y-4" key={current.prompt.id}>
        <p className="text-sm text-muted-foreground">
          {current.itemTitle} · {KNOWLEDGE_STATE_LABELS[current.prompt.knowledgeState]}
          {current.isNew && ' · nueva'}
        </p>
        <PromptInteraction prompt={current.prompt} revealed={reveal !== null} onReveal={setReveal} />

        {reveal && (
          <div className="space-y-3 border-t pt-4">
            <p className="text-sm font-medium">
              ¿Cómo te ha ido?
              {reveal.suggestedRating !== null && (
                <span className="ml-2 font-normal text-muted-foreground">
                  Sugerencia: {RATING_LABELS[reveal.suggestedRating]} (puedes cambiarla).
                </span>
              )}
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {RATINGS.map((r) => {
                const p = preview.data?.find((x) => x.rating === r);
                return (
                  <Button
                    key={r}
                    variant={reveal.suggestedRating === r ? 'default' : 'outline'}
                    className={cn('h-auto flex-col py-2')}
                    disabled={record.isPending}
                    onClick={() => rate(r)}
                  >
                    <span>{RATING_LABELS[r]}</span>
                    {p && <span className="text-xs font-normal opacity-80">{p.intervalLabel}</span>}
                  </Button>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              «Difícil» cuenta como acierto parcial: no suma como evidencia de consolidación.
            </p>
            <button type="button" className="text-xs underline" onClick={() => setDetail((d) => !d)}>
              {detail ? 'Ocultar detalle' : 'Añadir detalle (opcional)'}
            </button>
            {detail && (
              <div className="space-y-3">
                <Field label="Dificultad percibida (1 fácil – 5 difícil)">
                  {(id) => <Input id={id} type="number" min={1} max={5} value={difficulty} onChange={(e) => setDifficulty(e.target.value)} />}
                </Field>
                <Field label="Comentario">{(id) => <Textarea id={id} rows={2} value={feedback} onChange={(e) => setFeedback(e.target.value)} />}</Field>
              </div>
            )}
            {record.isError && (
              <p role="alert" className="text-sm text-destructive">
                {errorText(record.error)}
              </p>
            )}
          </div>
        )}
      </Card>
      {last && (
        <Correction last={last} onCorrect={doCorrect} pending={correct.isPending} error={correct.error} />
      )}
    </div>
  );
}

function Correction({
  last,
  onCorrect,
  pending,
  error,
}: {
  last: { result: ReviewResult; title: string };
  onCorrect: (r: RatingValue) => void;
  pending: boolean;
  error: Error | null;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="text-sm text-muted-foreground">
      Último repaso: «{last.title}» · {RATING_LABELS[last.result.rating as RatingValue]} · vuelve en {last.result.intervalLabel}.{' '}
      <button type="button" className="underline" onClick={() => setOpen((o) => !o)}>
        Corregir valoración
      </button>
      {open && (
        <span className="ml-2 inline-flex gap-1">
          {RATINGS.map((r) => (
            <Button key={r} size="sm" variant="outline" disabled={pending} onClick={() => { onCorrect(r); setOpen(false); }}>
              {RATING_LABELS[r]}
            </Button>
          ))}
        </span>
      )}
      <p className="text-xs">La corrección no borra el original: queda en el historial.</p>
      {error && (
        <p role="alert" className="text-destructive">
          {errorText(error)}
        </p>
      )}
    </div>
  );
}
