import { STRENGTH_HELP, STRENGTH_LABELS, VERIFICATION_LABELS, type EvidenceStrength, type Verification } from '@/lib/ipc/methodology';
import { cn } from '@/lib/utils';

const STRENGTH_STYLE: Record<EvidenceStrength, string> = {
  strong: 'border-success/40 bg-success-soft text-success-foreground',
  moderate: 'border-info/40 bg-info-soft text-info-foreground',
  limited: 'border-warning/50 bg-warning-soft text-warning-foreground',
  practical_heuristic: 'border-border bg-neutral-soft text-neutral-foreground',
  experimental: 'border-experimental-foreground/40 bg-experimental-soft text-experimental-foreground',
};

export function EvidenceBadge({ strength }: { strength: EvidenceStrength }) {
  return (
    <span
      title={STRENGTH_HELP[strength]}
      data-strength={strength}
      className={cn('inline-flex rounded-full border px-2 py-0.5 text-xs font-medium', STRENGTH_STYLE[strength])}
    >
      {STRENGTH_LABELS[strength]}
    </span>
  );
}

export function VerificationBadge({ verification }: { verification: Verification }) {
  return (
    <span
      className={cn(
        'inline-flex rounded border px-1.5 text-xs',
        verification === 'verified' ? 'border-success/40 text-success-foreground' : 'border-warning/50 bg-warning-soft text-warning-foreground',
      )}
    >
      {VERIFICATION_LABELS[verification]}
    </span>
  );
}
