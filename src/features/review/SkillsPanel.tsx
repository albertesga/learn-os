import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { ExerciseRunner } from '@/features/practice/ExerciseRunner';
import { useRegistry } from '@/features/methods/useRegistry';
import { IpcError } from '@/lib/ipc/core';
import { OUTCOME_LABELS, type PlanInput, type PracticeSkill, type SkillDue, type SkillPlan } from '@/lib/ipc/skills';
import {
  useCreatePlan,
  useLogPromptPractice,
  usePlanHistory,
  usePlanStatus,
  useSkillCatalog,
  useSkillPlans,
  useSkillQueue,
  useSkillSettings,
  useUpdatePlan,
  useUpdateSkillSettings,
} from './useSkills';

const errorText = (e: unknown) =>
  e instanceof IpcError && e.issues.length > 0 ? e.issues.map((i) => i.message).join(' ') : e instanceof Error ? e.message : 'Error';

const day = (iso: string | null) => (iso ? iso.slice(0, 10) : '—');

/**
 * Practice of productive skills. Scheduled by performance rules (last result, days since, goal),
 * never by a recall probability: there is none for these skills.
 */
export function SkillsPanel({ domainId }: { domainId: string }) {
  const queue = useSkillQueue(domainId || null);
  const plans = useSkillPlans(domainId || null);
  const catalog = useSkillCatalog();
  const [practicing, setPracticing] = useState<SkillDue | null>(null);
  const [editing, setEditing] = useState<SkillPlan | 'new' | null>(null);

  if (practicing) return <Practice due={practicing} onBack={() => setPracticing(null)} />;
  if (queue.isPending || plans.isPending || catalog.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (queue.isError) return <p role="alert" className="text-destructive">{queue.error.message}</p>;
  const q = queue.data;

  return (
    <div className="space-y-6">
      <Card className="space-y-3">
        <div>
          <CardTitle>Práctica de habilidades para hoy</CardTitle>
          <CardDescription>
            Aparte de los repasos de memoria. Cada una se programa por tu último resultado y el tiempo transcurrido; no hay porcentajes de recuerdo.
          </CardDescription>
        </div>
        {q.today.length === 0 && <p className="text-sm text-muted-foreground">No hay prácticas de habilidad pendientes hoy.</p>}
        <ul className="space-y-2">
          {q.today.map((d) => (
            <DueRow key={`${d.kind}-${d.planId ?? d.promptId}`} due={d} onPractice={() => setPracticing(d)} />
          ))}
        </ul>
        {q.explanation && <p className="rounded-md bg-muted p-3 text-sm">{q.explanation}</p>}
        {q.deferred.length > 0 && (
          <details>
            <summary className="cursor-pointer text-sm underline">Aplazadas por el límite diario ({q.deferred.length})</summary>
            <ul className="mt-2 space-y-1 text-sm">
              {q.deferred.map((d) => (
                <li key={`${d.kind}-${d.planId ?? d.promptId}`}>
                  {d.title} <span className="text-xs text-muted-foreground">· por límite diario · {d.reason}</span>
                </li>
              ))}
            </ul>
          </details>
        )}
        {q.suggestions.map((s) => (
          <Suggestion key={s.planId} planId={s.planId} message={s.message} to={s.to} plans={plans.data ?? []} />
        ))}
      </Card>

      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <CardTitle>Planes</CardTitle>
          <Button size="sm" onClick={() => setEditing('new')}>
            Nuevo plan
          </Button>
        </div>
        {editing && (
          <PlanForm
            key={editing === 'new' ? 'new' : editing.id}
            plan={editing === 'new' ? null : editing}
            domainId={domainId}
            skills={catalog.data ?? []}
            onDone={() => setEditing(null)}
          />
        )}
        {(plans.data ?? []).length === 0 && <p className="text-sm text-muted-foreground">Aún no tienes planes. Crea uno por habilidad y dominio.</p>}
        <ul className="space-y-2">
          {(plans.data ?? []).map((p) => (
            <PlanRow key={p.id} plan={p} onEdit={() => setEditing(p)} onRepeat={() => setEditing('new')} />
          ))}
        </ul>
      </Card>
      <LoadSettings />
    </div>
  );
}

function DueRow({ due, onPractice }: { due: SkillDue; onPractice: () => void }) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-2 rounded-md border p-3">
      <div className="min-w-0 space-y-1">
        <p className="text-sm font-medium">{due.title}</p>
        <p className="text-xs text-muted-foreground">{due.reason}</p>
        {due.targetRepetitions !== null && (
          <p className="text-xs text-muted-foreground">
            Repetición {Math.min((due.repetitionsDone ?? 0) + 1, due.targetRepetitions)} de {due.targetRepetitions}
          </p>
        )}
      </div>
      <Button size="sm" onClick={onPractice}>
        Practicar
      </Button>
    </li>
  );
}

