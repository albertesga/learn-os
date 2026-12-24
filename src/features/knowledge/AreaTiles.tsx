import { domainClass } from '@/lib/domainTheme';
import type { LibraryArea } from '@/lib/ipc/organization';
import { cn } from '@/lib/utils';

export const areaText = (a: LibraryArea) => {
  const parts = [a.remembered > 0 && `${a.remembered} ${a.remembered === 1 ? 'recordada' : 'recordadas'}`, a.inProgress > 0 && `${a.inProgress} en marcha`].filter(Boolean);
  return parts.length ? parts.join(', ') : 'Sin empezar';
};

/** Remembered, in progress and not started cards as parts of a bar. The figures always go next to it as text. */
export function AreaBar({ area: a, className }: { area: LibraryArea; className?: string }) {
  const part = (n: number) => `${(n / Math.max(a.total, 1)) * 100}%`;
  return (
    <span aria-hidden className={cn('flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-current/20', className)}>
      {a.remembered > 0 && <span className="h-full min-w-1 bg-current" style={{ width: part(a.remembered) }} />}
      {a.inProgress > 0 && <span className="h-full min-w-1 bg-current/55" style={{ width: part(a.inProgress) }} />}
    </span>
  );
}

interface TilesProps {
  areas: LibraryArea[];
  label?: string;
  /** Chosen area, when the tiles filter a list; leave it out when each one opens its own screen. */
  value?: string;
  onChange: (domainId: string) => void;
}

/** The domains of the library as big buttons with their colour and their cards remembered, in progress and not started. */
export function AreaTiles({ areas, label = 'Áreas', value, onChange }: TilesProps) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
      {areas.map((a) => {
        const on = a.domainId === value;
        return (
          <button
            key={a.domainId}
            type="button"
            aria-pressed={value === undefined ? undefined : on}
            aria-label={`${a.name}, ${a.total} ${a.total === 1 ? 'tarjeta' : 'tarjetas'}, ${areaText(a).toLowerCase()}`}
            onClick={() => onChange(on ? '' : a.domainId)}
            className={cn(
              'grid content-start gap-3 rounded-2xl p-5 text-left transition-colors',
              domainClass(a.domainId),
              on ? 'bg-domain text-domain-on' : 'bg-domain-soft text-domain-text hover:ring-2 hover:ring-domain',
            )}
          >
            <span className="flex items-baseline justify-between gap-2">
              <span className="font-display text-xl font-bold">{a.name}</span>
              <span className="font-semibold">{a.total}</span>
            </span>
            <AreaBar area={a} />
            <span className="text-[15px]">{areaText(a)}</span>
          </button>
        );
      })}
    </div>
  );
}
