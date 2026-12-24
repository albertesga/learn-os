import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { DomainTile } from '@/components/DomainTile';
import { Button } from '@/components/ui/button';
import { applyDailyMinutes, CEFR_LEVELS, findGoal, selectedDomains, setCefrGoal, STEP, toggleDomain } from '@/lib/domain/profile';
import type { LearningProfile, ProfileData } from '@/lib/ipc/profile';
import { cn } from '@/lib/utils';
import { useSaveProfile } from './useProfile';

const MINUTES = [10, 15, 20, 30, 45, 60] as const;
type Question = 'domains' | 'level' | 'time';

const learnsEnglish = (d: ProfileData) => selectedDomains(d).some((c) => c.domainId === 'english');

/** First unanswered question, from the steps the profile has already saved. */
function resumeAt(p: LearningProfile): Question {
  if (p.onboardingStep < STEP.domains) return 'domains';
  return p.onboardingStep < STEP.domainConfig && learnsEnglish(p.data) ? 'level' : 'time';
}

/** First run: three questions and straight to the first session. The rest of the profile keeps editable defaults. */
export function Welcome({ profile, onDone }: { profile: LearningProfile; onDone: () => void }) {
  const save = useSaveProfile();
  const [draft, setDraft] = useState(profile.data);
  const [question, setQuestion] = useState<Question>(() => resumeAt(profile));
  const [minutes, setMinutes] = useState<number>(15);
  const chosen = selectedDomains(draft);
  const questions: Question[] = learnsEnglish(draft) ? ['domains', 'level', 'time'] : ['domains', 'time'];
  const at = questions.indexOf(question);
  const weekdays = draft.availability.every((d) => d.isStudyDay === d.dayOfWeek < 5);
  const level = findGoal(draft, 'english', null)?.currentLevel ?? null;

  const next = () => {
    const last = question === 'time';
    const data = last ? applyDailyMinutes(draft, minutes) : draft;
    const answered = { domains: STEP.domains, level: STEP.domainConfig, time: STEP.summary }[question];
    save.mutate(
      { data, completedStep: answered, complete: last },
      {
        onSuccess: (r) => {
          setDraft(r.profile.data);
          if (last) onDone();
          else setQuestion(questions[at + 1]!);
        },
      },
    );
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col px-10 py-8">
      <p className="font-display text-lg font-bold">LEARN OS</p>
      <div className="grid flex-1 content-center gap-8 py-8">
        {question === 'domains' && (
          <section aria-labelledby="q" className="grid gap-6">
            <div className="grid gap-2">
              <h1 id="q" className="text-5xl leading-[1.05] font-bold tracking-tight">
                ¿Qué quieres aprender?
              </h1>
              <p className="text-lg text-muted-foreground">Pulsa por orden de preferencia. Podrás cambiarlo y añadir temas propios en Ajustes.</p>
            </div>
            <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {profile.catalog.map((d) => {
                const rank = chosen.find((c) => c.domainId === d.id)?.priorityRank;
                return (
                  <li key={d.id}>
                    <DomainTile domainId={d.id} name={d.name} detail={rank ? `Tu opción ${rank}` : 'Sin elegir'} pressed={!!rank} onClick={() => setDraft((x) => toggleDomain(x, d.id))} />
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        {question === 'level' && (
          <section aria-labelledby="q" className="d-english grid gap-6">
            <div className="grid gap-2">
              <h1 id="q" className="text-5xl leading-[1.05] font-bold tracking-tight">
                ¿Qué nivel de inglés tienes?
              </h1>
              <p className="text-lg text-muted-foreground">Vale tu propia estimación. Solo decide por qué tema empiezas; no es un diagnóstico.</p>
            </div>
            <div role="group" aria-label="Nivel de inglés" className="flex flex-wrap gap-3">
              {[...CEFR_LEVELS, null].map((l) => (
                <Choice key={l ?? 'unknown'} selected={level === l} onClick={() => setDraft((x) => setCefrGoal(x, 'english', null, { currentLevel: l }))}>
                  {l ?? 'No lo sé'}
                </Choice>
              ))}
            </div>
          </section>
        )}
        {question === 'time' && (
          <section aria-labelledby="q" className={cn('grid gap-6', 'd-neutral')}>
            <div className="grid gap-2">
              <h1 id="q" className="text-5xl leading-[1.05] font-bold tracking-tight">
                ¿Cuánto tiempo al día?
              </h1>
              <p className="text-lg text-muted-foreground">
                {weekdays ? 'De lunes a viernes' : 'En tus días de estudio'}. Podrás cambiarlo en Ajustes.
              </p>
            </div>
            <div role="group" aria-label="Minutos al día" className="flex flex-wrap gap-3">
              {MINUTES.map((m) => (
                <Choice key={m} selected={minutes === m} onClick={() => setMinutes(m)}>
                  {m} min
                </Choice>
              ))}
            </div>
          </section>
        )}
        {save.isError && (
          <p role="alert" className="rounded-2xl bg-destructive-soft px-5 py-3 text-destructive">
            {save.error.message}
          </p>
        )}
      </div>
      <footer className="flex items-center justify-between gap-4 border-t-2 pt-5">
        <Button variant="ghost" onClick={() => setQuestion(questions[at - 1]!)} disabled={at === 0}>
          <ArrowLeft /> Atrás
        </Button>
        <p className="text-muted-foreground">
          Pregunta {at + 1} de {questions.length}
        </p>
        <Button onClick={next} disabled={save.isPending || (question === 'domains' && chosen.length === 0)}>
          {question === 'time' ? 'Ver mi primera sesión' : 'Seguir'} <ArrowRight />
        </Button>
      </footer>
    </main>
  );
}

function Choice({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn('min-h-20 min-w-28 rounded-2xl border-2 px-6 font-display text-2xl font-semibold transition-colors', selected ? 'border-domain bg-domain text-domain-on' : 'hover:bg-muted')}
    >
      {children}
    </button>
  );
}
