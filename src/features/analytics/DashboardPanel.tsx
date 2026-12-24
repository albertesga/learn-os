import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import type { Dashboard } from '@/lib/ipc/analytics';
import { counted } from '@/lib/plural';

const STATUS: Record<string, string> = { planned: 'Planificada', done: 'Completada', skipped: 'Omitida', deferred: 'Aplazada' };

/** Main dashboard. Planned and completed are separate figures; sections are split by domain where it applies. */
export function DashboardPanel({ data, domainName }: { data: Dashboard; domainName: (id: string | null) => string }) {
  const byDomain = <T extends { domainId: string | null }>(rows: T[]) => {
    const groups = new Map<string, T[]>();
    for (const r of rows) groups.set(r.domainId ?? '', [...(groups.get(r.domainId ?? '') ?? []), r]);
    return [...groups.entries()];
  };
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardTitle>Plan de hoy</CardTitle>
        <CardDescription>
          {counted(data.planCompleted, 'completada', 'completadas')} de {counted(data.planPlanned, 'planificada', 'planificadas')}
        </CardDescription>
        {data.plan.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No hay nada planificado para hoy.</p>
        ) : (
          <ul className="mt-2 divide-y text-sm">
            {data.plan.map((e) => (
              <li key={e.id} className="flex justify-between gap-3 py-1.5">
                <span>
                  {e.title} <span className="text-muted-foreground">· {e.kindLabel}{e.domainId ? ` · ${domainName(e.domainId)}` : ''} · {e.minutes} min</span>
                </span>
                <span className="text-muted-foreground">{STATUS[e.status] ?? e.status}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardTitle>Repasos vencidos</CardTitle>
        {data.overdueReviews.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No hay repasos vencidos.</p>
        ) : (
          <ul className="mt-2 text-sm">
            {data.overdueReviews.map((r) => (
              <li key={r.domainId}>{r.domainName}: {r.count}</li>
            ))}
          </ul>
        )}
      </Card>

      <details className="md:col-span-2">
        <summary className="w-fit cursor-pointer py-1 font-medium">Más detalle</summary>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <Card>
            <CardTitle>Sesiones disponibles</CardTitle>
            <ul className="mt-2 text-sm">
              {data.availableSessions.map((s) => (
                <li key={s.key}>{s.label}</li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardTitle>Objetivos activos</CardTitle>
            {data.activeGoals.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">No hay objetivos activos.</p>
            ) : (
              byDomain(data.activeGoals).map(([id, goals]) => (
                <div key={id} className="mt-2">
                  <p className="text-xs font-medium uppercase text-muted-foreground">{domainName(id)}</p>
                  <ul className="text-sm">{goals.map((g) => <li key={g.id}>{g.title}</li>)}</ul>
                </div>
              ))
            )}
          </Card>

          <Card>
            <CardTitle>Tarjetas tuyas más recientes</CardTitle>
            {data.recentCards.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">Aún no has creado tarjetas propias.</p>
            ) : (
              byDomain(data.recentCards).map(([id, cards]) => (
                <div key={id} className="mt-2">
                  <p className="text-xs font-medium uppercase text-muted-foreground">{domainName(id)}</p>
                  <ul className="text-sm">{cards.map((c) => <li key={c.id}>{c.title}</li>)}</ul>
                </div>
              ))
            )}
          </Card>

          <Card className="md:col-span-2">
            <CardTitle>Actividad reciente</CardTitle>
            {data.recentActivity.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">Sin actividad registrada todavía.</p>
            ) : (
              <ul className="mt-2 divide-y text-sm">
                {data.recentActivity.map((a, k) => (
                  <li key={`${a.kind}-${a.at}-${k}`} className="flex justify-between py-1">
                    <span>{a.label}{a.domainId ? ` · ${domainName(a.domainId)}` : ''}</span>
                    <span className="text-muted-foreground">{a.at.slice(0, 10)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </details>
    </div>
  );
}
