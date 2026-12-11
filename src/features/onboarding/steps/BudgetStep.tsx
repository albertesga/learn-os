import { AlertTriangle } from 'lucide-react';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/field';
import { allocatedMinutes, checkStep, LABELS, STEP, weeklyAvailability } from '@/lib/domain/profile';
import type { LearningBudget } from '@/lib/ipc/profile';
import type { StepProps } from '../types';

const num = (v: string) => Math.max(0, Math.round(Number(v) || 0));

export function BudgetStep({ data, onChange, errors }: StepProps) {
  const setBudget = (patch: Partial<LearningBudget>) => onChange({ ...data, budget: { ...data.budget, ...patch } });
  const setDay = (day: number, patch: Partial<(typeof data.availability)[number]>) =>
    onChange({ ...data, availability: data.availability.map((d) => (d.dayOfWeek === day ? { ...d, ...patch } : d)) });
  const { warnings } = checkStep(STEP.budget, data);
  const b = data.budget;

  return (
    <div className="space-y-6">
      <Card className="space-y-3">
        <CardTitle>Disponibilidad semanal</CardTitle>
        <ul className="grid gap-2">
          {data.availability.map((d) => (
            <li key={d.dayOfWeek} className="flex items-center gap-3">
              <label className="flex w-32 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4"
                  checked={d.isStudyDay}
                  onChange={(e) =>
                    setDay(d.dayOfWeek, { isStudyDay: e.target.checked, availableMinutes: e.target.checked ? d.availableMinutes || 30 : 0 })
                  }
                />
                {LABELS.dayLong[d.dayOfWeek]}
              </label>
              <Input
                aria-label={`Minutos disponibles el ${LABELS.dayLong[d.dayOfWeek]}`}
                className="w-28"
                type="number"
                min={0}
                max={720}
                step={5}
                disabled={!d.isStudyDay}
                value={d.availableMinutes}
                onChange={(e) => setDay(d.dayOfWeek, { availableMinutes: Math.min(720, num(e.target.value)) })}
              />
              <span className="text-sm text-muted-foreground">min</span>
            </li>
          ))}
        </ul>
        <p className="text-sm" data-testid="weekly-availability">
          Disponibilidad: <strong>{weeklyAvailability(data)} min/semana</strong>
        </p>
      </Card>

      <Card className="space-y-4">
        <div>
          <CardTitle>Presupuesto de aprendizaje</CardTitle>
          <CardDescription>Sé realista: es mejor un plan que puedas cumplir. Los valores por defecto son orientativos.</CardDescription>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <Field label="Minutos al día (realistas)">
            {(id) => (
              <Input id={id} type="number" min={1} max={720} value={b.dailyMinutes} onChange={(e) => setBudget({ dailyMinutes: num(e.target.value) })} />
            )}
          </Field>
          <Field label="Sesiones por semana">
            {(id) => (
              <Input id={id} type="number" min={1} max={21} value={b.sessionsPerWeek} onChange={(e) => setBudget({ sessionsPerWeek: num(e.target.value) })} />
            )}
          </Field>
          <Field label="Presupuesto semanal (min)" error={errors['budget.weeklyMinutes']}>
            {(id, describedBy) => (
              <Input
                id={id}
                aria-describedby={describedBy}
                type="number"
                min={1}
                max={5040}
                step={5}
                value={b.weeklyMinutes}
                onChange={(e) => setBudget({ weeklyMinutes: num(e.target.value) })}
              />
            )}
          </Field>
          <Field label="Tiempo reservado a repaso (%)">
            {(id) => (
              <Input id={id} type="number" min={0} max={100} value={b.reviewSharePct} onChange={(e) => setBudget({ reviewSharePct: Math.min(100, num(e.target.value)) })} />
            )}
          </Field>
          <Field label="Conceptos nuevos por sesión (máx.)">
            {(id) => (
              <Input id={id} type="number" min={1} max={20} value={b.maxNewConcepts} onChange={(e) => setBudget({ maxNewConcepts: Math.min(20, num(e.target.value)) })} />
            )}
          </Field>
        </div>
        <p className="text-sm" data-testid="allocated">
          Asignado a tus áreas: <strong>{allocatedMinutes(data)} min/semana</strong> de {b.weeklyMinutes} min
        </p>
        {warnings.map((w) => (
          <p key={w} role="status" className="flex items-center gap-2 text-sm text-warning-foreground">
            <AlertTriangle aria-hidden className="size-4" /> {w}
          </p>
        ))}
      </Card>
    </div>
  );
}