function Suggestion({ planId, message, to, plans }: { planId: number; message: string; to: number; plans: SkillPlan[] }) {
  const update = useUpdatePlan();
  const plan = plans.find((p) => p.id === planId);
  if (!plan) return null;
  const apply = () =>
    update.mutate({
      id: plan.id,
      input: {
        skillKey: plan.skillKey,
        domainId: plan.domainId,
        goal: plan.goal,
        frequencyPerWeek: plan.frequencyPerWeek,
        difficulty: to,
        assessmentKey: plan.assessmentKey,
        targetRepetitions: plan.targetRepetitions,
      },
    });
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-dashed p-3 text-sm">
      <span>{message}</span>
      <Button size="sm" variant="outline" disabled={update.isPending} onClick={apply}>
        Cambiar a {to}
      </Button>
    </div>
  );
}

function Practice({ due, onBack }: { due: SkillDue; onBack: () => void }) {
  const registry = useRegistry(due.domainId);
  const log = useLogPromptPractice();
  const [methodKey, setMethodKey] = useState<string | null>(null);
  if (registry.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (registry.isError) return <p role="alert" className="text-destructive">{registry.error.message}</p>;
  const all = [...registry.data.methods, ...registry.data.coreMethods];
  // A plan offers the methods of its skill; a production prompt, the domain's methods that are not card recall.
  const offered = due.kind === 'plan' ? all.filter((m) => due.methodKeys.includes(m.key)) : all.filter((m) => !m.reviewCompatible);
  const method = offered.find((m) => m.key === (methodKey ?? offered[0]?.key));
  const assessment = method && registry.data.assessments.find((a) => a.key === method.assessmentKey);
  return (
    <div className="space-y-3">
      <Button variant="ghost" size="sm" onClick={onBack}>
        ← Habilidades
      </Button>
      <p className="text-sm text-muted-foreground">{due.title}</p>
      {due.goal && <p className="text-sm">Objetivo: {due.goal}</p>}
      {offered.length > 1 && (
        <label className="flex items-center gap-2 text-sm">
          Método
          <Select className="w-auto" value={method?.key ?? ''} onChange={(e) => setMethodKey(e.target.value)}>
            {offered.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
          </Select>
        </label>
      )}
      {method && assessment ? (
        <ExerciseRunner
          key={method.key}
          domainId={due.domainId}
          method={method}
          assessment={assessment}
          skill={{
            repeatOf: due.targetRepetitions !== null ? due.lastAttemptId : null,
            onAttempt: (r) => {
              if (due.kind === 'prompt' && due.promptId !== null) log.mutate({ promptId: due.promptId, attemptId: r.attempt.id });
            },
          }}
        />
      ) : (
        <p role="alert" className="text-destructive">
          No hay un método disponible para esta práctica.
        </p>
      )}
      {log.isError && (
        <p role="alert" className="text-sm text-destructive">
          {errorText(log.error)}
        </p>
      )}
      {log.isSuccess && <p className="text-sm text-muted-foreground">Registrada. Próxima práctica: {day(log.data.nextDueAt)} (cada {log.data.intervalDays} d).</p>}
    </div>
  );
}

function PlanRow({ plan: p, onEdit, onRepeat }: { plan: SkillPlan; onEdit: () => void; onRepeat: () => void }) {
  const status = usePlanStatus();
  const [open, setOpen] = useState(false);
  const history = usePlanHistory(open ? p.id : null);
  return (
    <li className="space-y-2 rounded-md border p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-medium">
            {p.skillLabel} · {p.domainId}
            <span className="ml-2 text-xs font-normal text-muted-foreground">
              {p.status === 'active' ? 'activo' : p.status === 'paused' ? 'pausado' : 'completado'}
            </span>
          </p>
          <p className="text-xs text-muted-foreground">
            {p.frequencyPerWeek} por semana · dificultad {p.difficulty}
            {p.goal && ` · ${p.goal}`}
          </p>
          {p.targetRepetitions !== null && (
            <p className="text-xs text-muted-foreground">
              Repeticiones: {p.repetitionsDone} de {p.targetRepetitions}
            </p>
          )}
          {p.status === 'active' && <p className="text-xs text-muted-foreground">Próxima práctica: {day(p.nextDueAt)}</p>}
          {p.status === 'completed' && p.targetRepetitions !== null && (
            <p className="text-xs">Narración completada con {p.repetitionsDone} intentos enlazados. ¿Empiezas una narración nueva?</p>
          )}
        </div>
        <div className="flex flex-wrap gap-1">
          {p.status === 'completed' ? (
            <Button size="sm" variant="outline" onClick={onRepeat}>
              Nueva narración
            </Button>
          ) : (
            <>
              <Button size="sm" variant="ghost" onClick={onEdit}>
                Editar
              </Button>
              <Button size="sm" variant="ghost" disabled={status.isPending} onClick={() => status.mutate({ id: p.id, status: p.status === 'active' ? 'paused' : 'active' })}>
                {p.status === 'active' ? 'Pausar' : 'Reanudar'}
              </Button>
            </>
          )}
          <Button size="sm" variant="ghost" onClick={() => setOpen((o) => !o)}>
            {open ? 'Ocultar historial' : 'Historial'}
          </Button>
        </div>
      </div>
      {open && history.data && (
        <div className="space-y-2 text-sm">
          {history.data.practices.length === 0 && <p className="text-muted-foreground">Sin prácticas todavía.</p>}
          <ol aria-label={`Prácticas de ${p.skillLabel}`} className="space-y-1">
            {history.data.practices.map((h) => (
              <li key={h.id}>
                {day(h.occurredAt)} · {OUTCOME_LABELS[h.outcome] ?? h.outcome}
                {h.rubricRatio !== null && ` · rúbrica ${Math.round(h.rubricRatio * 100)} %`}
                {h.difficulty !== null && ` · dificultad ${h.difficulty}`} · siguiente {day(h.nextDueAt)}
              </li>
            ))}
          </ol>
          <details>
            <summary className="cursor-pointer text-xs underline">Cambios del plan ({history.data.edits.length})</summary>
            <ul className="mt-1 space-y-1 text-xs text-muted-foreground">
              {history.data.edits.map((e) => (
                <li key={e.createdAt + e.reason}>
                  {day(e.createdAt)} · {e.reason}
                </li>
              ))}
            </ul>
          </details>
        </div>
      )}
      {status.isError && (
        <p role="alert" className="text-xs text-destructive">
          {errorText(status.error)}
        </p>
      )}
    </li>
  );
}

function PlanForm({ plan, domainId, skills, onDone }: { plan: SkillPlan | null; domainId: string; skills: PracticeSkill[]; onDone: () => void }) {
  const create = useCreatePlan();
  const update = useUpdatePlan();
  const profileDomain = plan?.domainId ?? domainId;
  const [domain, setDomain] = useState(profileDomain || skills[0]?.domains[0] || '');
  const available = skills.filter((s) => s.domains.includes(domain));
  const [pickedSkill, setSkillKey] = useState(plan?.skillKey ?? '');
  const skillKey = available.some((s) => s.key === pickedSkill) ? pickedSkill : (available[0]?.key ?? '');
  const [goal, setGoal] = useState(plan?.goal ?? '');
  const [freq, setFreq] = useState(String(plan?.frequencyPerWeek ?? 3));
  const [difficulty, setDifficulty] = useState(String(plan?.difficulty ?? 2));
  const [target, setTarget] = useState(String(plan?.targetRepetitions ?? 3));
  const registry = useRegistry(domain || null);
  const skill = skills.find((s) => s.key === skillKey);
  const assessments = (() => {
    const methods = [...(registry.data?.methods ?? []), ...(registry.data?.coreMethods ?? [])].filter((m) => skill?.methodKeys.includes(m.key));
    const keys = [...new Set(methods.map((m) => m.assessmentKey))];
    return keys.map((k) => ({ key: k, label: registry.data?.assessments.find((a) => a.key === k)?.label ?? k }));
  })();
  const [assessment, setAssessment] = useState(plan?.assessmentKey ?? '');
  const chosen = assessments.some((a) => a.key === assessment) ? assessment : (assessments[0]?.key ?? '');
  const mutation = plan ? update : create;
  const catalogDomains = [...new Set(skills.flatMap((s) => s.domains))];

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const input: PlanInput = {
      skillKey,
      domainId: domain,
      goal,
      frequencyPerWeek: Number(freq),
      difficulty: Number(difficulty),
      assessmentKey: chosen,
      targetRepetitions: skillKey === 'repeated_narratives' ? Number(target) : null,
    };
    if (plan) update.mutate({ id: plan.id, input }, { onSuccess: onDone });
    else create.mutate(input, { onSuccess: onDone });
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-md border bg-muted/30 p-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Dominio">
          {(id) => (
            <Select id={id} value={domain} disabled={plan !== null} onChange={(e) => setDomain(e.target.value)}>
              {catalogDomains.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Habilidad">
          {(id) => (
            <Select id={id} value={skillKey} disabled={plan !== null} onChange={(e) => setSkillKey(e.target.value)}>
              {available.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Veces por semana (1–7)">{(id) => <Input id={id} type="number" min={1} max={7} value={freq} onChange={(e) => setFreq(e.target.value)} />}</Field>
        <Field label="Dificultad (1–5)">{(id) => <Input id={id} type="number" min={1} max={5} value={difficulty} onChange={(e) => setDifficulty(e.target.value)} />}</Field>
        <Field label="Rúbrica">
          {(id) => (
            <Select id={id} value={chosen} onChange={(e) => setAssessment(e.target.value)}>
              {assessments.map((a) => (
                <option key={a.key} value={a.key}>
                  {a.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {skillKey === 'repeated_narratives' && (
          <Field label="Repeticiones objetivo (2–20)">{(id) => <Input id={id} type="number" min={2} max={20} value={target} onChange={(e) => setTarget(e.target.value)} />}</Field>
        )}
      </div>
      <Field label="Objetivo actual" hint="Con tus palabras, por ejemplo «contar mi fin de semana 2 minutos sin parar».">
        {(id, d) => <Textarea id={id} aria-describedby={d} rows={2} value={goal} onChange={(e) => setGoal(e.target.value)} />}
      </Field>
      {mutation.isError && (
        <p role="alert" className="text-sm text-destructive">
          {errorText(mutation.error)}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={mutation.isPending || !skillKey || !chosen}>
          {plan ? 'Guardar cambios' : 'Crear plan'}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}

function LoadSettings() {
  const settings = useSkillSettings();
  const update = useUpdateSkillSettings();
  const [max, setMax] = useState<string | null>(null);
  if (!settings.data) return null;
  const value = max ?? String(settings.data.maxPerDay);
  return (
    <Card className="space-y-2">
      <CardTitle>Carga de habilidades</CardTitle>
      <CardDescription>
        Convenciones configurables, no recomendaciones científicas: máximo diario de prácticas (3 por defecto), intervalo base = 7 / frecuencia, fallo ×
        {settings.data.failFactor}, parcial ×{settings.data.partialFactor}, escalera de preguntas {settings.data.ladder.join(', ')} días.
      </CardDescription>
      <div className="flex items-end gap-3">
        <Field label="Prácticas de habilidad al día">{(id) => <Input id={id} className="w-24" type="number" min={1} value={value} onChange={(e) => setMax(e.target.value)} />}</Field>
        <Button size="sm" variant="outline" disabled={update.isPending} onClick={() => update.mutate({ ...settings.data, maxPerDay: Number(value) })}>
          Guardar
        </Button>
      </div>
      {update.isError && (
        <p role="alert" className="text-sm text-destructive">
          {errorText(update.error)}
        </p>
      )}
    </Card>
  );
}
