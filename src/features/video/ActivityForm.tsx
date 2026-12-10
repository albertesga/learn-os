import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/field';
import { IpcError } from '@/lib/ipc/core';
import type { ActivityType } from '@/lib/ipc/videoSessions';

type Values = Record<string, string>;

/** Response form of an activity: one control per field of the catalog entry (data, not code). */
export function ActivityForm({
  type,
  pending,
  error,
  onSubmit,
  onCancel,
  cancelLabel = 'Cancelar',
}: {
  type: ActivityType;
  pending: boolean;
  error: unknown;
  onSubmit: (response: Record<string, unknown>) => void;
  onCancel?: () => void;
  cancelLabel?: string;
}) {
  const [values, setValues] = useState<Values>({});
  const issues = error instanceof IpcError ? Object.fromEntries(error.issues.map((i) => [i.path, i.message])) : {};
  const general = error instanceof IpcError && issues['response'] ? issues['response'] : error instanceof Error && !(error instanceof IpcError && error.issues.length) ? error.message : null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const response: Record<string, unknown> = {};
    for (const f of type.fields) {
      const v = values[f.key] ?? '';
      response[f.key] = f.kind === 'items' ? v.split('\n') : v;
    }
    onSubmit(response);
  };

  return (
    <form onSubmit={submit} className="space-y-3" aria-label={type.label}>
      <p className="text-sm text-muted-foreground">{type.instructions}</p>
      {type.fields.map((f) => (
        <Field
          key={f.key}
          label={f.label}
          hint={f.kind === 'items' ? 'Un elemento por línea' : undefined}
          error={issues[`response.${f.key}`]}
        >
          {(id, d) =>
            f.kind === 'text' ? (
              <Input id={id} aria-describedby={d} value={values[f.key] ?? ''} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} />
            ) : (
              <Textarea
                id={id}
                aria-describedby={d}
                rows={f.kind === 'items' ? 4 : 5}
                value={values[f.key] ?? ''}
                onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
              />
            )
          }
        </Field>
      ))}
      {general && <p role="alert" className="text-sm text-destructive">{general}</p>}
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          Guardar respuesta
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            {cancelLabel}
          </Button>
        )}
      </div>
    </form>
  );
}
