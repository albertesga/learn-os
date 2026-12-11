import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { IpcError } from '@/lib/ipc/core';
import {
  defaultScheduler,
  KNOWLEDGE_STATES,
  KNOWLEDGE_STATE_LABELS,
  QUESTION_TYPES,
  QUESTION_TYPE_LABELS,
  SCHEDULER_LABELS,
  schedulerAllowed,
  type KnowledgeState,
  type PromptInput,
  type QuestionType,
  type RetrievalPrompt,
  type Scheduler,
} from '@/lib/ipc/retrieval';
import { cn } from '@/lib/utils';
import { useArchivePrompt, useCreatePrompt, useRegeneratePrompts, useRetrievalPrompts, useUpdatePrompt } from './usePrompts';

const SCHEDULERS: Scheduler[] = ['fsrs', 'skill', 'none'];

const errorText = (e: unknown) =>
  e instanceof IpcError && e.issues.length > 0 ? e.issues.map((i) => i.message).join(' ') : e instanceof Error ? e.message : 'Error';

interface Draft {
  knowledgeState: KnowledgeState;
  questionType: QuestionType;
  prompt: string;
  answer: string;
  options: string;
  scheduler: Scheduler;
}

const emptyDraft = (): Draft => ({
  knowledgeState: 'contextual_use',
  questionType: 'short_answer',
  prompt: '',
  answer: '',
  options: '',
  scheduler: 'fsrs',
});

const draftOf = (p: RetrievalPrompt): Draft => ({
  knowledgeState: p.knowledgeState,
  questionType: p.questionType,
  prompt: p.prompt,
  answer: p.answer,
  options: p.options.join('\n'),
  scheduler: p.scheduler,
});

const toInput = (d: Draft): PromptInput => ({
  knowledgeState: d.knowledgeState,
  questionType: d.questionType,
  prompt: d.prompt,
  answer: d.answer,
  options: d.questionType === 'multiple_choice' ? d.options.split('\n').map((o) => o.trim()).filter(Boolean) : [],
  scheduler: d.scheduler,
});

