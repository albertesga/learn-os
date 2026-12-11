import { useQuery } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import {
  listSources,
  SOURCE_KIND_LABELS,
  sourceKindSchema,
  type Citation,
  type CitationInput,
  type ItemInput,
  type SourceInput,
} from '@/lib/ipc/knowledge';
import type { LearningDomain } from '@/lib/ipc/profile';
import { getLearningSource } from '@/lib/ipc/sources';
import { formatTimestamp, parseTimestamp } from './format';
import { flattenTree } from './tree';
import { useCollections, useTopics } from './useOrganization';
import { TypeFieldInput } from './TypeFieldInput';
import { useCardTypes } from './useKnowledge';
import { useDebounced } from './useDebounced';
import { useDuplicates } from './useImport';

interface Props {
  initial: ItemInput;
  domains: LearningDomain[];
  /** Full citations of the card being edited, to show source details. */
  citations?: Citation[];
  errors: Record<string, string>;
  submitting: boolean;
  submitLabel: string;
  onSubmit: (input: ItemInput) => void;
  onCancel: () => void;
  /** Card being edited (excluded from the duplicate warning). */
  itemId?: number;
  /** Opens an existing card from the duplicate warning. */
  onOpenItem?: (id: number) => void;
}

const EXAMPLE_KIND_LABELS = { example: 'Ejemplo', counterexample: 'Contraejemplo', sentence: 'Frase de ejemplo', own: 'Ejemplo propio' } as const;
const QUESTION_KIND_LABELS = { question: 'Pregunta', practice_task: 'Tarea de práctica' } as const;

/** Removes empty list entries before saving; the backend validates the rest. */
export function cleanInput(input: ItemInput): ItemInput {
  const typeFields = Object.fromEntries(
    Object.entries(input.typeFields)
      .map(([k, v]) => [k, Array.isArray(v) ? v.map((s) => String(s).trim()).filter(Boolean) : v] as const)
      .filter(([, v]) => v !== '' && v !== null && v !== undefined && !(Array.isArray(v) && v.length === 0)),
  );
  return {
    ...input,
    title: input.title.trim(),
    tags: input.tags.map((t) => t.trim()).filter(Boolean),
    relatedConcepts: input.relatedConcepts.map((s) => s.trim()).filter(Boolean),
    relatedSkills: input.relatedSkills.map((s) => s.trim()).filter(Boolean),
    typeFields,
  };
}

