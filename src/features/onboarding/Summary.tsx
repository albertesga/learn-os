import { Pencil } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { findGoal, LABELS, selectedDomains, STEP, weeklyAvailability } from '@/lib/domain/profile';
import type { LearningDomain, ProfileData } from '@/lib/ipc/profile';

interface SummaryProps {
  data: ProfileData;
  catalog: LearningDomain[];
  onEdit: (step: number) => void;
}

function Section({ title, step, onEdit, children }: { title: string; step: number; onEdit: (s: number) => void; children: ReactNode }) {
  return (
    <Card aria-label={title} className="space-y-3">
      <div className="flex items-center justify-between">
        <CardTitle>{title}</CardTitle>
        <Button size="sm" variant="ghost" onClick={() => onEdit(step)} aria-label={`Editar ${title.toLowerCase()}`}>
          <Pencil /> Editar
        </Button>
      </div>
      <div className="space-y-1 text-sm">{children}</div>
    </Card>
  );
}

/** Only the parts that have a value. */
const joined = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' · ');

export function Summary({ data, catalog, onEdit }: SummaryProps) {
  const domainName = (id: string) => catalog.find((d) => d.id === id)?.name ?? id;
  const optionLabel = (domainId: string, optionId: number) =>
    catalog.find((d) => d.id === domainId)?.options.find((o) => o.id === optionId)?.label;
  const english = catalog.find((d) => d.id === 'english');
  const englishSkillLevels = english
    ? english.options
        .filter((o) => o.groupKey === 'english_skill')
        .map((o) => ({ label: o.label, level: findGoal(data, 'english', o.key)?.currentLevel }))
        .filter((s) => s.level)
    : [];
  const overall = findGoal(data, 'english', null);
  const levels = joined(
    overall?.currentLevel && `Nivel CEFR actual ${overall.currentLevel}`,
    overall?.targetLevel && `objetivo ${overall.targetLevel}`,
    englishSkillLevels.map((s) => `${s.label} ${s.level}`).join(', '),
  );
  const p = data.profile;

  return (
    <div className="grid gap-4">
      <Section title="Perfil" step={STEP.profile} onEdit={onEdit}>
        <p>{joined(p.nickname, `Idioma de la app: ${LABELS.language[p.uiLanguage] ?? p.uiLanguage}`)}</p>
        {p.preferredTimeSlots.length > 0 && <p>Franjas preferidas: {p.preferredTimeSlots.map((s) => LABELS.timeSlot[s]).join(', ')}</p>}
      </Section>

      <Section title="Áreas y prioridades" step={STEP.domains} onEdit={onEdit}>
        <ol className="list-inside list-decimal">
          {selectedDomains(data).map((c) => (
            <li key={c.domainId}>{domainName(c.domainId)}</li>
          ))}
        </ol>
      </Section>

      <Section title="Configuración por área" step={STEP.domainConfig} onEdit={onEdit}>
        {selectedDomains(data).map((c) => {
          const topics = c.selectedOptions.map((o) => optionLabel(c.domainId, o.optionId)).filter(Boolean);
          return (
            <div key={c.domainId} className="border-b py-2 last:border-0">
              <p className="font-medium">{domainName(c.domainId)}</p>
              <p>
                {joined(
                  `Interés ${c.interestLevel}/5`,
                  c.perceivedLevel !== null && `Nivel percibido ${c.perceivedLevel}/5`,
                  `${c.weeklyMinutes} min/semana`,
                  LABELS.session[c.preferredFormat],
                )}
              </p>
              {c.domainId === 'english' && levels && <p data-testid="english-levels">{levels}</p>}
              {c.desiredOutcome && <p>Objetivo: {c.desiredOutcome}</p>}
              {topics.length > 0 && <p className="text-muted-foreground">{topics.join(', ')}</p>}
            </div>
          );
        })}
      </Section>

      <Section title="Formatos de sesión" step={STEP.formats} onEdit={onEdit}>
        {data.sessions.map((s) => (
          <p key={s.sessionType}>
            <strong>{LABELS.session[s.sessionType]}</strong>:{' '}
            {s.enabled ? `${s.defaultMinutes} min` : 'desactivada'}
            {s.enabled && s.preferredDays.length > 0 && ` · ${s.preferredDays.map((d) => LABELS.day[d]).join(', ')}`}
            {s.enabled && s.sources.length > 0 && ` · ${s.sources.map((x) => LABELS.source[x]).join(', ')}`}
          </p>
        ))}
      </Section>

      <Section title="Tiempo y presupuesto" step={STEP.budget} onEdit={onEdit}>
        <p>
          Disponibilidad: {weeklyAvailability(data)} min/semana (
          {data.availability.filter((d) => d.isStudyDay).map((d) => LABELS.day[d.dayOfWeek]).join(', ') || 'ningún día'})
        </p>
        <p>
          Presupuesto: {data.budget.weeklyMinutes} min/semana · {data.budget.dailyMinutes} min/día ·{' '}
          {data.budget.sessionsPerWeek} sesiones
        </p>
        <p>
          Repaso {data.budget.reviewSharePct} % · hasta {data.budget.maxNewConcepts} conceptos nuevos por sesión
        </p>
      </Section>
    </div>
  );
}
