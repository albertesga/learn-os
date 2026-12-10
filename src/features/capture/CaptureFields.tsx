import { useQuery } from '@tanstack/react-query';
import { Chip } from '@/components/ui/chip';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { CAPTURE_KIND_LABELS, CAPTURE_KINDS, type CaptureInput } from '@/lib/ipc/capture';
import { SOURCE_KIND_LABELS } from '@/lib/ipc/knowledge';
import type { LearningDomain } from '@/lib/ipc/profile';
import { listLearningSources } from '@/lib/ipc/sources';

interface Props {
  value: CaptureInput;
  onChange: (v: CaptureInput) => void;
  domains: LearningDomain[];
  errors: Record<string, string>;
  /** Show the optional fields (title, domain, source, URL…). */
  expanded: boolean;
  autoFocus?: boolean;
}

const WITH_URL = new Set(['url', 'video_reference', 'book_reference']);

/** Fields shared by quick capture and the inbox editor. Only the content is required. */
export function CaptureFields({ value, onChange, domains, errors, expanded, autoFocus }: Props) {
  const set = (p: Partial<CaptureInput>) => onChange({ ...value, ...p });
  const sources = useQuery({
    queryKey: ['sources', 'list', { capture: true }],
    queryFn: () => listLearningSources({ limit: 200 }),
    enabled: expanded,
  });
  const showUrl = expanded || WITH_URL.has(value.kind);
  return (
    <div className="space-y-3">
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Tipo</legend>
        <div className="flex flex-wrap gap-1.5">
          {CAPTURE_KINDS.map((k) => (
            <Chip key={k} selected={value.kind === k} onToggle={() => set({ kind: k, timestamp: k === 'video_reference' ? value.timestamp : null })}>
              {CAPTURE_KIND_LABELS[k]}
            </Chip>
          ))}
        </div>
      </fieldset>
      <Field label="Contenido" error={errors.content}>
        {(id, d) => (
          <Textarea
            id={id}
            aria-describedby={d}
            aria-invalid={!!errors.content}
            autoFocus={autoFocus}
            className="min-h-24"
            value={value.content}
            onChange={(e) => set({ content: e.target.value })}
          />
        )}
      </Field>
      {showUrl && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="URL" error={errors.url}>
            {(id) => <Input id={id} type="url" value={value.url} onChange={(e) => set({ url: e.target.value })} />}
          </Field>
          {value.kind === 'video_reference' && (
            <Field label="Minuto" hint="mm:ss o h:mm:ss" error={errors.timestamp}>
              {(id, d) => <Input id={id} aria-describedby={d} value={value.timestamp ?? ''} onChange={(e) => set({ timestamp: e.target.value || null })} />}
            </Field>
          )}
        </div>
      )}
      {expanded && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Título (opcional)" error={errors.title}>
            {(id) => <Input id={id} value={value.title} onChange={(e) => set({ title: e.target.value })} />}
          </Field>
          <Field label="Dominio (opcional)" error={errors.domainId}>
            {(id) => (
              <Select id={id} value={value.domainId ?? ''} onChange={(e) => set({ domainId: e.target.value || null })}>
                <option value="">Sin dominio</option>
                {domains.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Fuente guardada (opcional)">
            {(id) => (
              <Select id={id} value={value.sourceId ?? ''} onChange={(e) => set({ sourceId: e.target.value ? Number(e.target.value) : null })}>
                <option value="">Ninguna</option>
                {(sources.data ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {SOURCE_KIND_LABELS[s.kind]}: {s.title}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Fuente en texto (opcional)" hint="p. ej. «podcast de historia», «mi profesora»">
            {(id, d) => <Input id={id} aria-describedby={d} value={value.sourceNote} onChange={(e) => set({ sourceNote: e.target.value })} />}
          </Field>
        </div>
      )}
    </div>
  );
}
