import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { SOURCE_KIND_LABELS, sourceKindSchema } from '@/lib/ipc/knowledge';
import { MEDIA_KIND_LABELS, mediaKindSchema, type LearningSourceInput } from '@/lib/ipc/sources';
import { linesToList } from '@/features/knowledge/format';

interface Props {
  initial: LearningSourceInput;
  errors: Record<string, string>;
  submitting: boolean;
  submitLabel: string;
  onSubmit: (input: LearningSourceInput) => void;
  onCancel: () => void;
}

/** Book, article or video source. Only metadata and the user's own text are stored. */
export function SourceForm({ initial, errors, submitting, submitLabel, onSubmit, onCancel }: Props) {
  const [draft, setDraft] = useState(initial);
  const [concepts, setConcepts] = useState(initial.mainConcepts.join('\n'));
  const set = (p: Partial<LearningSourceInput>) => setDraft((d) => ({ ...d, ...p }));
  const isVideo = draft.kind === 'video';

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...draft,
      title: draft.title.trim(),
      mediaKind: isVideo ? draft.mediaKind : '',
      mainConcepts: linesToList(concepts),
    });
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Tipo de fuente">
          {(id) => (
            <Select id={id} value={draft.kind} onChange={(e) => set({ kind: sourceKindSchema.parse(e.target.value) })}>
              {Object.entries(SOURCE_KIND_LABELS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {isVideo && (
          <Field label="Tipo de vídeo" error={errors.mediaKind}>
            {(id) => (
              <Select id={id} value={draft.mediaKind} onChange={(e) => set({ mediaKind: mediaKindSchema.parse(e.target.value) })}>
                {Object.entries(MEDIA_KIND_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )}
        <Field label="Título" error={errors.title}>
          {(id) => <Input id={id} value={draft.title} onChange={(e) => set({ title: e.target.value })} />}
        </Field>
        <Field label="Autor">{(id) => <Input id={id} value={draft.author} onChange={(e) => set({ author: e.target.value })} />}</Field>
        <Field label="URL" hint="Se guarda como texto; la app no descarga el contenido" error={errors.url}>
          {(id, d) => <Input id={id} aria-describedby={d} type="url" value={draft.url} onChange={(e) => set({ url: e.target.value })} />}
        </Field>
        <Field label={isVideo ? 'Canal o plataforma' : 'Editorial o medio'}>
          {(id) => <Input id={id} value={draft.publisher} onChange={(e) => set({ publisher: e.target.value })} />}
        </Field>
        <Field label="Fecha de publicación">
          {(id) => <Input id={id} value={draft.publishedOn} onChange={(e) => set({ publishedOn: e.target.value })} />}
        </Field>
        <Field label="Notas de fiabilidad">
          {(id) => <Input id={id} value={draft.reliabilityNotes} onChange={(e) => set({ reliabilityNotes: e.target.value })} />}
        </Field>
      </div>
      <Field label="Resumen con tus palabras" error={errors.summary}>
        {(id) => <Textarea id={id} value={draft.summary} onChange={(e) => set({ summary: e.target.value })} />}
      </Field>
      <Field label="Conceptos principales" hint="Uno por línea" error={Object.entries(errors).find(([k]) => k.startsWith('mainConcepts'))?.[1]}>
        {(id, d) => <Textarea id={id} aria-describedby={d} value={concepts} onChange={(e) => setConcepts(e.target.value)} />}
      </Field>
      <Field label="Notas personales">
        {(id) => <Textarea id={id} value={draft.personalNotes} onChange={(e) => set({ personalNotes: e.target.value })} />}
      </Field>
      <div className="flex gap-2">
        <Button type="submit" disabled={submitting}>
          {submitLabel}
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
