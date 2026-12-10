import { useState } from 'react';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { EVIDENCE_STRENGTHS, STRENGTH_HELP } from '@/lib/ipc/methodology';
import { EvidenceBadge } from './EvidenceBadge';
import { MethodCard } from './MethodCard';
import { ReferenceList } from './ReferenceList';
import { useRegistry } from './useRegistry';

/** Explorer of the methodology registry. Everything shown comes from the registry data. */
export function MethodsExplorer() {
  const profile = useLearningProfile();
  const [domainId, setDomainId] = useState<string | null>(null);
  const domains = profile.data?.catalog ?? [];
  const current = domainId ?? domains[0]?.id ?? null;
  const registry = useRegistry(current);

  if (profile.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (profile.isError) return <p role="alert" className="text-destructive">{profile.error.message}</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Métodos</h1>
          <p className="text-sm text-muted-foreground">Cómo aprende cada dominio y con qué evidencia.</p>
        </div>
        <label className="text-sm">
          <span className="mr-2">Dominio</span>
          <select
            className="rounded-md border bg-card px-2 py-1"
            value={current ?? ''}
            onChange={(e) => setDomainId(e.target.value)}
          >
            {domains.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {registry.isPending && <p className="text-muted-foreground">Cargando métodos…</p>}
      {registry.isError && <p role="alert" className="text-destructive">{registry.error.message}</p>}
      {registry.data && (
        <>
          <Card>
            <CardTitle>{registry.data.engine.label}</CardTitle>
            <CardDescription>{registry.data.engine.description}</CardDescription>
            {registry.data.isGeneric && (
              <p className="mt-2 text-sm">Este dominio no tiene motor propio y usa el núcleo común.</p>
            )}
            <p className="mt-3 text-sm font-medium">Capacidades que se registran por separado</p>
            <ul className="mt-1 flex flex-wrap gap-2 text-sm" aria-label="Capacidades">
              {registry.data.dimensions
                .filter((d) => d.engineId === registry.data.engine.id)
                .map((d) => (
                  <li key={d.key} className="rounded-full border px-2 py-0.5" title={d.description}>
                    {d.label}
                  </li>
                ))}
            </ul>
          </Card>

          <section aria-labelledby="methods-heading" className="space-y-3">
            <h2 id="methods-heading" className="text-lg font-semibold">
              Métodos de práctica
            </h2>
            {registry.data.methods.map((m) => (
              <MethodCard key={m.key} method={m} registry={registry.data} />
            ))}
          </section>

          {registry.data.coreMethods.length > 0 && (
            <section aria-labelledby="core-heading" className="space-y-3">
              <h2 id="core-heading" className="text-lg font-semibold">
                Métodos del núcleo común
              </h2>
              {registry.data.coreMethods.map((m) => (
                <MethodCard key={m.key} method={m} registry={registry.data} />
              ))}
            </section>
          )}

          <section aria-labelledby="templates-heading" className="space-y-2">
            <h2 id="templates-heading" className="text-lg font-semibold">
              Plantillas de sesión
            </h2>
            <p className="text-sm text-muted-foreground">Los minutos de cada paso son una convención configurable, no un dato de la evidencia.</p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {registry.data.templates.map((t) => (
                <li key={t.key}>
                  <Card className="space-y-1">
                    <CardTitle>{t.label}</CardTitle>
                    <CardDescription>{t.description}</CardDescription>
                    <ol className="list-decimal pl-5 text-sm">
                      {t.steps.map((s, i) => {
                        const m = [...registry.data.methods, ...registry.data.coreMethods].find((x) => x.key === s.method);
                        return (
                          <li key={i}>
                            {m?.label ?? s.method} · {s.minutes} min
                          </li>
                        );
                      })}
                    </ol>
                  </Card>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="core-techniques" className="space-y-3">
            <h2 id="core-techniques" className="text-lg font-semibold">
              Núcleo común: técnicas
            </h2>
            {registry.data.techniques.map((t) => (
              <Card key={t.key} className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle>{t.label}</CardTitle>
                  <EvidenceBadge strength={t.evidenceStrength} />
                </div>
                <CardDescription>{t.description}</CardDescription>
                <p className="text-sm">{t.evidenceStatement}</p>
                {t.populationLimitations && <p className="text-sm text-muted-foreground">{t.populationLimitations}</p>}
                <details>
                  <summary className="cursor-pointer text-sm">Referencias ({t.references.length})</summary>
                  <div className="pt-2">
                    <ReferenceList links={t.references} references={registry.data.references} />
                  </div>
                </details>
              </Card>
            ))}
          </section>

          <section aria-labelledby="strengths" className="space-y-2">
            <h2 id="strengths" className="text-lg font-semibold">
              Cómo leer la evidencia
            </h2>
            <ul className="space-y-1 text-sm">
              {EVIDENCE_STRENGTHS.map((s) => (
                <li key={s} className="flex flex-wrap items-center gap-2">
                  <EvidenceBadge strength={s} /> {STRENGTH_HELP[s]}
                </li>
              ))}
            </ul>
            <p className="text-sm text-muted-foreground">
              Los niveles CEFR son un marco de referencia: la app nunca asigna ni certifica un nivel.
            </p>
          </section>
        </>
      )}
    </div>
  );
}
