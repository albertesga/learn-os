import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ReviewSession } from './ReviewSession';
import { useReviewQueue } from './useReview';

/** Review stage of a Focus session started from the review queue: same engine, origin "focus". */
export function FocusReview({ domainId, sessionId, onDone }: { domainId: string; sessionId: number; onDone?: () => void }) {
  const queue = useReviewQueue(domainId);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState<number | null>(null);
  if (queue.isPending) return <p className="text-muted-foreground">Cargando repasos…</p>;
  if (queue.isError) return <p role="alert" className="text-destructive">{queue.error.message}</p>;
  if (finished !== null) return <p className="text-sm">Repasadas {finished} {finished === 1 ? 'pregunta' : 'preguntas'} en esta etapa.</p>;
  if (!started) {
    return (
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">
          {queue.data.items.length === 0 ? 'No hay preguntas que repasar ahora.' : `${queue.data.items.length} preguntas para hoy según tus límites.`}
        </p>
        <Button disabled={queue.data.items.length === 0} onClick={() => setStarted(true)}>
          Empezar repaso
        </Button>
      </div>
    );
  }
  return (
    <ReviewSession
      items={queue.data.items}
      origin="focus"
      focusSessionId={sessionId}
      onFinish={(n) => {
        setFinished(n);
        onDone?.();
      }}
    />
  );
}
