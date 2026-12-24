import { Check, Plus, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/field';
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

/** Goals to remember a whole topic or period, by the name of the topic, in the order of the path. */
export function topicGoalGroups(templates: GoalTemplate[]): { label: string; options: { key: string; name: string; active: boolean }[] }[] {
  const option = (t: GoalTemplate) => ({ key: t.key, name: /«(.+)»/.exec(t.title)?.[1] ?? t.title, active: t.activeGoalId !== null });
  const topics = templates.filter((t) => t.topicId !== null);
  return [
    { label: 'Épocas completas', options: topics.filter((t) => t.title.includes('época')).map(option) },
    { label: 'Temas', options: topics.filter((t) => !t.title.includes('época')).map(option) },
  ].filter((g) => g.options.length > 0);
}

/** Goals ready to add with one press, by domain. There is one per topic of the library: those wait in a select. */
export function TemplateGallery({ domains, onCustomise }: { domains: LearningDomain[]; onCustomise: (t: GoalTemplate) => void }) {
  const templates = useGoalTemplates();
  const save = useSaveGoal();
  const status = useGoalStatus();
  const [chosen, setChosen] = useState<string | null>(null);
  const [topic, setTopic] = useState('');
  // What this visit added, to offer undo next to it.
  const [added, setAdded] = useState<Record<string, number>>({});
  if (!templates.data) return templates.isError ? <p role="alert" className="text-destructive">{templates.error.message}</p> : null;
  const withTemplates = domains.filter((d) => templates.data.some((t) => t.domainId === d.id));
  const domain = withTemplates.find((d) => d.id === chosen) ?? withTemplates[0];
  if (!domain) return null;
  const own = templates.data.filter((t) => t.domainId === domain.id);
  const groups = topicGoalGroups(own);
  const picked = own.find((t) => t.key === topic);
  const error = save.error ?? status.error;
  const card = (t: GoalTemplate) => (
    <TemplateCard
      key={t.key}
      template={t}
      busy={save.isPending || status.isPending}
      canUndo={added[t.key] !== undefined}
      onAdd={() => save.mutate({ id: null, input: goalFromTemplate(t) }, { onSuccess: (g) => setAdded((a) => ({ ...a, [t.key]: g.id })) })}
      onUndo={() =>
        status.mutate(
          { id: added[t.key]!, status: 'abandoned' },
          { onSuccess: () => setAdded((a) => Object.fromEntries(Object.entries(a).filter(([k]) => k !== t.key))) },
        )
      }
      onCustomise={() => onCustomise(t)}
    />
  );
  return (
    <section aria-label="Añadir objetivos" className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">Añade un objetivo</h2>
        <Tabs
          label="Dominio de los objetivos"
          value={domain.id}
          onChange={(id) => {
            setChosen(id);
            setTopic('');
          }}
          tabs={withTemplates.map((d) => ({ id: d.id, label: d.name }))}
        />
      </div>
      {error && <p role="alert" className="text-destructive">{error.message}</p>}
      <ul className={cn('grid gap-3 md:grid-cols-2 xl:grid-cols-3', domainClass(domain.id))}>{own.filter((t) => t.topicId === null).map(card)}</ul>
      {groups.length > 0 && (
        <div className={cn('grid items-center gap-3 md:grid-cols-2', domainClass(domain.id))}>
          <label className="grid gap-1.5">
            <span className="font-semibold">Recordar un tema entero</span>
            <Select value={topic} onChange={(e) => setTopic(e.target.value)}>
              <option value="">Elige un tema de {domain.name}</option>
              {groups.map((g) => (
                <optgroup key={g.label} label={g.label}>
                  {g.options.map((o) => (
                    <option key={o.key} value={o.key}>
                      {o.active ? `${o.name} (añadido)` : o.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </Select>
          </label>
          {picked && <ul>{card(picked)}</ul>}
        </div>
      )}
    </section>
  );
}

interface CardProps {
  template: GoalTemplate;
  busy: boolean;
  /** This visit added it. */
  canUndo: boolean;
  onAdd: () => void;
  onUndo: () => void;
  onCustomise: () => void;
}

function TemplateCard({ template: t, busy, canUndo, onAdd, onUndo, onCustomise }: CardProps) {
  const active = t.activeGoalId !== null;
  return (
    <li className="flex items-center justify-between gap-3 rounded-2xl bg-domain-soft py-3 pr-3 pl-5">
      <div className="min-w-0">
        <p className="leading-tight font-semibold">{t.title}</p>
        <p className="mt-1 text-sm">{t.targetValue === 1 ? 'Basta con hacerlo una vez' : `Objetivo: ${t.targetValue} ${t.unit}`}</p>
        {active ? (
          <p className="mt-1 text-sm text-domain-text">Añadido</p>
        ) : (
          <button type="button" aria-label={`Personalizar «${t.title}»`} onClick={onCustomise} className="mt-1 min-h-6 text-sm font-medium text-domain-text underline underline-offset-3">
            Personalizar
          </button>
        )}
      </div>
      {active && canUndo ? (
        <Button size="sm" variant="outline" disabled={busy} onClick={onUndo}>
          <Undo2 /> Deshacer
        </Button>
      ) : active ? (
        <Check aria-hidden className="size-6 shrink-0 text-domain-text" />
      ) : (
        <Button size="icon" variant="domain" className="size-11" aria-label={`Añadir «${t.title}»`} disabled={busy} onClick={onAdd}>
          <Plus className="size-6!" />
        </Button>
      )}
    </li>
  );
}
