import type { ReactNode } from 'react';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { INTERACTION_LABELS, type DomainRegistry, type PracticeMethod } from '@/lib/ipc/methodology';
import { EvidenceBadge } from './EvidenceBadge';
import { ReferenceList } from './ReferenceList';

interface Props {
  method: PracticeMethod;
  registry: DomainRegistry;
  action?: ReactNode;
}

/** Generic view of one practice method, built only from registry data. */
export function MethodCard({ method, registry, action }: Props) {
  const dimension = registry.dimensions.find((d) => d.key === method.dimensionKey);
  const assessment = registry.assessments.find((a) => a.key === method.assessmentKey);
  const techniques = method.techniques.map((k) => registry.techniques.find((t) => t.key === k)?.label ?? k);
  return (
    <Card className="space-y-3" aria-label={method.label} role="article">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <CardTitle>{method.label}</CardTitle>
          <CardDescription>{method.description}</CardDescription>
        </div>
        <EvidenceBadge strength={method.evidenceStrength} />
      </div>
      <dl className="grid grid-cols-[max-content_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-muted-foreground">Ejercicio</dt>
        <dd>{INTERACTION_LABELS[method.interaction]}</dd>
        <dt className="text-muted-foreground">Contenido</dt>
        <dd>{method.contentTypeLabels.map((c) => c.label).join(', ') || 'Crea tarjetas nuevas'}</dd>
        <dt className="text-muted-foreground">Técnicas</dt>
        <dd>{techniques.join(', ')}</dd>
        <dt className="text-muted-foreground">Capacidad</dt>
        <dd>{dimension?.label ?? method.dimensionKey}</dd>
        <dt className="text-muted-foreground">Evaluación</dt>
        <dd>{assessment?.label ?? method.assessmentKey}</dd>
        <dt className="text-muted-foreground">Repaso</dt>
        <dd>{method.reviewCompatible ? 'Compatible con repaso espaciado' : 'No pensado para repaso espaciado'}</dd>
      </dl>
      <p className="text-sm">{method.evidenceStatement}</p>
      {method.populationLimitations && (
        <p className="text-sm text-muted-foreground">
          <span className="font-medium">Limitaciones de población:</span> {method.populationLimitations}
        </p>
      )}
      {method.implementationNotes && (
        <p className="text-sm text-muted-foreground">
          <span className="font-medium">Notas:</span> {method.implementationNotes}
        </p>
      )}
      <details>
        <summary className="cursor-pointer text-sm">Referencias ({method.references.length})</summary>
        <div className="pt-2">
          <ReferenceList links={method.references} references={registry.references} />
        </div>
      </details>
      {action}
    </Card>
  );
}
