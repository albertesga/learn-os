import { KIND_LABELS, TREND_LABELS, type Comparison, type Indicator } from '@/lib/ipc/analytics';

const pct = (v: number | null) => (v === null ? '—' : `${Math.round(v * 100)} %`);
const pp = (v: number | null) => (v === null ? '—' : `${v > 0 ? '+' : ''}${Math.round(v * 100)} pp`);
const signed = (v: number | null) => (v === null ? '—' : `${v > 0 ? '+' : ''}${v}`);

/** Trend text. A direction is only shown when the comparison has enough comparable observations. */
export function TrendBadge({ c }: { c: Comparison }) {
  const tone =
    c.trend === 'improvement' ? 'text-success-foreground' : c.trend === 'decline' ? 'text-warning-foreground' : 'text-muted-foreground';
  return (
    <span className={tone} data-trend={c.trend}>
      {TREND_LABELS[c.trend]}
    </span>
  );
}

export function ComparisonLine({ c }: { c: Comparison }) {
  const iv = c.differenceInterval;
  return (
    <div className="space-y-0.5 text-xs text-muted-foreground">
      <p>
        Actual: {pct(c.currentRate)} (n = {c.currentN}) · Previo: {pct(c.previousRate)} (n = {c.previousN}) · Cambio:{' '}
        {pp(c.absoluteChange)}
      </p>
      <p>
        <TrendBadge c={c} />
        {c.trend === 'insufficient'
          ? ` — hacen falta al menos ${c.minObservations} observaciones en cada periodo para hablar de tendencia.`
          : iv
            ? ` — intervalo 95 % de la diferencia: ${pp(iv.low)} a ${pp(iv.high)}.`
            : ''}
      </p>
    </div>
  );
}

export function IndicatorView({ i }: { i: Indicator }) {
  const v = i.value;
  return (
    <li className="space-y-1 py-2" data-indicator={i.key}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium" title={i.description}>
          {i.label}
        </span>
        <span className="text-sm tabular-nums">
          {v.type === 'count' && (
            <>
              {v.current} {i.unit}
            </>
          )}
          {v.type === 'proportion' && pct(v.comparison.currentRate)}
          {v.type === 'no_data' && <span className="text-muted-foreground">Sin datos</span>}
        </span>
      </div>
      {v.type === 'count' && (
        <p className="text-xs text-muted-foreground">
          {v.previous === null
            ? 'Sin periodo previo con el que comparar.'
            : `Previo: ${v.previous} ${i.unit} · Cambio: ${signed(v.absoluteChange)}`}
        </p>
      )}
      {v.type === 'proportion' && <ComparisonLine c={v.comparison} />}
      <p className="sr-only">{KIND_LABELS[i.kind]}</p>
    </li>
  );
}
