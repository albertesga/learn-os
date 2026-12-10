import { Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/field';
import { IpcError } from '@/lib/ipc/core';
import { fieldKindSchema, type CardType, type FieldDef, type FieldKind } from '@/lib/ipc/knowledge';
import type { LearningDomain } from '@/lib/ipc/profile';
import { useSaveCardType } from './useKnowledge';

const KIND_LABELS: Record<FieldKind, string> = {
  text: 'Texto corto',
  long_text: 'Texto largo',
  list: 'Lista',
  url: 'URL',
  historical_date: 'Fecha histórica',
  rating: 'Valoración 1–5',
  choice: 'Opción de una lista',
};

/** Creates a custom card type, or edits one (fields can be added, renamed or retired, never removed). */
export function CardTypeEditor({
  domains,
  existing,
  onDone,
}: {
  domains: LearningDomain[];
  existing?: CardType;
  onDone: (t: CardType) => void;
}) {
  const save = useSaveCardType();
  const [domainId, setDomainId] = useState<string>(existing?.domainId ?? domains[0]?.id ?? '');
  const [label, setLabel] = useState(existing?.label ?? '');
  const [fields, setFields] = useState<(FieldDef & { optionsText?: string })[]>(existing?.fields ?? []);
  const original = new Set(existing?.fields.map((f) => f.key));
  const update = (i: number, patch: Partial<FieldDef & { optionsText?: string }>) =>
    setFields((fs) => fs.map((f, j) => (j === i ? { ...f, ...patch } : f)));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const clean: FieldDef[] = fields.map(({ optionsText, ...f }) => ({
      ...f,
      options: f.kind === 'choice' ? (optionsText ?? (f.options ?? []).join(', ')).split(',').map((o) => o.trim()).filter(Boolean) : undefined,
    }));
    save.mutate(
      { id: existing?.id, input: { domainId: domainId === '*' ? null : domainId, label, fields: clean } },
      { onSuccess: onDone },
    );
  };

  return (
    <form onSubmit={submit} className="space-y-4 rounded-lg border bg-card p-4">
      <h2 className="font-semibold">{existing ? `Editar tipo «${existing.label}»` : 'Nuevo tipo de tarjeta'}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nombre del tipo">{(id) => <Input id={id} value={label} onChange={(e) => setLabel(e.target.value)} />}</Field>
        <Field label="Dominio del tipo">
          {(id) => (
            <Select id={id} value={domainId} disabled={!!existing} onChange={(e) => setDomainId(e.target.value)}>
              <option value="*">Todos los dominios</option>
              {domains.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      {fields.map((f, i) => (
        <div key={i} className="grid gap-2 rounded-md border p-3 sm:grid-cols-[1fr_12rem_auto] sm:items-end">
          <Field label={`Campo ${i + 1}`}>
            {(id) => <Input id={id} value={f.label} disabled={f.archived} onChange={(e) => update(i, { label: e.target.value })} />}
          </Field>
          <Field label={`Clase del campo ${i + 1}`}>
            {(id) => (
              <Select
                id={id}
                value={f.kind}
                disabled={original.has(f.key)}
                onChange={(e) => update(i, { kind: fieldKindSchema.parse(e.target.value) })}
              >
                {Object.entries(KIND_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          {original.has(f.key) ? (
            <Button variant="ghost" size="sm" onClick={() => update(i, { archived: !f.archived })}>
              {f.archived ? 'Recuperar' : 'Retirar'}
            </Button>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => setFields((fs) => fs.filter((_, j) => j !== i))}>
              Quitar
            </Button>
          )}
          {f.kind === 'choice' && (
            <div className="sm:col-span-3">
              <Field label={`Opciones del campo ${i + 1}`} hint="Separadas por comas">
                {(id, d) => (
                  <Input
                    id={id}
                    aria-describedby={d}
                    value={f.optionsText ?? (f.options ?? []).join(', ')}
                    onChange={(e) => update(i, { optionsText: e.target.value })}
                  />
                )}
              </Field>
            </div>
          )}
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => setFields((fs) => [...fs, { key: '', label: '', kind: 'text' }])}>
        <Plus /> Añadir campo
      </Button>
      {save.isError && (
        <ul role="alert" className="text-sm text-destructive">
          {(save.error instanceof IpcError && save.error.issues.length ? save.error.issues.map((i) => i.message) : [save.error.message]).map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
      <div className="flex justify-end">
        <Button type="submit" disabled={save.isPending}>
          Guardar tipo
        </Button>
      </div>
    </form>
  );
}
