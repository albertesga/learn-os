import { STRENGTH_HELP, STRENGTH_LABELS, VERIFICATION_LABELS, type EvidenceStrength, type Verification } from '@/lib/ipc/methodology';
import { cn } from '@/lib/utils';

const STRENGTH_STYLE: Record<EvidenceStrength, string> = {
  strong: 'border-emerald-600/40 bg-emerald-50 text-emerald-900',
  moderate: 'border-sky-600/40 bg-sky-50 text-sky-900',
  limited: 'border-amber-600/40 bg-amber-50 text-amber-900',
  practical_heuristic: 'border-slate-400/60 bg-slate-50 text-slate-800',
  experimental: 'border-fuchsia-600/40 bg-fuchsia-50 text-fuchsia-900',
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
        verification === 'verified' ? 'border-emerald-600/40 text-emerald-800' : 'border-amber-600/50 bg-amber-50 text-amber-900',
      )}
    >
      {VERIFICATION_LABELS[verification]}
    </span>
  );
}
