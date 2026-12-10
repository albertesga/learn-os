import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface ChipProps {
  selected: boolean;
  onToggle: () => void;
  children: ReactNode;
}

/** Toggleable option rendered as a pressed/unpressed button. */
export function Chip({ selected, onToggle, children }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onToggle}
      className={cn(
        'rounded-full border px-3 py-1 text-sm transition-colors',
        selected ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-muted',
      )}
    >
      {children}
    </button>
  );
}
