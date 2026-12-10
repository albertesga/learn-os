import { Field, Input, Select, Textarea } from '@/components/ui/field';
import type { FieldDef } from '@/lib/ipc/knowledge';
import {
  CERTAINTY_LABELS,
  formatHistoricalDate,
  PRECISION_LABELS,
  REGISTER_LABELS,
  type HistoricalDateValue,
} from './format';

interface Props {
  def: FieldDef;
  value: unknown;
  error?: string;
  onChange: (value: unknown) => void;
}

/** Renders one card-type field according to its kind. */
export function TypeFieldInput({ def, value, error, onChange }: Props) {
  switch (def.kind) {
    case 'long_text':
      return (
        <Field label={def.label} error={error}>
          {(id, d) => (
            <Textarea id={id} aria-describedby={d} value={String(value ?? '')} onChange={(e) => onChange(e.target.value)} />
          )}
        </Field>
      );
    case 'list':
      return (
        <Field label={def.label} hint="Un elemento por línea" error={error}>
          {(id, d) => (
            <Textarea
              id={id}
              aria-describedby={d}
              value={Array.isArray(value) ? (value as string[]).join('\n') : ''}
              onChange={(e) => onChange(e.target.value.split('\n'))}
            />
          )}
        </Field>
      );
    case 'rating':
      return (
        <Field label={def.label} error={error}>
          {(id, d) => (
            <Select
              id={id}
              aria-describedby={d}
              value={typeof value === 'number' ? String(value) : ''}
              onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
            >
              <option value="">—</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Select>
          )}
        </Field>
      );
    case 'choice':
      return (
        <Field label={def.label} error={error}>
          {(id, d) => (
            <Select id={id} aria-describedby={d} value={String(value ?? '')} onChange={(e) => onChange(e.target.value)}>
              <option value="">—</option>
              {(def.options ?? []).map((o) => (
                <option key={o} value={o}>
                  {REGISTER_LABELS[o] ?? o}
                </option>
              ))}
            </Select>
          )}
        </Field>
      );
    case 'historical_date':
      return (
        <HistoricalDateInput
          label={def.label}
          value={(value as HistoricalDateValue | null) ?? null}
          error={error}
          onChange={onChange}
        />
      );
    default:
      return (
        <Field label={def.label} error={error}>
          {(id, d) => (
            <Input
              id={id}
              aria-describedby={d}
              type={def.kind === 'url' ? 'url' : 'text'}
              value={String(value ?? '')}
              onChange={(e) => onChange(e.target.value)}
            />
          )}
        </Field>
      );
  }
}

const num = (s: string) => (s.trim() === '' ? undefined : Number(s));

function HistoricalDateInput({
  label,
  value,
  error,
  onChange,
}: {
  label: string;
  value: HistoricalDateValue | null;
  error?: string;
  onChange: (v: HistoricalDateValue | null) => void;
}) {
  const v: HistoricalDateValue = value ?? { start: { year: 0 }, precision: 'year', certainty: 'certain' };
  const hasStart = value !== null;
  const set = (patch: Partial<HistoricalDateValue>) => onChange({ ...v, ...patch });
  // The UI asks for a positive year plus an era; the backend stores signed years without year 0.
  const era = (y: number) => (y < 0 ? 'bce' : 'ce');
  const signed = (abs: number | undefined, e: string) => (abs === undefined ? undefined : e === 'bce' ? -abs : abs);

  return (
    <fieldset className="space-y-3 rounded-md border p-3">
      <legend className="px-1 text-sm font-medium">{label}</legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Field label="Año inicial">
          {(id) => (
            <Input
              id={id}
              inputMode="numeric"
              value={hasStart && v.start.year !== 0 ? String(Math.abs(v.start.year)) : ''}
              onChange={(e) => {
                const y = signed(num(e.target.value), era(v.start.year));
                if (y === undefined) onChange(null);
                else set({ start: { ...v.start, year: y } });
              }}
            />
          )}
        </Field>
        <Field label="Era inicial">
          {(id) => (
            <Select
              id={id}
              value={era(v.start.year)}
              disabled={!hasStart}
              onChange={(e) => set({ start: { ...v.start, year: signed(Math.abs(v.start.year), e.target.value) ?? 0 } })}
            >
              <option value="ce">d.C.</option>
              <option value="bce">a.C.</option>
            </Select>
          )}
        </Field>
        <Field label="Mes (opcional)">
          {(id) => (
            <Input
              id={id}
              inputMode="numeric"
              disabled={!hasStart}
              value={v.start.month ?? ''}
              onChange={(e) => set({ start: { ...v.start, month: num(e.target.value) } })}
            />
          )}
        </Field>
        <Field label="Día (opcional)">
          {(id) => (
            <Input
              id={id}
              inputMode="numeric"
              disabled={!hasStart}
              value={v.start.day ?? ''}
              onChange={(e) => set({ start: { ...v.start, day: num(e.target.value) } })}
            />
          )}
        </Field>
        <Field label="Año final (rango)">
          {(id) => (
            <Input
              id={id}
              inputMode="numeric"
              disabled={!hasStart}
              value={v.end ? String(Math.abs(v.end.year)) : ''}
              onChange={(e) => {
                const abs = num(e.target.value);
                set({ end: abs === undefined ? undefined : { year: signed(abs, v.end ? era(v.end.year) : era(v.start.year)) ?? abs } });
              }}
            />
          )}
        </Field>
        <Field label="Era final">
          {(id) => (
            <Select
              id={id}
              disabled={!v.end}
              value={v.end ? era(v.end.year) : 'ce'}
              onChange={(e) => v.end && set({ end: { ...v.end, year: signed(Math.abs(v.end.year), e.target.value) ?? 0 } })}
            >
              <option value="ce">d.C.</option>
              <option value="bce">a.C.</option>
            </Select>
          )}
        </Field>
        <Field label="Precisión">
          {(id) => (
            <Select
              id={id}
              disabled={!hasStart}
              value={v.precision}
              onChange={(e) => set({ precision: e.target.value as HistoricalDateValue['precision'] })}
            >
              {Object.entries(PRECISION_LABELS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Certeza">
          {(id) => (
            <Select
              id={id}
              disabled={!hasStart}
              value={v.certainty}
              onChange={(e) => set({ certainty: e.target.value as HistoricalDateValue['certainty'] })}
            >
              {Object.entries(CERTAINTY_LABELS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <Field label="Notas sobre la fecha">
        {(id) => (
          <Input
            id={id}
            disabled={!hasStart}
            value={v.notes ?? ''}
            onChange={(e) => set({ notes: e.target.value || undefined })}
          />
        )}
      </Field>
      {hasStart && v.start.year !== 0 && (
        <p className="text-xs text-muted-foreground">
          Se mostrará: <span className="font-medium text-foreground">{formatHistoricalDate(v)}</span>
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}
