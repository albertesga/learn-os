import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { StarterPrompt } from '@/features/starter/StarterPrompt';
import { Button } from '@/components/ui/button';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import type { CalItem } from '@/lib/ipc/calendar';
import type { Recommendation } from '@/lib/ipc/planning';
import { Recommendations } from './Recommendations';
import { TodayPlan } from './TodayPlan';
import { CalendarView } from './CalendarView';
import { EntryForm } from './EntryForm';
import { TimeSettings } from './TimeSettings';
import { monthTitle, longDate, rangeOf, shift, toDateString, weekStart, type CalView } from './dates';
import { useCalendar } from './usePlanner';

type Tab = 'today' | 'calendar' | 'time';
const VIEWS: { id: CalView; label: string }[] = [
  { id: 'day', label: 'Día' },
  { id: 'week', label: 'Semana' },
  { id: 'month', label: 'Mes' },
];

interface Props {
  onLaunch?: (item: CalItem) => void;
  onOpenProfile?: () => void;
  onOpenStarter?: () => void;
  onOpenRecommendation?: (r: Recommendation) => void;
  initialTab?: Tab;
}

export function PlannerHome({ onLaunch, onOpenProfile, onOpenStarter, onOpenRecommendation, initialTab = 'today' }: Props) {
  const profile = useLearningProfile();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [view, setView] = useState<CalView>('week');
  const [anchor, setAnchor] = useState(() => toDateString(new Date()));
  const [adding, setAdding] = useState(false);
  const range = rangeOf(view, anchor);
  const calendar = useCalendar(range.from, range.to);
  const domains = profile.data?.catalog ?? [];
  const domainName = (id: string | null) => domains.find((d) => d.id === id)?.name ?? '';
  const title = view === 'day' ? longDate(anchor) : view === 'week' ? `Semana del ${weekStart(anchor)}` : monthTitle(anchor);

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title">Plan</h1>
        <div className="flex gap-1" role="tablist" aria-label="Secciones del plan">
          <Button size="sm" role="tab" aria-selected={tab === 'today'} variant={tab === 'today' ? 'default' : 'outline'} onClick={() => setTab('today')}>Hoy</Button>
          <Button size="sm" role="tab" aria-selected={tab === 'calendar'} variant={tab === 'calendar' ? 'default' : 'outline'} onClick={() => setTab('calendar')}>Calendario</Button>
          <Button size="sm" role="tab" aria-selected={tab === 'time'} variant={tab === 'time' ? 'default' : 'outline'} onClick={() => setTab('time')}>Tiempo</Button>
        </div>
      </header>
      {tab === 'today' && (
        <div className="space-y-6">
          {onOpenStarter && <StarterPrompt onOpen={onOpenStarter} />}
          <TodayPlan />
          <Recommendations onOpen={onOpenRecommendation} />
        </div>
      )}
      {tab === 'time' && <TimeSettings today={calendar.data?.today ?? toDateString(new Date())} onOpenProfile={onOpenProfile} />}
      {tab === 'calendar' && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="icon" variant="outline" aria-label="Anterior" onClick={() => setAnchor(shift(view, anchor, -1))}><ChevronLeft /></Button>
            <Button size="sm" variant="outline" onClick={() => setAnchor(toDateString(new Date()))}>Hoy</Button>
            <Button size="icon" variant="outline" aria-label="Siguiente" onClick={() => setAnchor(shift(view, anchor, 1))}><ChevronRight /></Button>
            <h2 className="px-2 text-base font-medium capitalize">{title}</h2>
            <div className="ml-auto flex gap-1" role="group" aria-label="Vista">
              {VIEWS.map((v) => (
                <Button key={v.id} size="sm" variant={view === v.id ? 'default' : 'outline'} aria-pressed={view === v.id} onClick={() => setView(v.id)}>{v.label}</Button>
              ))}
            </div>
            <Button size="sm" onClick={() => setAdding(true)}>Planificar</Button>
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
        </>
      )}
    </div>
  );
}
