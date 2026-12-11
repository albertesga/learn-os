import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/field';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { IpcError } from '@/lib/ipc/core';
import { useAddRestDay, useRemoveRestDay, useSessionMax, useSetSessionMax, useCalendar } from './usePlanner';
import { addDays } from './dates';

/** Session length and one-off rest days. Daily/weekly budgets, study days and per-domain minutes live in the profile. */
export function TimeSettings({ today, onOpenProfile }: { today: string; onOpenProfile?: () => void }) {
  const max = useSessionMax();
  const setMax = useSetSessionMax();
  const profile = useLearningProfile();
  const [value, setValue] = useState<string | null>(null);
  const [restDate, setRestDate] = useState('');
  const [reason, setReason] = useState('');
  const addRest = useAddRestDay();
  const removeRest = useRemoveRestDay();
  const upcoming = useCalendar(today, addDays(today, 60));
  const rests = upcoming.data?.days.filter((d) => d.isRestDay) ?? [];
  const budget = profile.data?.data.budget;
  const err = setMax.error instanceof IpcError ? setMax.error.message : null;

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <CardTitle>Tiempo</CardTitle>
        <CardDescription>
          {budget
            ? `Presupuesto del perfil: ${budget.dailyMinutes} min al día y ${budget.weeklyMinutes} min a la semana.`
            : 'Aún no has definido tu presupuesto de tiempo en el perfil.'}{' '}
          Los días de estudio y los minutos por dominio también se editan en el perfil.
          {onOpenProfile && <> <Button size="sm" variant="ghost" onClick={onOpenProfile}>Abrir perfil</Button></>}
        </CardDescription>
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (value !== null) setMax.mutate(Number(value), { onSuccess: () => setValue(null) });
          }}
        >
          <Field label="Duración máxima de una sesión (min)" hint="Convención del producto (45 min por defecto); no es un valor científico.">
            {(id) => <Input id={id} type="number" min={5} max={240} value={value ?? max.data ?? ''} onChange={(e) => setValue(e.target.value)} />}
          </Field>
          <Button type="submit" disabled={value === null}>Guardar</Button>
        </form>
        {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
      </Card>
      <Card className="space-y-3">
        <CardTitle>Días de descanso</CardTitle>
        <CardDescription>Un descanso no recibe plan propuesto y no cuenta como día de estudio. No se arrastra nada al día siguiente.</CardDescription>
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (restDate) addRest.mutate({ date: restDate, reason }, { onSuccess: () => { setRestDate(''); setReason(''); } });
          }}
        >
          <Field label="Fecha">{(id) => <Input id={id} type="date" value={restDate} min={today} onChange={(e) => setRestDate(e.target.value)} />}</Field>
          <Field label="Motivo (opcional)">{(id) => <Input id={id} value={reason} onChange={(e) => setReason(e.target.value)} />}</Field>
          <Button type="submit" disabled={!restDate}>Marcar descanso</Button>
        </form>
        <ul className="space-y-1 text-sm">
          {rests.length === 0 && <li className="text-muted-foreground">No hay descansos puntuales en los próximos 60 días.</li>}
          {rests.map((d) => (
            <li key={d.date} className="flex items-center gap-2">
              {d.date}{d.restReason && ` · ${d.restReason}`}
              <Button size="sm" variant="ghost" onClick={() => removeRest.mutate(d.date)}>Quitar</Button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
