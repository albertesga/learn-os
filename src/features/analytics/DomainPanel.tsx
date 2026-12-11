import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import type { DomainAnalytics } from '@/lib/ipc/analytics';
import { ComparisonLine, IndicatorView } from './IndicatorView';

const BAND_LABELS = ['0–20 %', '20–40 %', '40–60 %', '60–80 %', '80–100 %'];

/** Analytics of one domain. Indicators are grouped by evidence kind and never combined. */
export function DomainPanel({ data }: { data: DomainAnalytics }) {
  return (
    <div className="space-y-4">
      {data.groups.map((g) => (
        <Card key={g.kind}>
          <CardTitle>{g.title}</CardTitle>
          <ul className="divide-y">
            {g.indicators.map((i) => (
              <IndicatorView key={i.key} i={i} />
            ))}
          </ul>
        </Card>
      ))}

      <Card>
        <CardTitle>Práctica por capacidad</CardTitle>
        <CardDescription>Cada capacidad se muestra por separado; no se promedian entre sí.</CardDescription>
        {data.practiceByDimension.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Sin intentos de práctica evaluados en este periodo.</p>
        ) : (
          <ul className="divide-y">
            {data.practiceByDimension.map((d) => (
              <li key={d.dimensionKey} className="space-y-1 py-2">
                <span className="text-sm font-medium">{d.label}</span>
                <ComparisonLine c={d.comparison} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardTitle>Rúbricas por dimensión</CardTitle>
        <CardDescription>{data.rubricNote}</CardDescription>
        {data.rubrics.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Sin evaluaciones con rúbrica en este periodo.</p>
        ) : (
          <ul className="mt-2 space-y-3">
            {data.rubrics.map((r) => {
              const max = Math.max(...r.bands, 1);
              return (
                <li key={r.dimensionKey} className="space-y-1">
                  <p className="text-sm font-medium">
                    {r.dimensionLabel} <span className="font-normal text-muted-foreground">(n = {r.n}
                    {r.median !== null ? `, mediana ${Math.round(r.median * 100)} %` : ''})</span>
                  </p>
                  <div className="flex items-end gap-1" role="img" aria-label={`Distribución: ${r.bands.join(', ')}`}>
                    {r.bands.map((b, k) => (
                      <div key={BAND_LABELS[k]} className="flex flex-1 flex-col items-center gap-0.5">
                        <div className="w-full rounded-sm bg-primary/70" style={{ height: `${(b / max) * 40}px` }} />
                        <span className="text-[10px] text-muted-foreground">{BAND_LABELS[k]}</span>
                      </div>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card>
        <CardTitle>Limitaciones de los datos</CardTitle>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          {data.limitations.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
