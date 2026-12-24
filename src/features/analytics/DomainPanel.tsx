import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import type { DomainAnalytics } from '@/lib/ipc/analytics';
import { counted } from '@/lib/plural';
import { ComparisonLine, IndicatorList, percent } from './IndicatorView';

const BAND_LABELS = ['0–20 %', '20–40 %', '40–60 %', '60–80 %', '80–100 %'];

/** Analytics of one domain. Indicators are grouped by evidence kind and never combined. */
export function DomainPanel({ data }: { data: DomainAnalytics }) {
  return (
    <div className="space-y-4">
      <div className="gap-4 lg:columns-2">
        {data.groups.map((g) => (
          <Card key={g.kind} className="mb-4 break-inside-avoid">
            <CardTitle>{g.title}</CardTitle>
            <IndicatorList indicators={g.indicators} />
          </Card>
        ))}
      </div>

      {data.practiceByDimension.length > 0 && (
        <Card>
          <CardTitle>Práctica por capacidad</CardTitle>
          <CardDescription>Cada capacidad se muestra por separado; no se promedian entre sí.</CardDescription>
          <ul className="divide-y">
            {data.practiceByDimension.map((d) => (
              <li key={d.dimensionKey} className="space-y-2 py-3">
                <span className="flex items-baseline justify-between gap-3 font-medium">
                  {d.label}
                  {d.comparison.currentRate !== null && <span className="font-semibold tabular-nums">{percent(d.comparison.currentRate)}</span>}
                </span>
                <ComparisonLine c={d.comparison} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      {data.rubrics.length > 0 && (
        <Card>
          <CardTitle>Rúbricas por dimensión</CardTitle>
          <CardDescription>{data.rubricNote}</CardDescription>
          <ul className="mt-2 space-y-3">
            {data.rubrics.map((r) => {
              const max = Math.max(...r.bands, 1);
              return (
                <li key={r.dimensionKey} className="space-y-1">
                  <p className="font-medium">
                    {r.dimensionLabel}{' '}
                    <span className="font-normal text-muted-foreground">
                      ({counted(r.n, 'evaluación', 'evaluaciones')}
                      {r.median !== null ? `, mediana ${percent(r.median)}` : ''})
                    </span>
                  </p>
                  <div className="flex items-end gap-1" role="img" aria-label={r.bands.map((b, k) => `${BAND_LABELS[k]}: ${b}`).join(', ')}>
                    {r.bands.map((b, k) => (
                      <div key={BAND_LABELS[k]} className="flex flex-1 flex-col items-center gap-0.5">
                        <div className="w-full rounded-sm bg-primary" style={{ height: `${(b / max) * 40}px` }} />
                        <span className="text-xs text-muted-foreground">{BAND_LABELS[k]}</span>
                      </div>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {data.practiceByDimension.length === 0 && data.rubrics.length === 0 && (
        <p className="px-1 text-sm text-muted-foreground">Sin práctica ni rúbricas evaluadas en este periodo.</p>
      )}

      <details className="px-1 text-sm text-muted-foreground">
        <summary className="w-fit cursor-pointer py-1 font-medium">Qué pueden decir estos datos y qué no</summary>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          {data.limitations.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}
