import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { localDateTime } from '@/features/practice/format';
import { ORIGIN_LABELS, type FocusSession, type ItemRef, type StageState } from '@/lib/ipc/focus';

export const minutesOf = (seconds: number) => Math.floor(Math.max(0, seconds) / 60);

export const STAGE_STATE_LABELS: Record<StageState, string> = {
  pending: 'No realizada',
  current: 'En curso',
  done: 'Completada',
  skipped: 'Saltada',
};

/** Session record. Time spent and demonstrated learning are shown apart, never combined. */
export function FocusSummaryView({ session: s, onBack }: { session: FocusSession; onBack: () => void }) {
  const r = s.results;
  const closed = s.status === 'completed';
  return (
    <div className="space-y-5">
      <div>
        <Button variant="ghost" size="sm" onClick={onBack}>
          ← Focus
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">Registro de la sesión</h1>
        <p className="text-sm text-muted-foreground">
          {localDateTime(s.startedAt)} · {s.domainName} · {ORIGIN_LABELS[s.origin]}
          {s.topicName ? ` «${s.topicName}»` : ''}
          {s.itemTitle ? ` «${s.itemTitle}»` : ''}
        </p>
        {s.objective && <p className="text-sm">Objetivo: {s.objective}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="space-y-2" role="region" aria-label="Tiempo dedicado">
          <CardTitle>Tiempo dedicado</CardTitle>
          <p className="text-2xl font-semibold">{minutesOf(s.activeSeconds)} min dedicados</p>
          <p className="text-sm text-muted-foreground">de {s.plannedMinutes} planificados; las pausas no cuentan.</p>
          <ul className="text-sm">
            {s.stages.map((st) => (
              <li key={st.position}>
                {st.label}
                {st.methodLabel ? ` (${st.methodLabel})` : ''}: {closed && st.state === 'current' ? 'Sin terminar' : STAGE_STATE_LABELS[st.state]}
                {st.activeSeconds > 0 ? ` · ${minutesOf(st.activeSeconds)} min` : ''}
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">El tiempo dedicado no equivale a aprendizaje.</p>
        </Card>

        <Card className="space-y-2" role="region" aria-label="Aprendizaje demostrado">
          <CardTitle>Aprendizaje demostrado</CardTitle>
          <p className="text-xs text-muted-foreground">
            Resultados de tus intentos: autoevaluados al comparar con la tarjeta o con la rúbrica, salvo elección y ordenación, que se corrigen
            automáticamente.
          </p>
          <p className="text-sm">
            {r.reviewsSuccess} recuperaciones y reconocimientos acertados de {r.reviewsCompleted}
            {r.reviewsPartial > 0 ? ` (${r.reviewsPartial} parciales)` : ''}
          </p>
          <p className="text-sm">
            {r.delayedReviewsSuccess} acertados en recuerdo demorado{' '}
            <span className="text-muted-foreground">(al menos un día después del intento anterior; convención del producto)</span>
          </p>
          <p className="text-sm">
            {r.productionsSuccess} producciones con la rúbrica completa de {r.tasksCompleted} tareas
          </p>
          {r.byDimension.length > 0 && (
            <table className="w-full text-sm">
              <caption className="sr-only">Resultados por capacidad</caption>
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="font-normal">Capacidad</th>
                  <th className="font-normal">Acierto</th>
                  <th className="font-normal">Parcial</th>
                  <th className="font-normal">Fallo</th>
                </tr>
              </thead>
              <tbody>
                {r.byDimension.map((d) => (
                  <tr key={d.key}>
                    <td>{d.label}</td>
                    <td>{d.success}</td>
                    <td>{d.partial}</td>
                    <td>{d.fail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>

      <Card className="space-y-2">
        <CardTitle>Conceptos</CardTitle>
        <Refs title="Estudiados" items={s.concepts} />
        <Refs title="Nuevos (sin práctica previa)" items={s.newConcepts} />
        <Refs title="Creados en la sesión" items={s.created} />
      </Card>

      <Card className="space-y-2">
        <CardTitle>Reflexión</CardTitle>
        <p className="text-sm">
          Confianza percibida: {s.confidence ? `${s.confidence}/5` : 'sin indicar'}{' '}
          <span className="text-muted-foreground">(valoración global de la sesión, no ligada a ningún intento)</span>
        </p>
        {s.difficulties && <p className="whitespace-pre-wrap text-sm">Qué costó: {s.difficulties}</p>}
        {s.reflection && <p className="whitespace-pre-wrap text-sm">{s.reflection}</p>}
        {s.notes && (
          <div className="text-sm">
            <p className="font-medium">Notas</p>
            <p className="whitespace-pre-wrap">{s.notes}</p>
          </div>
        )}
      </Card>
    </div>
  );
}

function Refs({ title, items }: { title: string; items: ItemRef[] }) {
  return (
    <div className="text-sm">
      <span className="font-medium">
        {title} ({items.length})
      </span>
      {items.length > 0 && <span className="text-muted-foreground">: {items.map((i) => i.title).join(', ')}</span>}
    </div>
  );
}
