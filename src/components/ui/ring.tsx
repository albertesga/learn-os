import { cn } from '@/lib/utils';

/** Progress ring in the colour of the domain. The figures are also given as text. */
export function Ring({ value, target, className }: { value: number; target: number; className?: string }) {
  const r = 36;
  const length = 2 * Math.PI * r;
  const part = target > 0 ? Math.min(1, value / target) : 0;
  return (
    <svg viewBox="0 0 84 84" role="img" aria-label={`${value} de ${target}`} className={cn('size-21 shrink-0', className)}>
      <circle cx="42" cy="42" r={r} fill="none" strokeWidth="10" className="stroke-domain-soft" />
      {part > 0 && (
        <circle cx="42" cy="42" r={r} fill="none" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${length * part} ${length}`} transform="rotate(-90 42 42)" className="stroke-domain" />
      )}
      <text x="42" y="49" textAnchor="middle" className="fill-foreground font-display text-[21px] font-bold">
        {value}
      </text>
    </svg>
  );
}
