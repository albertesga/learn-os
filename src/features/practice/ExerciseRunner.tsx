import { ArrowDown, ArrowUp, Pause, Play, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Field, Input, Textarea } from '@/components/ui/field';
import { IpcError } from '@/lib/ipc/core';
import type { Assessment, PracticeMethod } from '@/lib/ipc/methodology';
import {
  emptyAnswer,
  OUTCOME_LABELS,
  type AttemptAnswer,
  type AttemptResult,
  type Exercise,
  type ExerciseItem,
  type Feedback,
  type Outcome,
} from '@/lib/ipc/practice';
import { EvidenceBadge } from '@/features/methods/EvidenceBadge';
import { localDateTime, mmss, move } from './format';
import { useAttempts, useExercise, useReveal, useSubmitAttempt } from './usePractice';

/** Runs the exercise inside a Focus session: scoped cards and attempts linked to the stage. */
export interface FocusContext {
  sessionId: number;
  stagePosition: number;
  onSaved?: () => void;
}

/** Hooks for callers that schedule practice (skill plans): the saved attempt and a fixed repetition. */
export interface SkillContext {
  /** The attempt this one repeats (repeated narratives). */
  repeatOf?: number | null;
  onAttempt?: (r: AttemptResult) => void;
}

interface Props {
  domainId: string;
  method: PracticeMethod;
  assessment: Assessment;
  onBack?: () => void;
  focus?: FocusContext;
  skill?: SkillContext;
}

const DATE_FLAG: Record<NonNullable<ExerciseItem['dateFlag']>, string> = {
  approximate: 'Fecha aproximada',
  uncertain: 'Fecha incierta',
  disputed: 'Fecha disputada',
};

/** Runs one exercise of any method. Rendering depends on the interaction kind only. */
export function ExerciseRunner({ domainId, method, assessment, onBack, focus, skill }: Props) {
  const [nonce, setNonce] = useState(0);
  const generated = useExercise({ domainId, methodKey: method.key, focusSessionId: focus?.sessionId }, nonce);
  const Heading = focus ? 'h2' : 'h1';
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          {onBack && (
            <Button variant="ghost" size="sm" onClick={onBack}>
              ← Métodos
            </Button>
          )}
          <Heading className={focus ? 'text-lg font-semibold' : 'text-2xl font-semibold tracking-tight'}>{method.label}</Heading>
          <p className="text-sm text-muted-foreground">{method.instructions}</p>
        </div>
        <EvidenceBadge strength={method.evidenceStrength} />
      </div>
      {generated.isPending && <p className="text-muted-foreground">Preparando ejercicio…</p>}
      {generated.isError && <p role="alert" className="text-destructive">{generated.error.message}</p>}
      {generated.data?.status === 'insufficient' && (
        <Card role="status">
          <CardTitle>Faltan datos para este ejercicio</CardTitle>
          <CardDescription>{generated.data.reason}</CardDescription>
        </Card>
      )}
      {generated.data?.status === 'ready' && (
        <Attempt
          key={`${generated.data.seed}-${nonce}`}
          domainId={domainId}
          method={method}
          assessment={assessment}
          exercise={generated.data}
          focus={focus}
          skill={skill}
          onNext={() => setNonce((n) => n + 1)}
        />
      )}
    </div>
  );
}

type Phase = 'answer' | 'assess' | 'done';

function needsReveal(a: Assessment) {
  return a.kind === 'self_rating' || a.kind === 'rubric' || a.kind === 'reference_scales';
}

