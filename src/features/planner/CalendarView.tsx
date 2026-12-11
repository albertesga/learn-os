import type { CalItem, Calendar } from '@/lib/ipc/calendar';
import { cn } from '@/lib/utils';
import { DAY_NAMES, eachDay, longDate, parseDate } from './dates';
import { ItemRow } from './ItemRow';
import type { CalView } from './dates';

interface Props {
  view: CalView;
  calendar: Calendar;
  anchor: string;
  domainName: (id: string | null) => string;
  onSelectDay: (d: string) => void;
  onLaunch: (i: CalItem) => void;
}

/** Day, week and month layouts of the same data. All items come from the backend; nothing is computed here. */
export function CalendarView({ view, calendar, anchor, domainName, onSelectDay, onLaunch }: Props) {
  const byDay = new Map<string, CalItem[]>();
  for (const i of calendar.items) byDay.set(i.date, [...(byDay.get(i.date) ?? []), i]);
  const info = new Map(calendar.days.map((d) => [d.date, d]));
  const days = eachDay(calendar.from, calendar.to);

  if (view === 'day') {
    const items = byDay.get(anchor) ?? [];
    const d = info.get(anchor);
    return (
      <section aria-label={`Día ${anchor}`} className="space-y-2">
        {d?.isRestDay && <p className="rounded-md bg-muted p-2 text-sm">Día de descanso{d.restReason && `: ${d.restReason}`}.</p>}
        {d && !d.isStudyDay && !d.isRestDay && <p className="rounded-md bg-muted p-2 text-sm">Hoy no es día de estudio en tu perfil.</p>}
        {items.length === 0 && <p className="text-sm text-muted-foreground">Nada programado este día.</p>}
        <ul className="space-y-2">
          {items.map((i) => <ItemRow key={i.id} item={i} domainName={domainName} today={calendar.today} onLaunch={onLaunch} />)}
        </ul>
      </section>
    );
  }

  const cell = (date: string) => {
    const items = byDay.get(date) ?? [];
    const d = info.get(date);
    const month = parseDate(anchor).getMonth();
    const dim = view === 'month' && parseDate(date).getMonth() !== month;
    return (
      <li key={date} className={cn('min-h-24 rounded-md border bg-card p-2 text-xs', dim && 'opacity-50', d && !d.isStudyDay && 'bg-muted', date === calendar.today && 'ring-2 ring-primary')}>
        <button type="button" className="mb-1 font-medium underline-offset-2 hover:underline" aria-label={`Abrir ${longDate(date)}`} onClick={() => onSelectDay(date)}>
          {parseDate(date).getDate()}
        </button>
        {d?.isRestDay && <span className="ml-1 text-muted-foreground">descanso</span>}
        {view === 'month' ? (
          items.length > 0 && <p aria-label={`${items.length} actividades`}>{items.length} actividad{items.length === 1 ? '' : 'es'}</p>
        ) : (
          <ul className="space-y-1">
            {items.map((i) => (
              <li key={i.id} className={cn('rounded bg-muted px-1 py-0.5', i.notDone && 'text-muted-foreground')}>
                {i.count ? `${i.count} ` : ''}{i.title}
                <span className="block text-muted-foreground">{i.kindLabel}{i.minutes ? ` · ${i.minutes} min` : ''}{i.notDone ? ' · no realizada' : ''}</span>
              </li>
            ))}
          </ul>
        )}
      </li>
    );
  };

  return (
    <section aria-label={view === 'week' ? 'Semana' : 'Mes'} className="space-y-1">
      <ul className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground">
        {DAY_NAMES.map((n) => <li key={n}>{n}</li>)}
      </ul>
      <ul className="grid grid-cols-7 gap-1">{days.map(cell)}</ul>
    </section>
  );
}
