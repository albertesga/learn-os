import { Check, Plus, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs } from '@/components/ui/tabs';
import { domainClass } from '@/lib/domainTheme';
import type { GoalInput, GoalTemplate } from '@/lib/ipc/goals';
import type { LearningDomain } from '@/lib/ipc/profile';
import { cn } from '@/lib/utils';
import { useGoalStatus, useGoalTemplates, useSaveGoal } from './useGoals';

/** The goal a template creates when it is added as it is. */
export const goalFromTemplate = (t: GoalTemplate): GoalInput => ({
  domainId: t.domainId,
  title: t.title,
  startLevel: '',
  targetValue: t.targetValue,
  unit: t.unit,
  deadlineOn: null,
  priority: 2,
  measureKind: t.measureKind,
  measure: { cardTypeKey: t.cardTypeKey, minStatus: t.minStatus, topicId: t.topicId, methodKey: t.methodKey, linkedCards: false },
  milestones: [],
  cardIds: [],
  skillKeys: t.skillKey ? [t.skillKey] : [],
});

/** Goals ready to add with one press, by domain. */
export function TemplateGallery({ domains, onCustomise }: { domains: LearningDomain[]; onCustomise: (t: GoalTemplate) => void }) {
  const templates = useGoalTemplates();
  const save = useSaveGoal();
  const status = useGoalStatus();
  const [chosen, setChosen] = useState<string | null>(null);
  // What this visit added, to offer undo next to it.
  const [added, setAdded] = useState<Record<string, number>>({});
  if (!templates.data) return templates.isError ? <p role="alert" className="text-destructive">{templates.error.message}</p> : null;
  const withTemplates = domains.filter((d) => templates.data.some((t) => t.domainId === d.id));
  const domain = withTemplates.find((d) => d.id === chosen) ?? withTemplates[0];
  if (!domain) return null;
  const error = save.error ?? status.error;
  return (
    <section aria-label="Añadir objetivos" className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">Añade un objetivo</h2>
        <Tabs label="Dominio de los objetivos" value={domain.id} onChange={setChosen} tabs={withTemplates.map((d) => ({ id: d.id, label: d.name }))} />
      </div>
      {error && <p role="alert" className="text-destructive">{error.message}</p>}
      <ul className={cn('grid gap-3 md:grid-cols-2 xl:grid-cols-3', domainClass(domain.id))}>
        {templates.data
          .filter((t) => t.domainId === domain.id)
          .map((t) => {
            const undo = added[t.key];
            const active = t.activeGoalId !== null;
            return (
              <li key={t.key} className="flex items-center justify-between gap-3 rounded-2xl bg-domain-soft py-3 pr-3 pl-5">
                <div className="min-w-0">
                  <p className="leading-tight font-semibold">{t.title}</p>
                  <p className="mt-1 text-sm">
                    {t.targetValue === 1 ? 'Basta con hacerlo una vez' : `Objetivo: ${t.targetValue} ${t.unit}`}
                  </p>
                  {active ? (
                    <p className="mt-1 text-sm text-domain-text">Añadido</p>
                  ) : (
                    <button type="button" aria-label={`Personalizar «${t.title}»`} onClick={() => onCustomise(t)} className="mt-1 min-h-6 text-sm font-medium text-domain-text underline underline-offset-3">
                      Personalizar
                    </button>
                  )}
                </div>
                {active && undo !== undefined ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={status.isPending}
                    onClick={() => status.mutate({ id: undo, status: 'abandoned' }, { onSuccess: () => setAdded((a) => Object.fromEntries(Object.entries(a).filter(([k]) => k !== t.key))) })}
                  >
                    <Undo2 /> Deshacer
                  </Button>
                ) : active ? (
                  <Check aria-hidden className="size-6 shrink-0 text-domain-text" />
                ) : (
                  <Button
                    size="icon"
                    variant="domain"
                    className="size-11"
                    aria-label={`Añadir «${t.title}»`}
                    disabled={save.isPending}
                    onClick={() => save.mutate({ id: null, input: goalFromTemplate(t) }, { onSuccess: (g) => setAdded((a) => ({ ...a, [t.key]: g.id })) })}
                  >
                    <Plus className="size-6!" />
                  </Button>
                )}
              </li>
            );
          })}
      </ul>
    </section>
  );
}
