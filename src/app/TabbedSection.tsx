import type { ReactNode } from 'react';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Tabs } from '@/components/ui/tabs';

interface Props<T extends string> {
  label: string;
  tabs: readonly { id: T; name: string; count?: number }[];
  value: T;
  onChange: (t: T) => void;
  /** Hides the tabs while the content runs without distractions. */
  bare?: boolean;
  /** Changes when the content must start afresh. */
  resetKey: number;
  children: ReactNode;
}

/** Section with sub-screens. A crash in one of them leaves the tabs working. */
export function TabbedSection<T extends string>({ label, tabs, value, onChange, bare, resetKey, children }: Props<T>) {
  const first = tabs.find((t) => t.id !== value) ?? tabs[0]!;
  return (
    <div className={bare ? undefined : 'mx-auto max-w-6xl px-10 py-8'}>
      {!bare && (
        <Tabs
          label={label}
          className="mb-8 print:hidden"
          value={value}
          onChange={onChange}
          tabs={tabs.map((t) => ({
            id: t.id,
            label: t.count ? (
              <>
                {t.name}
                <span aria-label={`${t.count} pendientes`} className="rounded-full bg-accent px-2 text-sm text-accent-foreground">
                  {t.count}
                </span>
              </>
            ) : (
              t.name
            ),
          }))}
        />
      )}
      <ErrorBoundary key={`${value}:${resetKey}`} label={tabs.find((t) => t.id === value)?.name ?? label} onLeave={() => onChange(first.id)} leaveLabel={`Ir a ${first.name}`}>
        {children}
      </ErrorBoundary>
    </div>
  );
}
