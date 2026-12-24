import { Ring } from '@/components/ui/ring';
import { domainClass } from '@/lib/domainTheme';
import type { Goal } from '@/lib/ipc/goals';
import { cn } from '@/lib/utils';

/** One goal at a glance: ring, title and figures. */
export function GoalRing({ goal: g, domainName }: { goal: Goal; domainName: string }) {
  return (
    <div className={cn('flex items-center gap-4', domainClass(g.domainId))}>
      <Ring value={g.progress.current} target={g.progress.target} />
      <div className="min-w-0">
        <p className="font-display text-lg leading-tight font-semibold">{g.title}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {domainName}, {g.progress.current} de {g.progress.target}
        </p>
      </div>
    </div>
  );
}
