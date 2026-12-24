import type { KeyboardEvent, ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface TabsProps<T extends string> {
  label: string;
  tabs: readonly { id: T; label: ReactNode }[];
  value: T;
  onChange: (t: T) => void;
  className?: string;
}

/** Tab bar; the caller renders the selected panel. Only the selected tab is a Tab stop: arrows, Home and End move. */
export function Tabs<T extends string>({ label, tabs, value, onChange, className }: TabsProps<T>) {
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = tabs.findIndex((t) => t.id === value);
    const to = { ArrowRight: (at + 1) % tabs.length, ArrowLeft: (at - 1 + tabs.length) % tabs.length, Home: 0, End: tabs.length - 1 }[e.key];
    const tab = to === undefined ? undefined : tabs[to];
    if (!tab) return;
    e.preventDefault();
    e.currentTarget.querySelectorAll<HTMLElement>('[role=tab]')[to!]?.focus();
    onChange(tab.id);
  };
  return (
    <div onKeyDown={onKeyDown} role="tablist" aria-label={label} className={cn('flex flex-wrap gap-2', className)}>
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          type="button"
          aria-selected={value === t.id}
          tabIndex={value === t.id ? 0 : -1}
          onClick={() => onChange(t.id)}
          className={cn(
            'inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-[15px] font-semibold transition-colors',
            value === t.id ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground hover:bg-border',
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
