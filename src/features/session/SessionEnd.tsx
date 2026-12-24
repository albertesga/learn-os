import type { ReactNode } from 'react';
import { Scene } from '@/components/scenes/Scene';
import { Button } from '@/components/ui/button';
import type { LessonSummary } from '@/lib/ipc/lesson';

/** "mañana", "en 3 días"… from now to an ISO instant, by local calendar days. */
export function whenLabel(iso: string, now = new Date()): string {
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((day(new Date(iso)) - day(now)) / 86_400_000);
  if (days <= 0) return 'hoy';
  if (days === 1) return 'mañana';
  if (days < 45) return `en ${days} días`;
  return `en ${Math.round(days / 30)} meses`;
}

interface EndProps {
  domainId: string;
  onAgain: () => void;
  againBusy?: boolean;
  againError?: string;
  onLeave: () => void;
}

function EndFrame({ domainId, heading, lead, note, children, againLabel, leaveLabel, onAgain, againBusy, againError, onLeave }: EndProps & { heading: string; lead: string; note?: string; children?: ReactNode; againLabel: string; leaveLabel: string }) {
  return (
    <>
      <div className="grid min-h-0 flex-1 items-center overflow-y-auto px-6 py-6">
        <div className="mx-auto grid w-full max-w-4xl gap-5">
          <div className="relative flex min-h-72 items-center overflow-hidden rounded-3xl bg-domain text-domain-on">
            <Scene domainId={domainId} />
            <div className="relative grid max-w-[52%] gap-3 p-10">
              <h1 className="text-4xl leading-tight font-bold">{heading}</h1>
              <p role="status" className="text-xl leading-snug">
                {lead}
              </p>
              {note && <p>{note}</p>}
            </div>
          </div>
          {children}
          {againError && (
            <p role="alert" className="rounded-2xl bg-destructive-soft px-5 py-3 text-destructive">
              {againError}
            </p>
          )}
        </div>
      </div>
      <footer className="flex min-h-24 flex-wrap items-center justify-between gap-4 border-t-2 px-8 py-4">
        <Button variant="outline" onClick={onAgain} disabled={againBusy}>
          {againLabel}
        </Button>
        <Button autoFocus onClick={onLeave} className="min-w-40">
          {leaveLabel}
        </Button>
      </footer>
    </>
  );
}

function Figure({ value, children }: { value: string; children: ReactNode }) {
  return (
    <div className="grid content-start gap-1 rounded-3xl bg-muted p-5">
      <p className="font-display text-3xl font-bold">{value}</p>
      <p className="text-[15px] text-muted-foreground">{children}</p>
    </div>
  );
}

/** Recalling a card seen minutes ago says little: it is told apart from the ones of other days. */
function newNote(s: LessonSummary): string | undefined {
  if (s.newAsked === 0) return undefined;
  if (s.newAsked === s.asked) return 'Son tarjetas de hoy: el próximo repaso dirá cuáles se quedan.';
  return `De otros días, ${s.recalled - s.newRecalled} de ${s.asked - s.newAsked}. De las nuevas de hoy, ${s.newRecalled} de ${s.newAsked}.`;
}

/** What this session left: recalled without looking, new cards, next review and one goal. No scores. */
export function LessonEnd({ summary: s, error, onRetry, ...p }: EndProps & { summary: LessonSummary | null; error: string | null; onRetry: () => void }) {
  if (error) {
    return (
      <div role="alert" className="m-auto grid max-w-md gap-4 text-center">
        <p>Tus respuestas están guardadas, pero no se pudo cerrar la sesión: {error}</p>
        <Button onClick={onRetry}>Reintentar</Button>
      </div>
    );
  }
  if (!s) return <p className="m-auto text-muted-foreground">Guardando la sesión…</p>;
  const lead = s.asked === 0 ? 'Todo lo de hoy ha sido práctica.' : `Has recordado ${s.recalled} de ${s.asked} sin mirar.`;
  return (
    <EndFrame {...p} heading="Sesión terminada" lead={lead} note={newNote(s)} againLabel="Otra sesión corta" leaveLabel="Terminar por hoy">
      <div className="grid gap-3 sm:grid-cols-3">
        {s.newCards.length > 0 && <Figure value={String(s.newCards.length)}>{s.newCards.length === 1 ? 'tarjeta nueva en marcha' : 'tarjetas nuevas en marcha'}</Figure>}
        {s.nextReview && <Figure value={whenLabel(s.nextReview.dueAt)}>vuelve «{s.nextReview.title}»</Figure>}
        {s.goal && (
          <Figure value={`${s.goal.current} de ${s.goal.target}`}>
            {s.goal.title}
          </Figure>
        )}
      </div>
    </EndFrame>
  );
}

export function RoundEnd({ title, score, ...p }: EndProps & { title: string; score: { right: number; total: number } }) {
  const lead = score.total === 0 ? 'Práctica guardada.' : `${score.right} de ${score.total} a la primera.`;
  return <EndFrame {...p} heading={title} lead={lead} againLabel="Otra ronda" leaveLabel="Volver a Practicar" />;
}
