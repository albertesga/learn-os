import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import type { DimensionSummary } from '@/lib/ipc/practice';
import { localDateTime, ratio } from './format';
import { useCapabilities } from './usePractice';

/** One independent record per capability. No global score and no CEFR level. */
export function CapabilityPanel({ domainId }: { domainId: string }) {
  const caps = useCapabilities(domainId);
  if (caps.isPending) return <p className="text-muted-foreground">Cargando capacidades…</p>;
  if (caps.isError) return <p role="alert" className="text-destructive">{caps.error.message}</p>;
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Cada capacidad se registra por separado. No hay puntuación global ni se asigna un nivel CEFR. Un intento cuenta como demorado si ha pasado al menos un día desde el anterior (convención configurable).
      </p>
      <ul className="grid gap-3 sm:grid-cols-2" aria-label="Registro por capacidad">
        {caps.data.map((d) => (
          <li key={d.key}>
            <DimensionCard d={d} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function DimensionCard({ d }: { d: DimensionSummary }) {
  return (
    <Card className="space-y-2" role="group" aria-label={d.label}>
      <CardTitle>{d.label}</CardTitle>
      {d.description && <CardDescription>{d.description}</CardDescription>}
      {d.attempts === 0 ? (
        <p className="text-sm text-muted-foreground">Sin intentos todavía.</p>
      ) : (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted-foreground">Intentos</dt>
          <dd>{d.attempts}</dd>
          <dt className="text-muted-foreground">Aciertos / parciales / fallos</dt>
          <dd>
            {d.success} / {d.partial} / {d.fail}
          </dd>
          <dt className="text-muted-foreground">Inmediato (aciertos)</dt>
          <dd>{ratio(d.immediate.success, d.immediate.total)}</dd>
          <dt className="text-muted-foreground">Demorado (aciertos)</dt>
          <dd>{ratio(d.delayed.success, d.delayed.total)}</dd>
          <dt className="text-muted-foreground">Último intento</dt>
          <dd>{d.lastAt ? localDateTime(d.lastAt) : '—'}</dd>
        </dl>
      )}
    </Card>
  );
}
