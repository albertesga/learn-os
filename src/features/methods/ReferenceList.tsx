import type { EvidenceReference, ReferenceLink } from '@/lib/ipc/methodology';
import { VerificationBadge } from './EvidenceBadge';

interface Props {
  links: ReferenceLink[];
  references: EvidenceReference[];
}

/** References cited by a method or technique. Unverified ones are marked and show no findings. */
export function ReferenceList({ links, references }: Props) {
  if (links.length === 0) return <p className="text-sm text-muted-foreground">Sin referencias: evidencia limitada.</p>;
  return (
    <ul className="space-y-2" aria-label="Referencias">
      {links.map((l) => {
        const r = references.find((x) => x.id === l.referenceId);
        if (!r) return null;
        const link = r.doi ? `https://doi.org/${r.doi}` : r.url;
        return (
          <li key={l.referenceId} className="text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">
                {r.authors} ({r.year})
              </span>
              <VerificationBadge verification={r.verification} />
            </div>
            <p className="italic">{r.title}{r.venue ? `. ${r.venue}` : ''}</p>
            {link && <p className="break-all text-xs text-muted-foreground">{link}</p>}
            {l.supports && <p className="text-muted-foreground">Respalda: {l.supports}</p>}
            {r.verification === 'verified' ? (
              <p className="text-muted-foreground">{r.summary}</p>
            ) : (
              <p className="text-warning-foreground">Hallazgos pendientes de verificar.</p>
            )}
            {r.population && <p className="text-xs text-muted-foreground">Población: {r.population}</p>}
          </li>
        );
      })}
    </ul>
  );
}
