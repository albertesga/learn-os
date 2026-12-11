import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Field, Input, Select } from '@/components/ui/field';
import { IpcError } from '@/lib/ipc/core';
import type { EntryInput } from '@/lib/ipc/calendar';
import type { LearningDomain } from '@/lib/ipc/profile';
import { useCreateEntry, useEntryKinds } from './usePlanner';

const errorText = (e: unknown) =>
  e instanceof IpcError && e.issues.length > 0 ? e.issues.map((i) => i.message).join(' ') : e instanceof Error ? e.message : 'Error';

interface Props {
  date: string;
  domains: LearningDomain[];
  sessionMax: number;
  onDone: () => void;
}

/** Plan an activity. The type list comes from the registry: Walk & Talk can be planned now, launched later. */
export function EntryForm({ date, domains, sessionMax, onDone }: Props) {
  const kinds = useEntryKinds();
  const create = useCreateEntry();
  const [kindKey, setKindKey] = useState('focus');
  const [domainId, setDomainId] = useState(domains[0]?.id ?? '');
  const [title, setTitle] = useState('');
  const [plannedOn, setPlannedOn] = useState(date);
  const [time, setTime] = useState('');
  const [minutes, setMinutes] = useState('25');
  const [error, setError] = useState<string | null>(null);
  const kind = kinds.data?.find((k) => k.key === kindKey);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const input: EntryInput = {
      kindKey,
      domainId: domainId || null,
      title: title.trim() || kind?.label || 'Actividad',
      plannedOn,
      startTime: time || null,
      plannedMinutes: Number(minutes),
    };
    create.mutate(input, { onSuccess: onDone, onError: (err) => setError(errorText(err)) });
  };

  return (
    <Card className="space-y-3">
      <CardTitle>Planificar actividad</CardTitle>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <Field label="Tipo">
          {(id) => (
            <Select id={id} value={kindKey} onChange={(e) => setKindKey(e.target.value)}>
              {kinds.data?.map((k) => (
                <option key={k.key} value={k.key}>{k.label}{k.launchable ? '' : ' (aún no se puede iniciar)'}</option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Dominio">
          {(id) => (
            <Select id={id} value={domainId} onChange={(e) => setDomainId(e.target.value)}>
              <option value="">Sin dominio</option>
              {domains.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Título">{(id) => <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={kind?.label} />}</Field>
        <Field label="Fecha">{(id) => <Input id={id} type="date" value={plannedOn} onChange={(e) => setPlannedOn(e.target.value)} required />}</Field>
        <Field label="Hora (opcional)">{(id) => <Input id={id} type="time" value={time} onChange={(e) => setTime(e.target.value)} />}</Field>
        <Field label="Duración (min)" hint={`Máximo por sesión: ${sessionMax} min.`}>
          {(id) => <Input id={id} type="number" min={5} max={240} value={minutes} onChange={(e) => setMinutes(e.target.value)} />}
        </Field>
        {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit" disabled={create.isPending}>Planificar</Button>
          <Button type="button" variant="outline" onClick={onDone}>Cancelar</Button>
        </div>
      </form>
    </Card>
  );
}
