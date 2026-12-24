import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import type { CrossDomain, Indicator } from '@/lib/ipc/analytics';
import { IndicatorView } from './IndicatorView';

function summary(i: Indicator | undefined): string {
  if (!i) return '—';
  const v = i.value;
  if (v.type === 'no_data') return 'Sin datos';
  if (v.type === 'count') return `${v.current} ${i.unit}`;
  const c = v.comparison;
  return c.currentRate === null ? 'Sin datos' : `${Math.round(c.currentRate * 100)} % (n = ${c.currentN})`;
}

/** Cross-domain view: independent panels side by side. There is deliberately no total or overall figure. */
export function CrossPanel({ data }: { data: CrossDomain }) {
  const keys = data.domains[0]?.groups.flatMap((g) => g.indicators.map((i) => ({ key: i.key, label: i.label, kind: g.title }))) ?? [];
  return (
    <div className="space-y-4">
      <Card>
        <CardTitle>Indicadores por dominio</CardTitle>
        <CardDescription>Cada celda es independiente. No se suman ni se promedian entre dominios.</CardDescription>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted-foreground">
                <th className="py-1 pr-3 font-medium">Indicador</th>
                {data.domains.map((d) => (
                  <th key={d.domainId} className="py-1 pr-3 font-medium">{d.domainName}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {keys.map((k) => (
                <tr key={k.key} className="border-t">
                  <td className="py-1 pr-3">
                    {k.label} <span className="text-xs text-muted-foreground">({k.kind})</span>
                  </td>
                  {data.domains.map((d) => (
                    <td key={d.domainId} className="py-1 pr-3 tabular-nums">
                      {summary(d.groups.flatMap((g) => g.indicators).find((i) => i.key === k.key))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card>
        <CardTitle>Transversal</CardTitle>
        <ul className="divide-y">
          {data.shared.map((i) => (
            <IndicatorView key={i.key} i={i} />
          ))}
        </ul>
        <p className="mt-2 text-sm">
          Planificado: {data.plannedVsCompleted.planned} · Completado: {data.plannedVsCompleted.completed} · Omitido o
          aplazado: {data.plannedVsCompleted.skippedOrDeferred}
        </p>
        <p className="text-sm">
          Objetivos: {data.goals.active} activos, {data.goals.achieved} logrados, {data.goals.paused} en pausa
        </p>
      </Card>
    </div>
  );
}
