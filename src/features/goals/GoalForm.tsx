import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Field, Input, Select } from '@/components/ui/field';
import { useCardTypes } from '@/features/knowledge/useKnowledge';
import { useSkillCatalog } from '@/features/review/useSkills';
import { IpcError } from '@/lib/ipc/core';
import { STATUSES, STATUS_LABELS, type KnowledgeStatus } from '@/lib/ipc/knowledge';
import { MEASURE_LABELS, PRIORITY_LABELS, type Goal, type GoalInput, type GoalTemplate, type MeasureKind } from '@/lib/ipc/goals';
import type { LearningDomain } from '@/lib/ipc/profile';
import { useGoalTemplates, useSaveGoal } from './useGoals';

const errorText = (e: unknown) =>
  e instanceof IpcError && e.issues.length > 0 ? e.issues.map((i) => i.message).join(' ') : e instanceof Error ? e.message : 'Error';

interface Props {
  goal: Goal | null;
  /** Prefills a new goal ("Personalizar"). */
  template?: GoalTemplate;
  domains: LearningDomain[];
  defaultDomain: string;
  onDone: () => void;
}

/** Create or edit a goal. Templates only prefill the form: nothing is saved until the user confirms. */
export function GoalForm({ goal, template: tpl, domains, defaultDomain, onDone }: Props) {
  const [domainId, setDomainId] = useState(goal?.domainId ?? tpl?.domainId ?? defaultDomain);
  const [title, setTitle] = useState(goal?.title ?? tpl?.title ?? '');
  const [startLevel, setStartLevel] = useState(goal?.startLevel ?? '');
  const [target, setTarget] = useState(String(goal?.targetValue ?? tpl?.targetValue ?? 10));
  const [unit, setUnit] = useState(goal?.unit ?? tpl?.unit ?? '');
  const [deadline, setDeadline] = useState(goal?.deadlineOn ?? '');
  const [priority, setPriority] = useState(goal?.priority ?? 2);
  const [kind, setKind] = useState<MeasureKind>(goal?.measureKind ?? tpl?.measureKind ?? 'cards_created');
  const [typeKey, setTypeKey] = useState(goal?.measure.cardTypeKey ?? tpl?.cardTypeKey ?? '');
  const [minStatus, setMinStatus] = useState<string>(goal?.measure.minStatus ?? tpl?.minStatus ?? 'consolidated');
  const [skillKey, setSkillKey] = useState(goal?.skillKeys[0] ?? tpl?.skillKey ?? '');
  // Not editable here, but never lost: a goal of one topic stays a goal of that topic.
  const [scope, setScope] = useState<{ topicId: number | null; methodKey: string | null }>({
    topicId: goal?.measure.topicId ?? tpl?.topicId ?? null,
    methodKey: goal?.measure.methodKey ?? tpl?.methodKey ?? null,
  });
  const [linked, setLinked] = useState(goal?.measure.linkedCards ?? false);
  const [milestones, setMilestones] = useState<{ id?: number; title: string; targetValue: number | null }[]>(
    goal?.milestones.map((m) => ({ id: m.id, title: m.title, targetValue: m.targetValue })) ?? [],
  );
  const [error, setError] = useState<string | null>(null);
  const templates = useGoalTemplates(domainId);
  const types = useCardTypes(domainId);
  const skills = useSkillCatalog();
  const save = useSaveGoal();

  const applyTemplate = (key: string) => {
    const t: GoalTemplate | undefined = templates.data?.find((x) => x.key === key);
    if (!t) return;
    setTitle(t.title);
    setUnit(t.unit);
    setTarget(String(t.targetValue));
    setKind(t.measureKind);
    setTypeKey(t.cardTypeKey ?? '');
    setMinStatus(t.minStatus ?? 'consolidated');
    setSkillKey(t.skillKey ?? '');
    setScope({ topicId: t.topicId, methodKey: t.methodKey });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const input: GoalInput = {
      domainId,
      title,
      startLevel,
      targetValue: Number(target),
      unit,
      deadlineOn: deadline || null,
      priority,
      measureKind: kind,
      measure: {
        cardTypeKey: kind === 'cards_created' || kind === 'cards_status' ? typeKey || null : null,
        minStatus: kind === 'cards_status' ? minStatus : null,
        linkedCards: kind === 'cards_status' && linked,
        topicId: kind === 'cards_created' || kind === 'cards_status' ? scope.topicId : null,
        methodKey: kind === 'practice_successes' ? scope.methodKey : null,
      },
      milestones: milestones.filter((m) => m.title.trim()),
      cardIds: goal?.cardIds ?? [],
      skillKeys: kind === 'practice_successes' && skillKey ? [skillKey] : (goal?.skillKeys ?? []),
    };
    save.mutate({ id: goal?.id ?? null, input }, { onSuccess: onDone, onError: (err) => setError(errorText(err)) });
  };

  return (
    <Card className="space-y-4">
      <CardTitle>{goal ? 'Editar objetivo' : 'Nuevo objetivo'}</CardTitle>
      <form onSubmit={submit} className="space-y-4">
        {!goal && !tpl && templates.data && templates.data.length > 0 && (
          <Field label="Empezar desde una plantilla" hint="Solo rellena el formulario; no se guarda nada hasta que confirmes.">
            {(id) => (
              <Select id={id} defaultValue="" onChange={(e) => applyTemplate(e.target.value)}>
                <option value="">Sin plantilla</option>
                {templates.data.map((t) => (
                  <option key={t.key} value={t.key}>{t.title}</option>
                ))}
              </Select>
            )}
          </Field>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Dominio">
            {(id) => (
              <Select
                id={id}
                value={domainId}
                onChange={(e) => {
                  setDomainId(e.target.value);
                  setScope({ topicId: null, methodKey: null });
                }}
              >
                {domains.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Título">{(id) => <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} required />}</Field>
          <Field label="Nivel inicial" hint="Texto libre, p. ej. B1 o «conozco 10».">
            {(id) => <Input id={id} value={startLevel} onChange={(e) => setStartLevel(e.target.value)} />}
          </Field>
          <Field label="Objetivo (número)">
            {(id) => <Input id={id} type="number" min={1} value={target} onChange={(e) => setTarget(e.target.value)} />}
          </Field>
          <Field label="Unidad">{(id) => <Input id={id} value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="expresiones" />}</Field>
          <Field label="Fecha límite (opcional)">
            {(id) => <Input id={id} type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />}
          </Field>
          <Field label="Prioridad">
            {(id) => (
              <Select id={id} value={priority} onChange={(e) => setPriority(Number(e.target.value))}>
                {[1, 2, 3].map((p) => (
                  <option key={p} value={p}>{PRIORITY_LABELS[p as 1 | 2 | 3]}</option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Método de medición">
            {(id) => (
              <Select id={id} value={kind} onChange={(e) => setKind(e.target.value as MeasureKind)}>
                {(Object.keys(MEASURE_LABELS) as MeasureKind[]).map((k) => (
                  <option key={k} value={k}>{MEASURE_LABELS[k]}</option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        {(kind === 'cards_created' || kind === 'cards_status') && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tipo de tarjeta">
              {(id) => (
                <Select id={id} value={typeKey} onChange={(e) => setTypeKey(e.target.value)}>
                  <option value="">Cualquiera</option>
                  {types.data?.map((t) => (
                    <option key={t.id} value={t.key}>{t.label}</option>
                  ))}
                </Select>
              )}
            </Field>
            {kind === 'cards_status' && (
              <Field label="Estado que deben alcanzar">
                {(id) => (
                  <Select id={id} value={minStatus} onChange={(e) => setMinStatus(e.target.value)}>
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{STATUS_LABELS[s as KnowledgeStatus]}</option>
                    ))}
                  </Select>
                )}
              </Field>
            )}
          </div>
        )}
        {kind === 'cards_status' && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={linked} onChange={(e) => setLinked(e.target.checked)} disabled={(goal?.cardIds.length ?? 0) === 0} />
            Contar solo las tarjetas vinculadas al objetivo ({goal?.cardIds.length ?? 0})
          </label>
        )}
        {kind === 'cards_status' && scope.topicId !== null && <p className="text-sm text-muted-foreground">Cuenta solo las tarjetas de ese tema.</p>}
        {kind === 'practice_successes' && scope.methodKey !== null && <p className="text-sm text-muted-foreground">Cuenta los aciertos de ese ejercicio.</p>}
        {kind === 'practice_successes' && scope.methodKey === null && (
          <Field label="Habilidad">
            {(id) => (
              <Select id={id} value={skillKey} onChange={(e) => setSkillKey(e.target.value)}>
                <option value="">Elige una habilidad</option>
                {skills.data?.filter((s) => s.domains.includes(domainId)).map((s) => (
                  <option key={s.key} value={s.key}>{s.label}</option>
                ))}
              </Select>
            )}
          </Field>
        )}
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Hitos</legend>
          {milestones.map((m, n) => (
            <div key={n} className="flex gap-2">
              <Input aria-label={`Título del hito ${n + 1}`} value={m.title} onChange={(e) => setMilestones(milestones.map((x, i) => (i === n ? { ...x, title: e.target.value } : x)))} />
              <Input
                aria-label={`Valor del hito ${n + 1}`}
                className="w-28"
                type="number"
                min={1}
                placeholder="valor"
                value={m.targetValue ?? ''}
                onChange={(e) => setMilestones(milestones.map((x, i) => (i === n ? { ...x, targetValue: e.target.value ? Number(e.target.value) : null } : x)))}
              />
              <Button type="button" variant="ghost" size="sm" onClick={() => setMilestones(milestones.filter((_, i) => i !== n))}>
                Quitar
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => setMilestones([...milestones, { title: '', targetValue: null }])}>
            Añadir hito
          </Button>
        </fieldset>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex gap-2">
          <Button type="submit" disabled={save.isPending}>Guardar</Button>
          <Button type="button" variant="outline" onClick={onDone}>Cancelar</Button>
        </div>
      </form>
    </Card>
  );
}