function Attempt({
  domainId,
  method,
  assessment,
  exercise,
  focus,
  skill,
  onNext,
}: {
  domainId: string;
  method: PracticeMethod;
  assessment: Assessment;
  exercise: Exercise;
  focus?: FocusContext;
  skill?: SkillContext;
  onNext: () => void;
}) {
  const [answer, setAnswer] = useState<AttemptAnswer>(() => ({
    ...emptyAnswer(),
    order: exercise.items.map((i) => i.id),
    responses: Array.from({ length: exercise.minResponses ?? 0 }, () => ''),
  }));
  const [phase, setPhase] = useState<Phase>('answer');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [repeatOf, setRepeatOf] = useState<number | null>(skill?.repeatOf ?? null);
  const [started] = useState(() => Date.now());
  const reveal = useReveal();
  const submit = useSubmitAttempt();
  const error = (reveal.error ?? submit.error) as IpcError | null;
  const ref = { domainId, methodKey: method.key, itemIds: exercise.itemIds, seed: exercise.seed };

  const save = (final: AttemptAnswer) =>
    submit.mutate(
      {
        ...ref,
        answer: final,
        durationSeconds: Math.round((Date.now() - started) / 1000),
        repeatsAttemptId: repeatOf,
        ...(focus ? { focusSessionId: focus.sessionId, stagePosition: focus.stagePosition } : {}),
      },
      {
        onSuccess: (r) => {
          focus?.onSaved?.();
          skill?.onAttempt?.(r);
          setResult(r);
          setFeedback(r.feedback);
          setPhase('done');
        },
      },
    );

  const check = () => {
    if (needsReveal(assessment)) {
      reveal.mutate(ref, {
        onSuccess: (fb) => {
          setFeedback(fb);
          setPhase('assess');
        },
      });
    } else {
      save(answer);
    }
  };

  const set = (patch: Partial<AttemptAnswer>) => setAnswer((a) => ({ ...a, ...patch }));
  const locked = phase !== 'answer';

  return (
    <div className="space-y-4">
      {exercise.repeatable && (
        <RepeatPicker domainId={domainId} methodKey={method.key} value={repeatOf} onChange={setRepeatOf} disabled={locked} days={exercise.repeatAfterDays} />
      )}

      <Card className="space-y-3">
        {exercise.prompt && exercise.interaction !== 'ordering' && (
          <p className="whitespace-pre-wrap text-lg font-medium" data-testid="prompt">
            {exercise.prompt}
          </p>
        )}
        {exercise.interaction !== 'ordering' && exercise.items.length > 0 && <ItemList items={exercise.items} />}

        {(exercise.interaction === 'recall' || exercise.interaction === 'cloze') && (
          <Field label="Tu respuesta" hint="Intenta recordarlo antes de comprobar.">
            {(id, d) => <Input id={id} aria-describedby={d} value={answer.text} disabled={locked} onChange={(e) => set({ text: e.target.value })} />}
          </Field>
        )}

        {exercise.interaction === 'choice' && (
          <fieldset className="space-y-2" disabled={locked}>
            <legend className="text-sm font-medium">Elige una opción</legend>
            {exercise.options.map((o) => (
              <label key={o} className="flex items-center gap-2 text-sm">
                <input type="radio" name="choice" checked={answer.choice === o} onChange={() => set({ choice: o })} />
                {o}
              </label>
            ))}
          </fieldset>
        )}

        {exercise.interaction === 'ordering' && (
          <OrderingList items={exercise.items} order={answer.order} disabled={locked} onChange={(order) => set({ order })} />
        )}

        {(exercise.interaction === 'structured' || exercise.interaction === 'log') && (
          <div className="space-y-3">
            {exercise.fields.map((f) => (
              <Field key={f.key} label={f.label} hint={f.kind === 'list' ? 'Una entrada por línea.' : undefined}>
                {(id, d) =>
                  f.kind === 'text' ? (
                    <Input id={id} aria-describedby={d} disabled={locked} value={String(answer.fields[f.key] ?? '')} onChange={(e) => set({ fields: { ...answer.fields, [f.key]: e.target.value } })} />
                  ) : (
                    <Textarea
                      id={id}
                      aria-describedby={d}
                      disabled={locked}
                      value={Array.isArray(answer.fields[f.key]) ? (answer.fields[f.key] as string[]).join('\n') : String(answer.fields[f.key] ?? '')}
                      onChange={(e) =>
                        set({
                          fields: {
                            ...answer.fields,
                            [f.key]: f.kind === 'list' ? e.target.value.split('\n') : e.target.value,
                          },
                        })
                      }
                    />
                  )
                }
              </Field>
            ))}
          </div>
        )}

        {exercise.interaction === 'multi_response' && (
          <div className="space-y-2">
            {answer.responses.map((r, i) => (
              <Field key={i} label={`${exercise.responseLabel ?? 'Respuesta'} ${i + 1}`}>
                {(id) => (
                  <Input
                    id={id}
                    disabled={locked}
                    value={r}
                    onChange={(e) => set({ responses: answer.responses.map((x, j) => (j === i ? e.target.value : x)) })}
                  />
                )}
              </Field>
            ))}
            {!locked && (
              <Button variant="outline" size="sm" onClick={() => set({ responses: [...answer.responses, ''] })}>
                <Plus /> Añadir otra
              </Button>
            )}
            <p className="text-xs text-muted-foreground">Mínimo sugerido: {exercise.minResponses}. Se registra el número de alternativas, no las risas.</p>
          </div>
        )}

        {exercise.interaction === 'oral' && (
          <div className="space-y-3">
            <Timer seconds={exercise.seconds ?? 60} />
            <p className="text-sm text-muted-foreground">Habla en voz alta. La app no graba audio. La duración es una convención configurable.</p>
            <Field label="Notas (qué dijiste, qué te costó)">
              {(id) => <Textarea id={id} disabled={locked} value={answer.notes} onChange={(e) => set({ notes: e.target.value })} />}
            </Field>
          </div>
        )}

        {phase === 'answer' && (
          <Button onClick={check} disabled={reveal.isPending || submit.isPending}>
            {needsReveal(assessment) ? 'Comprobar' : 'Corregir y guardar'}
          </Button>
        )}
      </Card>

      {feedback && <FeedbackView feedback={feedback} />}

      {phase === 'assess' && (
        <Card className="space-y-3">
          {assessment.kind === 'self_rating' ? (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">¿Cómo te ha ido?</legend>
              <div className="flex gap-2">
                {(['success', 'partial', 'fail'] as Outcome[]).map((o) => (
                  <Button key={o} variant={answer.selfOutcome === o ? 'default' : 'outline'} aria-pressed={answer.selfOutcome === o} onClick={() => set({ selfOutcome: o })}>
                    {OUTCOME_LABELS[o]}
                  </Button>
                ))}
              </div>
            </fieldset>
          ) : (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">{assessment.label}</legend>
              {assessment.description && <p className="text-xs text-muted-foreground">{assessment.description}</p>}
              {assessment.criteria.map((c) => (
                <label key={c.key} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={answer.rubric[c.key] ?? false} onChange={(e) => set({ rubric: { ...answer.rubric, [c.key]: e.target.checked } })} />
                  {c.label}
                </label>
              ))}
            </fieldset>
          )}
          <Button
            disabled={submit.isPending || (assessment.kind === 'self_rating' && !answer.selfOutcome)}
            onClick={() =>
              save({
                ...answer,
                rubric: Object.fromEntries(assessment.criteria.map((c) => [c.key, answer.rubric[c.key] ?? false])),
                responses: answer.responses.filter((r) => r.trim() !== ''),
              })
            }
          >
            Guardar intento
          </Button>
        </Card>
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error.message}
        </p>
      )}

      {result && (
        <Card className="space-y-2" role="status" aria-label="Resultado">
          <CardTitle>{result.attempt.outcome ? `Resultado: ${OUTCOME_LABELS[result.attempt.outcome]}` : 'Intento guardado'}</CardTitle>
          {result.attempt.isDelayed !== null && (
            <p className="text-sm text-muted-foreground">{result.attempt.isDelayed ? 'Recuerdo demorado' : 'Recuerdo inmediato (mismo día)'}</p>
          )}
          {result.createdItemId && <p className="text-sm">Se ha creado una tarjeta nueva en tu portafolio.</p>}
          {result.previous && (
            <div className="rounded-md border p-3 text-sm">
              <p className="font-medium">Intento anterior · {result.daysSincePrevious} días después</p>
              <p className="text-muted-foreground">{localDateTime(result.previous.occurredAt)}</p>
              {result.previous.answer.notes && <p className="whitespace-pre-wrap">{result.previous.answer.notes}</p>}
            </div>
          )}
          <Button onClick={onNext}>Otro ejercicio</Button>
        </Card>
      )}
    </div>
  );
}

