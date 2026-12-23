import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import type { CalItem } from '@/lib/ipc/calendar';
import { CalendarView } from './CalendarView';
import { EntryForm } from './EntryForm';
import { monthTitle, longDate, rangeOf, shift, toDateString, weekStart, type CalView } from './dates';
import { useCalendar } from './usePlanner';

const VIEWS: { id: CalView; label: string }[] = [
  { id: 'day', label: 'Día' },
  { id: 'week', label: 'Semana' },
  { id: 'month', label: 'Mes' },
];

/** Planned, done and expected study by day, week or month. */
export function CalendarHome({ onLaunch }: { onLaunch?: (item: CalItem) => void }) {
  const profile = useLearningProfile();
  const [view, setView] = useState<CalView>('week');
  const [anchor, setAnchor] = useState(() => toDateString(new Date()));
  const [adding, setAdding] = useState(false);
  const range = rangeOf(view, anchor);
  const calendar = useCalendar(range.from, range.to);
  const domains = profile.data?.catalog ?? [];
  const domainName = (id: string | null) => domains.find((d) => d.id === id)?.name ?? '';
  const title = view === 'day' ? longDate(anchor) : view === 'week' ? `Semana del ${longDate(weekStart(anchor)).replace(/^\S+, /, '')}` : monthTitle(anchor);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title first-letter:uppercase">{title}</h1>
        <Button onClick={() => setAdding(true)}>Planificar</Button>
      </header>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="icon" variant="outline" aria-label="Anterior" onClick={() => setAnchor(shift(view, anchor, -1))}><ChevronLeft /></Button>
        <Button size="sm" variant="outline" onClick={() => setAnchor(toDateString(new Date()))}>Hoy</Button>
        <Button size="icon" variant="outline" aria-label="Siguiente" onClick={() => setAnchor(shift(view, anchor, 1))}><ChevronRight /></Button>
        <div className="ml-auto flex gap-1" role="group" aria-label="Vista">
          {VIEWS.map((v) => (
            <Button key={v.id} size="sm" variant={view === v.id ? 'default' : 'ghost'} aria-pressed={view === v.id} onClick={() => setView(v.id)}>{v.label}</Button>
          ))}
        </div>
      </div>
      {adding && calendar.data && (
        <EntryForm date={anchor} domains={domains} sessionMax={calendar.data.sessionMaxMinutes} onDone={() => setAdding(false)} />
      )}
      {calendar.isPending && <p className="text-muted-foreground">Cargando…</p>}
      {calendar.isError && <p role="alert" className="text-destructive">{calendar.error.message}</p>}
      {calendar.data && (
        <CalendarView
          view={view}
          calendar={calendar.data}
          anchor={anchor}
          domainName={domainName}
          onSelectDay={(d) => { setAnchor(d); setView('day'); }}
          onLaunch={(i) => onLaunch?.(i)}
        />
      )}
    </div>
  );
}