function PromptForm({
  initial,
  submitLabel,
  pending,
  error,
  onSubmit,
  onCancel,
}: {
  initial: Draft;
  submitLabel: string;
  pending: boolean;
  error: string | null;
  onSubmit: (input: PromptInput) => void;
  onCancel?: () => void;
}) {
  const [d, setD] = useState(initial);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const changeState = (s: KnowledgeState) =>
    setD((x) => ({ ...x, knowledgeState: s, scheduler: schedulerAllowed(s, x.scheduler) ? x.scheduler : defaultScheduler(s) }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(toInput(d));
  };
  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border bg-card p-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Estado de conocimiento">
          {(id) => (
            <Select id={id} value={d.knowledgeState} onChange={(e) => changeState(e.target.value as KnowledgeState)}>
              {KNOWLEDGE_STATES.map((s) => (
                <option key={s} value={s}>
                  {KNOWLEDGE_STATE_LABELS[s]}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Tipo de pregunta">
          {(id) => (
            <Select id={id} value={d.questionType} onChange={(e) => set('questionType', e.target.value as QuestionType)}>
              {QUESTION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {QUESTION_TYPE_LABELS[t]}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Programación" hint={!schedulerAllowed(d.knowledgeState, 'fsrs') ? 'FSRS solo se usa con conocimiento declarativo.' : undefined}>
          {(id) => (
            <Select id={id} value={d.scheduler} onChange={(e) => set('scheduler', e.target.value as Scheduler)}>
              {SCHEDULERS.filter((s) => schedulerAllowed(d.knowledgeState, s)).map((s) => (
                <option key={s} value={s}>
                  {SCHEDULER_LABELS[s]}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <Field label="Enunciado">{(id) => <Input id={id} value={d.prompt} onChange={(e) => set('prompt', e.target.value)} required />}</Field>
      {d.questionType === 'multiple_choice' && (
        <Field label="Opciones" hint="Una por línea; la respuesta debe ser una de ellas.">
          {(id) => <Textarea id={id} rows={4} value={d.options} onChange={(e) => set('options', e.target.value)} />}
        </Field>
      )}
      <Field label="Respuesta esperada (opcional)">
        {(id) => <Textarea id={id} rows={2} value={d.answer} onChange={(e) => set('answer', e.target.value)} />}
      </Field>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
}

const ORIGIN_LABELS: Record<RetrievalPrompt['origin'], string> = {
  template: 'Generada',
  question: 'Pregunta de la tarjeta',
  user: 'Tuya',
};

function PromptRow({ p, itemId }: { p: RetrievalPrompt; itemId: number }) {
  const [editing, setEditing] = useState(false);
  const update = useUpdatePrompt(itemId);
  const archive = useArchivePrompt(itemId);
  if (editing) {
    return (
      <li>
        <PromptForm
          initial={draftOf(p)}
          submitLabel="Guardar"
          pending={update.isPending}
          error={update.isError ? errorText(update.error) : null}
          onSubmit={(input) => update.mutate({ id: p.id, input }, { onSuccess: () => setEditing(false) })}
          onCancel={() => setEditing(false)}
        />
      </li>
    );
  }
  return (
    <li className={cn('rounded-lg border bg-card p-3', p.needsReview && 'border-warning')}>
      <p className="font-medium">{p.prompt}</p>
      {p.answer && p.questionType !== 'multiple_choice' && <p className="text-sm text-muted-foreground">Respuesta: {p.answer}</p>}
      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span>{QUESTION_TYPE_LABELS[p.questionType]}</span>
        <span>{SCHEDULER_LABELS[p.scheduler]}</span>
        <span>{ORIGIN_LABELS[p.origin]}</span>
        {p.needsReview && <span className="text-warning-foreground">Requiere revisión: la tarjeta ya no tiene los datos de la plantilla</span>}
      </p>
      <div className="mt-2 flex gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => setEditing(true)}>
          Editar
        </Button>
        {p.origin !== 'question' && (
          <Button type="button" variant="outline" size="sm" disabled={archive.isPending} onClick={() => archive.mutate(p.id)}>
            Archivar
          </Button>
        )}
      </div>
      {p.origin === 'question' && <p className="mt-1 text-xs text-muted-foreground">Para quitarla, edítala en el editor de la tarjeta.</p>}
      {archive.isError && (
        <p role="alert" className="text-sm text-destructive">
          {errorText(archive.error)}
        </p>
      )}
    </li>
  );
}

/** Questions of a card, grouped by knowledge state: each one has its own progress and scheduler. */
export function PromptsPanel({ itemId }: { itemId: number }) {
  const prompts = useRetrievalPrompts(itemId);
  const create = useCreatePrompt(itemId);
  const regenerate = useRegeneratePrompts(itemId);
  const [adding, setAdding] = useState(false);

  if (prompts.isPending) return <p className="text-sm text-muted-foreground">Cargando preguntas…</p>;
  if (prompts.isError) return <p role="alert" className="text-sm text-destructive">No se pudieron cargar las preguntas.</p>;
  const list = prompts.data;

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Cada pregunta tiene su propio estado de conocimiento: reconocer una expresión no significa saber producirla.
        Las preguntas generadas se actualizan con la tarjeta, salvo las que edites tú.
      </p>
      {list.length === 0 && <p className="text-sm text-muted-foreground">Esta tarjeta aún no tiene preguntas. Añade una o completa los datos de la tarjeta.</p>}
      {KNOWLEDGE_STATES.map((state) => {
        const group = list.filter((p) => p.knowledgeState === state);
        if (group.length === 0) return null;
        return (
          <section key={state} aria-label={KNOWLEDGE_STATE_LABELS[state]} className="space-y-2">
            <h3 className="text-sm font-semibold">{KNOWLEDGE_STATE_LABELS[state]}</h3>
            <ul className="space-y-2">
              {group.map((p) => (
                <PromptRow key={p.id} p={p} itemId={itemId} />
              ))}
            </ul>
          </section>
        );
      })}
      {adding ? (
        <PromptForm
          initial={emptyDraft()}
          submitLabel="Añadir pregunta"
          pending={create.isPending}
          error={create.isError ? errorText(create.error) : null}
          onSubmit={(input) => create.mutate(input, { onSuccess: () => setAdding(false) })}
          onCancel={() => setAdding(false)}
        />
      ) : (
        <div className="flex gap-2">
          <Button type="button" onClick={() => setAdding(true)}>
            Añadir pregunta
          </Button>
          <Button type="button" variant="outline" disabled={regenerate.isPending} onClick={() => regenerate.mutate(undefined)}>
            Generar las que falten
          </Button>
        </div>
      )}
    </div>
  );
}
