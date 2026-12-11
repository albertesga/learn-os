import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Select } from '@/components/ui/field';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { PERIODS, PERIOD_LABELS, type Period } from '@/lib/ipc/analytics';
import { CrossPanel } from './CrossPanel';
import { DashboardPanel } from './DashboardPanel';
import { DomainPanel } from './DomainPanel';
import { useCrossDomain, useDashboard, useDomainAnalytics } from './useAnalytics';

type View = 'dashboard' | 'cross' | `domain:${string}`;

function DomainView({ domainId, period }: { domainId: string; period: Period }) {
  const q = useDomainAnalytics(domainId, period);
  if (q.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (q.isError) return <p role="alert" className="text-destructive">{q.error.message}</p>;
  return <DomainPanel data={q.data} />;
}

function CrossView({ period }: { period: Period }) {
  const q = useCrossDomain(period);
  if (q.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (q.isError) return <p role="alert" className="text-destructive">{q.error.message}</p>;
  return <CrossPanel data={q.data} />;
}

/** Progress: dashboard, one analytics view per domain and a cross-domain view. No global score exists. */
export function AnalyticsHome() {
  const profile = useLearningProfile();
  const dashboard = useDashboard();
  const [view, setView] = useState<View>('dashboard');
  const [period, setPeriod] = useState<Period>('d30');
  const domains = profile.data?.catalog ?? [];
  const names = new Map(domains.map((d) => [d.id, d.name]));
  const domainName = (id: string | null) => (id ? (names.get(id) ?? id) : 'Sin dominio');

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Progreso</h1>
          <p className="text-sm text-muted-foreground">
            Qué has capturado, recordado y aplicado. Sin puntuación global: cada dominio y cada indicador van por separado.
          </p>
        </div>
        {view !== 'dashboard' && (
          <Field label="Periodo">
            {(id) => (
              <Select id={id} value={period} onChange={(e) => setPeriod(e.target.value as Period)}>
                {PERIODS.map((p) => (
                  <option key={p} value={p}>{PERIOD_LABELS[p]}</option>
                ))}
              </Select>
            )}
          </Field>
        )}
      </header>

      <nav className="flex flex-wrap gap-2" aria-label="Vistas de progreso">
        <Button variant={view === 'dashboard' ? 'default' : 'outline'} size="sm" onClick={() => setView('dashboard')}>
          Panel
        </Button>
        {domains.map((d) => (
          <Button key={d.id} variant={view === `domain:${d.id}` ? 'default' : 'outline'} size="sm" onClick={() => setView(`domain:${d.id}`)}>
            {d.name}
          </Button>
        ))}
        <Button variant={view === 'cross' ? 'default' : 'outline'} size="sm" onClick={() => setView('cross')}>
          Transversal
        </Button>
      </nav>

      {view === 'dashboard' &&
        (dashboard.isPending ? (
          <p className="text-muted-foreground">Cargando…</p>
        ) : dashboard.isError ? (
          <p role="alert" className="text-destructive">{dashboard.error.message}</p>
        ) : (
          <DashboardPanel data={dashboard.data} domainName={domainName} />
        ))}
      {view === 'cross' && <CrossView period={period} />}
      {view.startsWith('domain:') && <DomainView domainId={view.slice(7)} period={period} />}
    </div>
  );
}
