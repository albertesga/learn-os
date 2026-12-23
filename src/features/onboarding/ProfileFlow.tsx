import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useState, type ComponentType } from 'react';
import { Button } from '@/components/ui/button';
import { checkStep, STEP, STEPS } from '@/lib/domain/profile';
import { IpcError } from '@/lib/ipc/core';
import type { LearningProfile, ProfileData } from '@/lib/ipc/profile';
import { cn } from '@/lib/utils';
import { BudgetStep } from './steps/BudgetStep';
import { DomainConfigStep } from './steps/DomainConfigStep';
import { DomainsStep } from './steps/DomainsStep';
import { FormatsStep } from './steps/FormatsStep';
import { ProfileStep } from './steps/ProfileStep';
import { Summary } from './Summary';
import type { StepProps } from './types';
import { useLearningProfile, useSaveProfile } from './useProfile';

const STEP_COMPONENTS: Record<number, ComponentType<StepProps>> = {
  [STEP.profile]: ProfileStep,
  [STEP.domains]: DomainsStep,
  [STEP.domainConfig]: DomainConfigStep,
  [STEP.formats]: FormatsStep,
  [STEP.budget]: BudgetStep,
};

export function ProfileFlow() {
  const query = useLearningProfile();
  if (query.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (query.isError) {
    return (
      <p role="alert" className="text-destructive">
        No se pudo cargar el perfil: {query.error.message}
      </p>
    );
  }
  return <Flow profile={query.data} />;
}

function Flow({ profile }: { profile: LearningProfile }) {
  const save = useSaveProfile();
  const completed = profile.onboardingCompletedAt !== null;
  const [draft, setDraft] = useState<ProfileData>(profile.data);
  const [step, setStep] = useState(completed ? STEP.summary : Math.min(profile.onboardingStep + 1, STEP.summary));
  // In edit mode (after onboarding), a section is edited alone and saved back to the summary.
  const [editing, setEditing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverIssues, setServerIssues] = useState<string[]>([]);
  const [notices, setNotices] = useState<string[]>([]);

  const persist = async (completedStep: number, complete: boolean): Promise<boolean> => {
    setServerIssues([]);
    try {
      const res = await save.mutateAsync({ data: draft, completedStep, complete });
      setDraft(res.profile.data);
      setNotices([...new Set(res.warnings.map((w) => w.message))]);
      return true;
    } catch (err) {
      if (err instanceof IpcError && err.issues.length > 0) {
        setErrors(Object.fromEntries(err.issues.map((i) => [i.path, i.message])));
        setServerIssues(err.issues.map((i) => i.message));
      } else {
        setServerIssues([err instanceof Error ? err.message : 'Error al guardar']);
      }
      return false;
    }
  };

  const validate = () => {
    const check = checkStep(step, draft);
    setErrors(check.errors);
    return Object.keys(check.errors).length === 0;
  };

  const next = async () => {
    if (!validate()) return;
    const completedStep = Math.max(profile.onboardingStep, step);
    if (await persist(completedStep, completed)) setStep(Math.min(step + 1, STEP.summary));
  };

  const finish = async () => {
    if (await persist(STEP.summary, true)) setEditing(false);
  };

  const saveSection = async () => {
    if (!validate()) return;
    if (await persist(STEP.summary, true)) {
      setEditing(false);
      setStep(STEP.summary);
    }
  };

  const edit = (target: number) => {
    setErrors({});
    setServerIssues([]);
    setEditing(completed);
    setStep(target);
  };

  const cancelEdit = () => {
    setDraft(profile.data);
    setErrors({});
    setEditing(false);
    setStep(STEP.summary);
  };

  const StepComponent = STEP_COMPONENTS[step];
  const title = STEPS.find((s) => s.id === step)?.title;
  const nickname = profile.data.profile.nickname;

  return (
    <div className="space-y-6">
      {!completed ? (
        <ol className="flex flex-wrap gap-2" aria-label="Pasos del onboarding">
          {STEPS.map((s) => (
            <li
              key={s.id}
              aria-current={s.id === step ? 'step' : undefined}
              className={cn(
                'rounded-full px-3 py-1 text-xs',
                s.id === step ? 'bg-primary text-primary-foreground' : s.id <= profile.onboardingStep ? 'bg-accent' : 'bg-muted',
              )}
            >
              {s.id}. {s.title}
            </li>
          ))}
        </ol>
      ) : null}

      <h1 className="page-title">
        {completed && step === STEP.summary ? `Tu perfil de aprendizaje${nickname ? `, ${nickname}` : ''}` : title}
      </h1>

      {serverIssues.length > 0 && (
        <ul role="alert" className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          {serverIssues.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
      {step === STEP.domainConfig &&
        [...new Set(checkStep(step, draft).warnings)].map((w) => (
          <p key={w} role="status" className="text-sm text-warning-foreground">
            {w}
          </p>
        ))}
      {notices.length > 0 && (
        <ul role="status" className="rounded-md border border-warning/40 p-3 text-sm text-warning-foreground">
          {notices.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}

      {StepComponent ? (
        <StepComponent data={draft} catalog={profile.catalog} onChange={setDraft} errors={errors} />
      ) : (
        <Summary data={draft} catalog={profile.catalog} onEdit={edit} />
      )}

      <div className="flex justify-between border-t pt-4">
        {editing ? (
          <>
            <Button variant="outline" onClick={cancelEdit}>
              Cancelar
            </Button>
            <Button onClick={saveSection} disabled={save.isPending}>
              <Check /> Guardar
            </Button>
          </>
        ) : step === STEP.summary ? (
          completed ? null : (
            <>
              <Button variant="outline" onClick={() => setStep(STEP.budget)}>
                <ArrowLeft /> Atrás
              </Button>
              <Button variant="accent" onClick={finish} disabled={save.isPending}>
                <Check /> Terminar
              </Button>
            </>
          )
        ) : (
          <>
            <Button variant="outline" onClick={() => setStep(step - 1)} disabled={step === STEP.profile}>
              <ArrowLeft /> Atrás
            </Button>
            <Button onClick={next} disabled={save.isPending}>
              Siguiente <ArrowRight />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