function ItemList({ items }: { items: ExerciseItem[] }) {
  return (
    <ul className="space-y-2" aria-label="Tarjetas del ejercicio">
      {items.map((it) => (
        <li key={it.id} className="rounded-md border p-2 text-sm">
          {it.title && <span className="font-medium">{it.title}</span>} <span className="text-muted-foreground">· {it.typeLabel}</span>
          {it.isInterpretation && (
            <span className="ml-2 rounded border border-warning/50 bg-warning-soft px-1.5 text-xs text-warning-foreground">Interpretación atribuida, no un hecho</span>
          )}
          {it.dateFlag && <span className="ml-2 rounded border px-1.5 text-xs">{DATE_FLAG[it.dateFlag]}</span>}
          {it.summary && <p className="text-muted-foreground">{it.summary}</p>}
          {it.competingInterpretations.length > 0 && (
            <div className="mt-1">
              <p className="text-xs font-medium">Interpretaciones en disputa</p>
              <ul className="list-disc pl-5 text-xs">
                {it.competingInterpretations.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function OrderingList({ items, order, disabled, onChange }: { items: ExerciseItem[]; order: number[]; disabled: boolean; onChange: (o: number[]) => void }) {
  return (
    <ol className="space-y-2" aria-label="Orden cronológico">
      {order.map((id, i) => {
        const it = items.find((x) => x.id === id)!;
        return (
          <li key={id} className="flex items-center justify-between gap-2 rounded-md border p-2 text-sm">
            <span>
              {i + 1}. {it.title}
              {it.dateFlag && <span className="ml-2 rounded border px-1.5 text-xs">{DATE_FLAG[it.dateFlag]}</span>}
            </span>
            <span className="flex gap-1">
              <Button variant="ghost" size="icon" aria-label={`Subir ${it.title}`} disabled={disabled || i === 0} onClick={() => onChange(move(order, i, -1))}>
                <ArrowUp />
              </Button>
              <Button variant="ghost" size="icon" aria-label={`Bajar ${it.title}`} disabled={disabled || i === order.length - 1} onClick={() => onChange(move(order, i, 1))}>
                <ArrowDown />
              </Button>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function FeedbackView({ feedback }: { feedback: Feedback }) {
  const empty =
    !feedback.answer && !feedback.correctOption && feedback.correctOrder.length === 0 && feedback.model.length === 0 && feedback.examples.length === 0;
  if (empty) return null;
  return (
    <Card className="space-y-2" aria-label="Respuesta y modelo">
      {feedback.answer && (
        <p>
          <span className="text-sm text-muted-foreground">Respuesta: </span>
          <span className="font-medium">{feedback.answer}</span>
        </p>
      )}
      {feedback.correctOrder.length > 0 && (
        <ol className="list-decimal pl-5 text-sm" aria-label="Orden correcto">
          {feedback.correctOrder.map((e) => (
            <li key={e.id}>
              {e.title} <span className="text-muted-foreground">({e.date})</span>
            </li>
          ))}
        </ol>
      )}
      {feedback.model.length > 0 && (
        <dl className="space-y-1 text-sm">
          {feedback.model.map((m, i) => (
            <div key={i}>
              <dt className="text-muted-foreground">{m.label}</dt>
              <dd className="whitespace-pre-wrap">{m.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {feedback.examples.length > 0 && (
        <ul className="list-disc pl-5 text-sm">
          {feedback.examples.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Timer({ seconds }: { seconds: number }) {
  const [left, setLeft] = useState(seconds);
  const [running, setRunning] = useState(false);
  const ticking = running && left > 0;
  useEffect(() => {
    if (!ticking) return;
    const t = setInterval(() => setLeft((l) => (l <= 1 ? 0 : l - 1)), 1000);
    return () => clearInterval(t);
  }, [ticking]);
  return (
    <div className="flex items-center gap-3">
      <span className="font-mono text-2xl tabular-nums" aria-label="Tiempo restante">
        {mmss(left)}
      </span>
      <Button variant="outline" size="sm" onClick={() => setRunning((r) => !r)} disabled={left === 0}>
        {ticking ? <Pause /> : <Play />} {ticking ? 'Pausar' : 'Empezar'}
      </Button>
    </div>
  );
}

function RepeatPicker({
  domainId,
  methodKey,
  value,
  onChange,
  disabled,
  days,
}: {
  domainId: string;
  methodKey: string;
  value: number | null;
  onChange: (v: number | null) => void;
  disabled: boolean;
  days: number | null;
}) {
  const attempts = useAttempts(domainId, methodKey, true);
  if (!attempts.data || attempts.data.length === 0) return null;
  return (
    <Card className="space-y-2">
      <Field label="Repetir un intento anterior" hint={days ? `Sugerencia: repetir tras unos ${days} días (convención configurable, no recomendación científica).` : undefined}>
        {(id, d) => (
          <select
            id={id}
            aria-describedby={d}
            className="w-full rounded-md border bg-card px-2 py-1 text-sm"
            disabled={disabled}
            value={value ?? ''}
            onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">No, es una tarea nueva</option>
            {attempts.data.map((a) => (
              <option key={a.id} value={a.id}>
                {localDateTime(a.occurredAt)} · {a.answer.notes.slice(0, 40) || a.prompt.slice(0, 40)}
              </option>
            ))}
          </select>
        )}
      </Field>
    </Card>
  );
}
