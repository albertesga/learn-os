import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface Props {
  icon: LucideIcon;
  title: string;
  /** What will appear here and how. */
  children: ReactNode;
  /** The step that fills the screen, as a button. */
  action?: ReactNode;
}

/** A screen or tab without content: says what it is for and offers the next step. */
export function EmptyState({ icon: Icon, title, children, action }: Props) {
  return (
    <div className="grid justify-items-center gap-4 rounded-3xl bg-muted px-8 py-14 text-center">
      <span aria-hidden className="relative grid size-24 place-items-center">
        <span className="absolute inset-0 rotate-6 rounded-3xl bg-accent" />
        <span className="absolute inset-0 -rotate-3 rounded-3xl bg-primary" />
        <Icon className="relative size-11 text-primary-foreground" strokeWidth={1.75} />
      </span>
      <h2 className="mt-1 text-2xl font-bold">{title}</h2>
      <p className="max-w-[52ch] text-lg text-muted-foreground">{children}</p>
      {action}
    </div>
  );
}
