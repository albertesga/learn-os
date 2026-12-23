import { eachDay, toDateString, weekStart, addDays } from '@/features/planner/dates';
import { useCalendar } from '@/features/planner/usePlanner';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { domainClass } from '@/lib/domainTheme';
import type { LearningDomain } from '@/lib/ipc/profile';
import { cn } from '@/lib/utils';

const DAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const LONG = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const HEIGHT = 150;

/** Minutes studied this week, by day and domain. */
export function WeekBars({ domains }: { domains: LearningDomain[] }) {
  const from = weekStart(toDateString(new Date()));
  const calendar = useCalendar(from, addDays(from, 6));
  const budget = useLearningProfile().data?.data?.budget?.weeklyMinutes;
  if (!calendar.data) return calendar.isError ? <p role="alert" className="text-destructive">{calendar.error.message}</p> : null;
  const days = eachDay(from, addDays(from, 6)).map((date) => {
    const parts = new Map<string, number>();
    for (const i of calendar.data.items) {
      if (i.source === 'done' && i.date === date && i.minutes) parts.set(i.domainId ?? '', (parts.get(i.domainId ?? '') ?? 0) + i.minutes);
    }
    const sorted = domains.map((d) => d.id).concat('').filter((id) => parts.has(id)).map((id) => ({ id, minutes: parts.get(id)! }));
    return { date, parts: sorted, total: sorted.reduce((n, p) => n + p.minutes, 0) };
  });
  const total = days.reduce((n, d) => n + d.total, 0);
  const some = calendar.data.items.some((i) => i.source === 'done');
  const max = Math.max(20, ...days.map((d) => d.total));
  const used = domains.filter((d) => days.some((x) => x.parts.some((p) => p.id === d.id)));
  const spoken = days.map((d, i) => (d.total ? `${LONG[i]} ${d.total} min` : null)).filter(Boolean).join(', ');
  return (
    <section aria-label="Esta semana">
      <h1 className="page-title">
        {total === 0 ? (some ? 'Esta semana llevas menos de un minuto' : 'Esta semana aún no has estudiado') : `Esta semana llevas ${total}${budget ? ` de ${budget}` : ''} minutos`}
      </h1>
      <div role="img" aria-label={spoken || 'Sin minutos esta semana'} className="mt-6 grid grid-cols-7 items-end gap-3" style={{ height: total === 0 ? 56 : HEIGHT + 56 }}>
        {days.map((d, i) => (
          <div key={d.date} className="grid justify-items-center gap-1.5">
            {d.total > 0 && <span className="font-semibold">{d.total}</span>}
            <span className="flex w-full max-w-20 flex-col gap-0.5 overflow-hidden rounded-xl">
              {d.total === 0 && <span className="h-1.5 bg-muted" />}
              {d.parts.map((p) => (
                <span key={p.id} className={cn('w-full bg-domain', domainClass(p.id))} style={{ height: Math.max(4, (p.minutes / max) * HEIGHT) }} />
              ))}
            </span>
            <span className={d.date === calendar.data.today ? 'font-bold' : 'text-muted-foreground'}>{DAYS[i]}</span>
          </div>
        ))}
      </div>
      {used.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-5 text-sm">
          {used.map((d) => (
            <li key={d.id} className={cn('flex items-center gap-2', domainClass(d.id))}>
              <span aria-hidden className="size-3 rounded-full bg-domain" /> {d.name}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