/** Warns about cards with the same title; never blocks saving. */
function DuplicateWarning({
  title,
  domainId,
  cardTypeId,
  itemId,
  onOpenItem,
}: {
  title: string;
  domainId: string;
  cardTypeId: number;
  itemId?: number;
  onOpenItem?: (id: number) => void;
}) {
  const debounced = useDebounced(title, 300);
  const dups = useDuplicates(debounced, domainId, cardTypeId, itemId);
  const matches = dups.data ?? [];
  if (matches.length === 0) return null;
  const exact = matches.some((m) => m.exact);
  return (
    <div role="status" className="rounded-md border border-warning/50 bg-warning-soft px-3 py-2 text-sm text-warning-foreground">
      <p>{exact ? 'Ya existe una tarjeta con este título en el mismo dominio y tipo.' : 'Hay tarjetas con este título en otro dominio o tipo.'} Puedes guardar igualmente.</p>
      <ul className="mt-1">
        {matches.map((m) => (
          <li key={m.itemId}>
            {onOpenItem ? (
              <button type="button" className="underline" onClick={() => onOpenItem(m.itemId)}>
                {m.title}
              </button>
            ) : (
              m.title
            )}{' '}
            <span className="text-muted-foreground">· {m.cardTypeLabel}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details open className="rounded-lg border bg-card p-4">
      <summary className="cursor-pointer font-semibold">{title}</summary>
      <div className="mt-4 space-y-4">{children}</div>
    </details>
  );
}

export function CardEditor({ initial, domains, citations = [], errors, submitting, submitLabel, onSubmit, onCancel, itemId, onOpenItem }: Props) {
  const [draft, setDraft] = useState<ItemInput>(initial);
  const [tagsText, setTagsText] = useState(initial.tags.join(', '));
  const types = useCardTypes(draft.domainId);
  const topics = useTopics();
  const collections = useCollections();
  const set = (patch: Partial<ItemInput>) => setDraft((d) => ({ ...d, ...patch }));
  const domain = domains.find((d) => d.id === draft.domainId);
  const cardType = types.data?.find((t) => t.id === draft.cardTypeId);
  const err = (path: string) => errors[path];

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(cleanInput({ ...draft, tags: tagsText.split(',') }));
  };

  const textField = (key: keyof ItemInput, label: string, long = false) => (
    <Field label={label} error={err(key)}>
      {(id, d) =>
        long ? (
          <Textarea id={id} aria-describedby={d} value={String(draft[key] ?? '')} onChange={(e) => set({ [key]: e.target.value })} />
        ) : (
          <Input id={id} aria-describedby={d} value={String(draft[key] ?? '')} onChange={(e) => set({ [key]: e.target.value })} />
        )
      }
    </Field>
  );

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Section title="Identidad">
        {textField('title', 'Título')}
        <DuplicateWarning title={draft.title} domainId={draft.domainId} cardTypeId={draft.cardTypeId} itemId={itemId} onOpenItem={onOpenItem} />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Dominio" error={err('domainId')}>
            {(id, d) => (
              <Select
                id={id}
                aria-describedby={d}
                value={draft.domainId}
                onChange={(e) => set({ domainId: e.target.value, cardTypeId: 0, subcategoryOptionId: null, typeFields: {} })}
              >
                {domains.map((dm) => (
                  <option key={dm.id} value={dm.id}>
                    {dm.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Tipo de tarjeta" error={err('cardTypeId')}>
            {(id, d) => (
              <Select
                id={id}
                aria-describedby={d}
                value={draft.cardTypeId || ''}
                onChange={(e) => set({ cardTypeId: Number(e.target.value) })}
              >
                <option value="">Elige un tipo…</option>
                {(types.data ?? []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                    {t.domainId === null ? ' (genérico)' : ''}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Subcategoría" error={err('subcategoryOptionId')}>
            {(id, d) => (
              <Select
                id={id}
                aria-describedby={d}
                value={draft.subcategoryOptionId ?? ''}
                onChange={(e) => set({ subcategoryOptionId: e.target.value ? Number(e.target.value) : null })}
              >
                <option value="">—</option>
                {(domain?.options ?? []).map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        <Field label="Etiquetas" hint="Separadas por comas" error={err('tags')}>
          {(id, d) => <Input id={id} aria-describedby={d} value={tagsText} onChange={(e) => setTagsText(e.target.value)} />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <MultiPick
            legend="Temas"
            empty="Crea temas desde «Organizar»."
            nodes={flattenTree(topics.data ?? []).filter((t) => !t.domainId || t.domainId === draft.domainId)}
            value={draft.topicIds}
            onChange={(topicIds) => set({ topicIds })}
          />
          <MultiPick
            legend="Colecciones"
            empty="Crea colecciones desde «Organizar»."
            nodes={flattenTree(collections.data ?? [])}
            value={draft.collectionIds}
            onChange={(collectionIds) => set({ collectionIds })}
          />
        </div>
      </Section>

      {cardType && cardType.fields.length > 0 && (
        <Section title={`Campos de ${cardType.label}`}>
          {cardType.fields.map((f) =>
            f.archived ? (
              draft.typeFields[f.key] !== undefined && (
                <p key={f.key} className="text-sm text-muted-foreground">
                  <span className="font-medium">{f.label} (campo retirado):</span> {JSON.stringify(draft.typeFields[f.key])}
                </p>
              )
            ) : (
              <TypeFieldInput
                key={f.key}
                def={f}
                value={draft.typeFields[f.key]}
                error={err(`typeFields.${f.key}`)}
                onChange={(v) => set({ typeFields: { ...draft.typeFields, [f.key]: v } })}
              />
            ),
          )}
        </Section>
      )}

      <Section title="Contenido">
        {textField('shortDefinition', 'Definición breve')}
        {textField('explanation', 'Explicación detallada', true)}
        {textField('ownExplanation', 'Explicación con mis palabras', true)}
        {textField('context', 'Contexto', true)}
        {textField('notes', 'Notas', true)}
        <Field label="Conceptos relacionados" hint="Uno por línea" error={err('relatedConcepts')}>
          {(id, d) => (
            <Textarea
              id={id}
              aria-describedby={d}
              value={draft.relatedConcepts.join('\n')}
              onChange={(e) => set({ relatedConcepts: e.target.value.split('\n') })}
            />
          )}
        </Field>
      </Section>

      <Section title="Ejemplos y preguntas">
        {draft.examples.map((ex, i) => (
          <div key={ex.id ?? `new-${i}`} className="grid gap-2 rounded-md border p-3 sm:grid-cols-[10rem_1fr_auto]">
            <Select
              aria-label={`Tipo del ejemplo ${i + 1}`}
              value={ex.kind}
              onChange={(e) => set({ examples: draft.examples.map((x, j) => (j === i ? { ...x, kind: e.target.value as typeof x.kind } : x)) })}
            >
              {Object.entries(EXAMPLE_KIND_LABELS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
            <div className="space-y-2">
              <Textarea
                aria-label={`Ejemplo ${i + 1}`}
                value={ex.text}
                onChange={(e) => set({ examples: draft.examples.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })}
              />
              <Input
                aria-label={`Traducción del ejemplo ${i + 1}`}
                placeholder="Traducción (opcional)"
                value={ex.translation}
                onChange={(e) => set({ examples: draft.examples.map((x, j) => (j === i ? { ...x, translation: e.target.value } : x)) })}
              />
              {err(`examples.${i}.text`) && <p role="alert" className="text-xs text-destructive">{err(`examples.${i}.text`)}</p>}
            </div>
            <Button variant="ghost" size="icon" aria-label={`Quitar ejemplo ${i + 1}`} onClick={() => set({ examples: draft.examples.filter((_, j) => j !== i) })}>
              <Trash2 />
            </Button>
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={() => set({ examples: [...draft.examples, { id: null, kind: 'example', text: '', translation: '' }] })}>
          <Plus /> Añadir ejemplo
        </Button>

        {draft.questions.map((q, i) => (
          <div key={q.id ?? `new-${i}`} className="grid gap-2 rounded-md border p-3 sm:grid-cols-[10rem_1fr_auto]">
            <Select
              aria-label={`Tipo de la pregunta ${i + 1}`}
              value={q.kind}
              onChange={(e) => set({ questions: draft.questions.map((x, j) => (j === i ? { ...x, kind: e.target.value as typeof x.kind } : x)) })}
            >
              {Object.entries(QUESTION_KIND_LABELS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
            <div className="space-y-2">
              <Input
                aria-label={`Pregunta ${i + 1}`}
                value={q.prompt}
                onChange={(e) => set({ questions: draft.questions.map((x, j) => (j === i ? { ...x, prompt: e.target.value } : x)) })}
              />
              <Textarea
                aria-label={`Respuesta ${i + 1}`}
                placeholder="Respuesta (opcional)"
                value={q.answer}
                onChange={(e) => set({ questions: draft.questions.map((x, j) => (j === i ? { ...x, answer: e.target.value } : x)) })}
              />
            </div>
            <Button variant="ghost" size="icon" aria-label={`Quitar pregunta ${i + 1}`} onClick={() => set({ questions: draft.questions.filter((_, j) => j !== i) })}>
              <Trash2 />
            </Button>
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={() => set({ questions: [...draft.questions, { id: null, kind: 'question', prompt: '', answer: '' }] })}>
          <Plus /> Añadir pregunta o tarea
        </Button>
      </Section>

      <Section title="Procedencia">
        <CitationsEditor
          value={draft.citations}
          known={citations}
          errors={errors}
          onChange={(c) => set({ citations: c })}
        />
      </Section>

      <Section title="Aprendizaje">
        <div className="grid gap-4 sm:grid-cols-3">
          {(['difficulty', 'confidence'] as const).map((k) => (
            <Field key={k} label={k === 'difficulty' ? 'Dificultad (1–5)' : 'Confianza (1–5)'} error={err(k)}>
              {(id, d) => (
                <Select id={id} aria-describedby={d} value={draft[k] ?? ''} onChange={(e) => set({ [k]: e.target.value ? Number(e.target.value) : null })}>
                  <option value="">—</option>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          ))}
          <Field label="Próximo repaso" hint="Se fija a mano hasta que exista el programador de repasos" error={err('nextReviewAt')}>
            {(id, d) => (
              <Input
                id={id}
                aria-describedby={d}
                type="date"
                value={draft.nextReviewAt?.slice(0, 10) ?? ''}
                onChange={(e) => set({ nextReviewAt: e.target.value || null })}
              />
            )}
          </Field>
        </div>
      </Section>

      <Section title="Aplicación">
        {textField('personalExample', 'Ejemplo personal', true)}
        {textField('realWorldApplication', 'Aplicación en el mundo real', true)}
        {textField('writingApplication', 'Aplicación en escritura', true)}
        {textField('speakingApplication', 'Aplicación en conversación', true)}
        <Field label="Habilidades relacionadas" hint="Una por línea" error={err('relatedSkills')}>
          {(id, d) => (
            <Textarea
              id={id}
              aria-describedby={d}
              value={draft.relatedSkills.join('\n')}
              onChange={(e) => set({ relatedSkills: e.target.value.split('\n') })}
            />
          )}
        </Field>
      </Section>

      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

function MultiPick({
  legend,
  empty,
  nodes,
  value,
  onChange,
}: {
  legend: string;
  empty: string;
  nodes: { id: number; path: string; depth: number }[];
  value: number[];
  onChange: (ids: number[]) => void;
}) {
  return (
    <fieldset className="space-y-1 rounded-md border p-3">
      <legend className="px-1 text-sm font-medium">{legend}</legend>
      {nodes.length === 0 && <p className="text-xs text-muted-foreground">{empty}</p>}
      {nodes.map((n) => (
        <label key={n.id} className="flex items-center gap-2 text-sm" style={{ paddingLeft: `${n.depth}rem` }}>
          <input
            type="checkbox"
            checked={value.includes(n.id)}
            onChange={(e) => onChange(e.target.checked ? [...value, n.id] : value.filter((v) => v !== n.id))}
          />
          {n.path}
        </label>
      ))}
    </fieldset>
  );
}

const emptySource = (): SourceInput => ({
  kind: 'book',
  title: '',
  author: '',
  url: '',
  publisher: '',
  publishedOn: '',
  reliabilityNotes: '',
});

function CitationsEditor({
  value,
  known,
  errors,
  onChange,
}: {
  value: CitationInput[];
  known: Citation[];
  errors: Record<string, string>;
  onChange: (c: CitationInput[]) => void;
}) {
  const sources = useQuery({ queryKey: ['knowledge', 'sources'], queryFn: () => listSources(undefined, 50) });
  const [existingId, setExistingId] = useState<string>('');
  const [source, setSource] = useState<SourceInput>(emptySource);
  const [page, setPage] = useState('');
  const [timestamp, setTimestamp] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [notes, setNotes] = useState('');
  const [localError, setLocalError] = useState('');
  const [partId, setPartId] = useState('');
  const sourceDetail = useQuery({
    queryKey: ['sources', 'detail', Number(existingId)],
    queryFn: () => getLearningSource(Number(existingId)),
    enabled: !!existingId,
  });
  const parts = sourceDetail.data && String(sourceDetail.data.source.id) === existingId ? sourceDetail.data : null;
  const knownById = useMemo(() => new Map(known.map((c) => [c.id, c])), [known]);
  const sourceById = useMemo(() => new Map((sources.data ?? []).map((s) => [s.id, s])), [sources.data]);

  const describe = (c: CitationInput) => {
    const k = c.id ? knownById.get(c.id) : undefined;
    const s = k?.source ?? (c.sourceId ? sourceById.get(c.sourceId) : undefined) ?? c.newSource;
    const parts = [s ? `${SOURCE_KIND_LABELS[s.kind]}: ${s.title}` : 'Fuente', s?.author];
    if (c.page) parts.push(`p. ${c.page}`);
    if (c.timestampSeconds != null) parts.push(formatTimestamp(c.timestampSeconds));
    return parts.filter(Boolean).join(' · ');
  };

  const add = () => {
    const ts = parseTimestamp(timestamp);
    if (timestamp.trim() && ts === null) {
      setLocalError('Marca de tiempo no válida (usa mm:ss o h:mm:ss)');
      return;
    }
    if (!existingId && !source.title.trim()) {
      setLocalError('Elige una fuente existente o escribe el título de una nueva');
      return;
    }
    setLocalError('');
    // A chosen excerpt or timestamp of the source is linked and its data copied into the reference.
    const [partKind, partRaw] = partId.split(':');
    const ex = partKind === 'e' ? parts?.excerpts.find((x) => x.id === Number(partRaw)) : undefined;
    const tm = partKind === 't' ? parts?.timestamps.find((x) => x.id === Number(partRaw)) : undefined;
    onChange([
      ...value,
      {
        id: null,
        sourceId: existingId ? Number(existingId) : null,
        newSource: existingId ? null : source,
        page: page || ex?.page || '',
        timestampSeconds: tm ? tm.seconds : ts,
        excerpt: ex ? ex.text : excerpt,
        capturedAt: new Date().toISOString().slice(0, 10),
        notes,
        excerptId: ex?.id ?? null,
        timestampId: tm?.id ?? null,
      },
    ]);
    setPartId('');
    setExistingId('');
    setSource(emptySource());
    setPage('');
    setTimestamp('');
    setExcerpt('');
    setNotes('');
  };

  return (
    <div className="space-y-4">
      {value.length > 0 && (
        <ul className="space-y-2">
          {value.map((c, i) => (
            <li key={c.id ?? `new-${i}`} className="flex items-start justify-between gap-2 rounded-md border p-2 text-sm">
              <div>
                <p className="font-medium">{describe(c)}</p>
                {c.excerpt && <p className="text-muted-foreground">«{c.excerpt}»</p>}
                {errors[`citations.${i}.newSource.url`] && (
                  <p role="alert" className="text-xs text-destructive">{errors[`citations.${i}.newSource.url`]}</p>
                )}
              </div>
              <Button variant="ghost" size="icon" aria-label={`Quitar referencia ${i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))}>
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <fieldset className="space-y-3 rounded-md border p-3">
        <legend className="px-1 text-sm font-medium">Añadir referencia</legend>
        <Field label="Fuente existente">
          {(id) => (
            <Select id={id} value={existingId} onChange={(e) => { setExistingId(e.target.value); setPartId(''); }}>
              <option value="">Nueva fuente…</option>
              {(sources.data ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {SOURCE_KIND_LABELS[s.kind]}: {s.title}
                  {s.author ? ` (${s.author})` : ''}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {parts && (parts.excerpts.some((x) => !x.archivedAt) || parts.timestamps.some((x) => !x.archivedAt)) && (
          <Field label="Cita o marca de la fuente" hint="Opcional: enlaza la referencia a una cita o un minuto guardados en la fuente">
            {(id, d) => (
              <Select id={id} aria-describedby={d} value={partId} onChange={(e) => setPartId(e.target.value)}>
                <option value="">Ninguna</option>
                {parts.excerpts
                  .filter((x) => !x.archivedAt)
                  .map((x) => (
                    <option key={`e${x.id}`} value={`e:${x.id}`}>
                      Cita: «{x.text.slice(0, 60)}»{x.page ? ` (p. ${x.page})` : ''}
                    </option>
                  ))}
                {parts.timestamps
                  .filter((x) => !x.archivedAt)
                  .map((x) => (
                    <option key={`t${x.id}`} value={`t:${x.id}`}>
                      Marca {x.display} {x.label}
                    </option>
                  ))}
              </Select>
            )}
          </Field>
        )}
        {!existingId && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Tipo de fuente">
              {(id) => (
                <Select id={id} value={source.kind} onChange={(e) => setSource({ ...source, kind: sourceKindSchema.parse(e.target.value) })}>
                  {Object.entries(SOURCE_KIND_LABELS).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Título de la fuente">
              {(id) => <Input id={id} value={source.title} onChange={(e) => setSource({ ...source, title: e.target.value })} />}
            </Field>
            <Field label="Autor">
              {(id) => <Input id={id} value={source.author} onChange={(e) => setSource({ ...source, author: e.target.value })} />}
            </Field>
            <Field label="URL" hint="Se guarda como texto; la app no la descarga">
              {(id, d) => <Input id={id} aria-describedby={d} type="url" value={source.url} onChange={(e) => setSource({ ...source, url: e.target.value })} />}
            </Field>
            <Field label="Editorial o canal">
              {(id) => <Input id={id} value={source.publisher} onChange={(e) => setSource({ ...source, publisher: e.target.value })} />}
            </Field>
            <Field label="Notas de fiabilidad">
              {(id) => (
                <Input id={id} value={source.reliabilityNotes} onChange={(e) => setSource({ ...source, reliabilityNotes: e.target.value })} />
              )}
            </Field>
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Página">{(id) => <Input id={id} value={page} onChange={(e) => setPage(e.target.value)} />}</Field>
          <Field label="Minuto del vídeo" hint="mm:ss o h:mm:ss">
            {(id, d) => <Input id={id} aria-describedby={d} value={timestamp} onChange={(e) => setTimestamp(e.target.value)} />}
          </Field>
        </div>
        <Field label="Fragmento o transcripción" hint="Solo lo que aportes tú">
          {(id, d) => <Textarea id={id} aria-describedby={d} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} />}
        </Field>
        <Field label="Notas de la referencia">{(id) => <Input id={id} value={notes} onChange={(e) => setNotes(e.target.value)} />}</Field>
        {localError && (
          <p role="alert" className="text-xs text-destructive">
            {localError}
          </p>
        )}
        <Button variant="outline" size="sm" onClick={add}>
          <Plus /> Añadir referencia
        </Button>
      </fieldset>
    </div>
  );
}
