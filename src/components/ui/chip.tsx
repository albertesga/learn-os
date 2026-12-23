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
        'min-h-10 rounded-xl border-2 px-4 text-[15px] font-medium transition-colors',
        selected ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-muted',
      )}
    >
      {children}
    </button>
  );
}
