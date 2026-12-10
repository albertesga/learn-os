import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { EvidenceBadge } from '@/features/methods/EvidenceBadge';
import { useRegistry } from '@/features/methods/useRegistry';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { INTERACTION_LABELS, type DomainRegistry, type PracticeMethod } from '@/lib/ipc/methodology';
import { cn } from '@/lib/utils';
import { CapabilityPanel } from './CapabilityPanel';
import { ExerciseRunner } from './ExerciseRunner';
import { Portfolio } from './Portfolio';

type Tab = 'methods' | 'capabilities' | 'portfolio';

/** Practice entry point. Methods, capabilities and portfolio come from the registry, never from domain checks. */
export function PracticeHome() {
  const profile = useLearningProfile();
  const [domainId, setDomainId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('methods');
  const [running, setRunning] = useState<string | null>(null);
  const domains = profile.data?.catalog ?? [];
  const current = domainId ?? domains[0]?.id ?? null;
  const registry = useRegistry(current);

  if (profile.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (profile.isError) return <p role="alert" className="text-destructive">{profile.error.message}</p>;

  const all = registry.data ? [...registry.data.methods, ...registry.data.coreMethods] : [];
  const active = all.find((m) => m.key === running);
  const assessment = active && registry.data?.assessments.find((a) => a.key === active.assessmentKey);
  if (current && active && assessment) {
    return <ExerciseRunner domainId={current} method={active} assessment={assessment} onBack={() => setRunning(null)} />;
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'methods', label: 'Ejercicios' },
    { id: 'capabilities', label: 'Capacidades' },
    ...(registry.data && registry.data.engine.portfolioCardTypes.length > 0
      ? [{ id: 'portfolio' as const, label: 'Portafolio' }]
      : []),
  ];
  const shownTab = tabs.some((t) => t.id === tab) ? tab : 'methods';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Practicar</h1>
          <p className="text-sm text-muted-foreground">Intenta recordar o producir antes de ver la respuesta.</p>
        </div>
        <label className="text-sm">
          <span className="mr-2">Dominio</span>
          <select
            className="rounded-md border bg-card px-2 py-1"
            value={current ?? ''}
            onChange={(e) => {
              setDomainId(e.target.value);
              setRunning(null);
            }}
          >
            {domains.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div role="tablist" aria-label="Vista" className="flex gap-1 border-b">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={shownTab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              '-mb-px border-b-2 px-3 py-1.5 text-sm',
              shownTab === t.id ? 'border-primary font-medium' : 'border-transparent text-muted-foreground',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {registry.isPending && <p className="text-muted-foreground">Cargando métodos…</p>}
      {registry.isError && <p role="alert" className="text-destructive">{registry.error.message}</p>}
      {registry.data && current && shownTab === 'methods' && <MethodList registry={registry.data} onPractice={setRunning} />}
      {current && shownTab === 'capabilities' && <CapabilityPanel domainId={current} />}
      {current && shownTab === 'portfolio' && <Portfolio domainId={current} />}
    </div>
  );
}

function MethodList({ registry, onPractice }: { registry: DomainRegistry; onPractice: (key: string) => void }) {
  return (
    <div className="space-y-6">
      <MethodGroup title={registry.engine.label} methods={registry.methods} onPractice={onPractice} />
      {registry.coreMethods.length > 0 && (
        <MethodGroup title="Núcleo común" methods={registry.coreMethods} onPractice={onPractice} />
      )}
    </div>
  );
}

function MethodGroup({
  title,
  methods,
  onPractice,
}: {
  title: string;
  methods: PracticeMethod[];
  onPractice: (key: string) => void;
}) {
  return (
    <section className="space-y-2" aria-label={title}>
      <h2 className="text-lg font-semibold">{title}</h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {methods.map((m) => (
          <li key={m.key}>
            <Card className="flex h-full flex-col gap-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <CardTitle>{m.label}</CardTitle>
                <EvidenceBadge strength={m.evidenceStrength} />
              </div>
              <CardDescription>{m.description}</CardDescription>
              <p className="text-xs text-muted-foreground">
                {INTERACTION_LABELS[m.interaction]} · {m.contentTypeLabels.map((c) => c.label).join(', ')}
              </p>
              <div className="mt-auto">
                <Button size="sm" aria-label={`Practicar ${m.label}`} onClick={() => onPractice(m.key)}>
                  Practicar
                </Button>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}
