import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import type { CalItem } from '@/lib/ipc/calendar';
import { useEntryEvents, useEntryStatus, useMoveEntry } from './usePlanner';

const SOURCE_BADGE: Record<string, string> = { planned: 'planificada', done: 'realizada', derived: 'del sistema' };

export function itemSummary(i: CalItem): string {
  const parts = [i.kindLabel];
  if (i.minutes) parts.push(`${i.minutes} min`);
  if (i.startTime) parts.push(i.startTime);
  return parts.join(' · ');
}

interface Props {
  item: CalItem;
  domainName: (id: string | null) => string;
  today: string;
  onLaunch: (i: CalItem) => void;
}

/** One calendar item. Past, unfinished entries read "no realizada" with Reprogramar/Descartar: no lateness counters. */
export function ItemRow({ item: i, domainName, today, onLaunch }: Props) {
  const status = useEntryStatus();
  const move = useMoveEntry();
  const [date, setDate] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const events = useEntryEvents(showHistory ? i.entryId : null);
  const planned = i.source === 'planned' && i.entryId !== null;
  const open = planned && (i.status === 'planned' || i.status === 'deferred');
  const label = i.notDone ? 'no realizada' : i.status === 'deferred' ? 'aplazada' : i.status === 'overdue' ? 'pendiente' : SOURCE_BADGE[i.source];

  return (
    <li className="space-y-1 rounded-md border bg-card p-2 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className={i.status === 'done' || i.status === 'skipped' ? 'text-muted-foreground line-through' : 'font-medium'}>{i.title}</p>
          <p className="text-xs text-muted-foreground">
            {itemSummary(i)}{i.domainId && ` · ${domainName(i.domainId)}`} · {label}
          </p>
        </div>
        <div className="flex flex-wrap gap-1">
          {i.launchScreen && (i.launchable || i.source !== 'planned') && i.status !== 'done' && (
            <Button size="sm" variant="outline" onClick={() => onLaunch(i)}>{i.source === 'planned' ? 'Iniciar' : 'Abrir'}</Button>
          )}
          {planned && !i.launchable && i.launchScreen && <span className="self-center text-xs text-muted-foreground">Aún no se puede iniciar</span>}
          {open && (
            <>
              <Button size="sm" variant="ghost" onClick={() => status.mutate({ id: i.entryId!, status: 'done' })}>Hecha</Button>
              <Button size="sm" variant="ghost" onClick={() => status.mutate({ id: i.entryId!, status: 'skipped' })}>Omitir</Button>
              {i.status === 'planned' && <Button size="sm" variant="ghost" onClick={() => status.mutate({ id: i.entryId!, status: 'deferred' })}>Aplazar</Button>}
              <Button size="sm" variant="ghost" onClick={() => move.mutate({ id: i.entryId!, toOn: null })}>Reprogramar</Button>
              <Button size="sm" variant="ghost" onClick={() => status.mutate({ id: i.entryId!, status: 'discarded' })}>Descartar</Button>
            </>
          )}
          {planned && !open && i.status !== 'discarded' && (
            <Button size="sm" variant="ghost" onClick={() => status.mutate({ id: i.entryId!, status: 'planned' })}>Reabrir</Button>
          )}
        </div>
      </div>
      {open && (
        <div className="flex items-center gap-2">
          <Input aria-label={`Mover «${i.title}» a`} type="date" className="w-40" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
          <Button size="sm" variant="outline" disabled={!date} onClick={() => move.mutate({ id: i.entryId!, toOn: date }, { onSuccess: () => setDate('') })}>Mover</Button>
        </div>
      )}
      {(status.isError || move.isError) && (
        <p role="alert" className="text-xs text-destructive">{(status.error ?? move.error)?.message}</p>
      )}
      {planned && (
        <div>
          <Button size="sm" variant="ghost" onClick={() => setShowHistory((v) => !v)}>{showHistory ? 'Ocultar historial' : 'Historial'}</Button>
          {showHistory && (
            <ul className="text-xs text-muted-foreground">
              {events.data?.map((e) => (
                <li key={e.id}>{e.at.slice(0, 10)} · {e.kind}{e.fromOn && ` · de ${e.fromOn}`}{e.toOn && ` a ${e.toOn}`}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </li>
  );
}
