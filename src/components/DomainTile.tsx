import { Scene } from '@/components/scenes/Scene';
import { domainClass } from '@/lib/domainTheme';
import { cn } from '@/lib/utils';

interface Props {
  domainId: string;
  name: string;
  detail?: string;
  /** Accessible name, when the visible text does not say what the button does. */
  label?: string;
  pressed?: boolean;
  onClick: () => void;
}

/** Picture button of a domain. */
export function DomainTile({ domainId, name, detail, label, pressed, onClick }: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        'group flex h-48 w-full flex-col overflow-hidden rounded-3xl bg-domain text-left text-domain-on',
        pressed && 'outline-4 outline-offset-4 outline-foreground',
        domainClass(domainId),
      )}
    >
      <span className="relative block w-full flex-1 overflow-hidden">
        <Scene domainId={domainId} compact className="transition-transform duration-300 group-hover:scale-[1.03]" />
      </span>
      <span className="grid w-full px-4 py-3">
        <span className="font-display text-xl leading-tight font-semibold">{name}</span>
        {detail && <span className="truncate text-sm">{detail}</span>}
      </span>
    </button>
  );
}
