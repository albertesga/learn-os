import { KIND_LABELS, TREND_LABELS, type Comparison, type Indicator } from '@/lib/ipc/analytics';
import { cn } from '@/lib/utils';

export const percent = (v: number) => `${Math.round(v * 100)} %`;
const signed = (v: number) => `${v > 0 ? '+' : ''}${v}`;
const points = (v: number) => signed(Math.round(v * 100));

/** Trend text. A direction is only shown when the comparison has enough comparable observations. */
export function TrendBadge({ c }: { c: Comparison }) {
  const tone = c.trend === 'improvement' ? 'text-success-foreground' : c.trend === 'decline' ? 'text-warning-foreground' : '';
  return (
    <span className={cn('font-semibold', tone)} data-trend={c.trend}>
      {TREND_LABELS[c.trend]}
    </span>
  );
}

/** Share of the period as a bar, with a thin mark where the previous period was. The figures always go next to it as text. */
function RateBar({ current, previous }: { current: number; previous: number | null }) {
  return (
    <span aria-hidden className="relative block h-2.5 rounded-full bg-muted">
      <span className="block h-full rounded-full bg-primary" style={{ width: percent(current) }} />
      {previous !== null && <span className="absolute -inset-y-1 w-0.5 -translate-x-1/2 bg-foreground" style={{ left: percent(previous) }} />}
    </span>
  );
}

/** Both periods in plain words, with how many answers each one has, and what can be said about the change. */
export function ComparisonLine({ c }: { c: Comparison }) {
  const iv = c.differenceInterval;
  return (
    <div className="space-y-2 text-sm text-muted-foreground">
      {c.currentRate !== null && <RateBar current={c.currentRate} previous={c.previousRate} />}
      <p>
        {c.currentRate === null ? 'Sin respuestas en este periodo.' : `Bien ${c.currentSuccesses} de ${c.currentN}.`}{' '}
        {c.previousRate === null
          ? 'No hay respuestas anteriores con las que comparar.'
          : `Periodo anterior: ${c.previousSuccesses} de ${c.previousN} (${percent(c.previousRate)}).`}
      </p>
      <p>
        <TrendBadge c={c} />
        {c.trend === 'insufficient'
          ? `: hacen falta al menos ${c.minObservations} respuestas en cada periodo para hablar de tendencia.`
          : c.absoluteChange !== null && iv
            ? `: ${points(c.absoluteChange)} puntos. El intervalo del 95 % de la diferencia va de ${points(iv.low)} a ${points(iv.high)}.`
            : ''}
      </p>
    </div>
  );
}

export function IndicatorView({ i }: { i: Indicator }) {
  const v = i.value;
  return (
    <li className="space-y-2 py-3" data-indicator={i.key}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-medium" title={i.description}>
          {i.label}
        </span>
        <span className="font-semibold tabular-nums">
          {v.type === 'count' && `${v.current.toLocaleString('es')} ${i.unit}`}
          {v.type === 'proportion' && (v.comparison.currentRate === null ? 'Sin datos' : percent(v.comparison.currentRate))}
          {v.type === 'no_data' && <span className="font-normal text-muted-foreground">Sin datos</span>}
        </span>
      </div>
      {v.type === 'count' && v.previous !== null && (
        <p className="text-sm text-muted-foreground">
          Periodo anterior: {v.previous.toLocaleString('es')}
          {v.absoluteChange !== null && v.absoluteChange !== 0 && ` (${signed(v.absoluteChange)})`}
        </p>
      )}
      {v.type === 'proportion' && <ComparisonLine c={v.comparison} />}
      <p className="sr-only">{KIND_LABELS[i.kind]}</p>
    </li>
  );
}

/** Indicators of a group. Those without data share one line instead of a row each. */
export function IndicatorList({ indicators }: { indicators: Indicator[] }) {
  const empty = indicators.filter((i) => i.value.type === 'no_data');
  return (
    <>
      <ul className="divide-y">
        {indicators.filter((i) => i.value.type !== 'no_data').map((i) => (
          <IndicatorView key={i.key} i={i} />
        ))}
      </ul>
      {empty.length > 0 && <p className="py-3 text-sm text-muted-foreground">Sin datos en este periodo: {empty.map((i) => i.label.toLowerCase()).join(', ')}.</p>}
    </>
  );
}

