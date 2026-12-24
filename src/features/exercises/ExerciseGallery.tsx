import { Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useExerciseFormats, useComposeRound } from '@/features/session/useLesson';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { selectedDomains } from '@/lib/domain/profile';
import { domainClass } from '@/lib/domainTheme';
import type { FormatStatus, Round } from '@/lib/ipc/lesson';
import { useCanSpeak } from '@/lib/speech';
import { cn } from '@/lib/utils';
import { FORMAT_INFO } from './formats';

interface Props {
  onStart: (round: Round, name: string) => void;
  onOpenPath: (domainId: string) => void;
}

/** Every exercise as a picture button: one press starts a round with the user's own cards. */
export function ExerciseGallery({ onStart, onOpenPath }: Props) {
  const formats = useExerciseFormats();
  const profile = useLearningProfile();
  const compose = useComposeRound();
  const canSpeak = useCanSpeak();
  if (formats.isPending || profile.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (formats.isError) return <p role="alert" className="text-destructive">{formats.error.message}</p>;
  // Chosen domains first, in the order of the profile.
  const order = profile.data ? selectedDomains(profile.data.data).map((c) => c.domainId) : [];
  const rank = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);
  const ids = [...new Set(formats.data.map((f) => f.domainId))].sort((a, b) => rank(a) - rank(b));
  const name = (id: string) => profile.data?.catalog.find((d) => d.id === id)?.name ?? id;
  const start = (f: FormatStatus, label: string) => compose.mutate({ format: f.key, domainId: f.domainId }, { onSuccess: (r) => onStart(r, label) });
  const noVoice = !canSpeak && formats.data.some((f) => f.audio);

  return (
    <div className="grid gap-10">
      <header>
        <h1 className="page-title">Elige un ejercicio</h1>
        <p className="mt-2 text-lg text-muted-foreground">Rondas cortas con tus propias tarjetas. Si una toca repasarla hoy, cuenta como repaso.</p>
      </header>
      {compose.isError && (
        <p role="alert" className="rounded-2xl bg-destructive-soft px-5 py-3 text-destructive">
          {compose.error.message}
        </p>
      )}
      {ids.map((id) => {
        const list = formats.data.filter((f) => f.domainId === id);
        const blocked = list.find((f) => !f.available);
        return (
          <section key={id} aria-label={name(id)} className={domainClass(id)}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-bold">{name(id)}</h2>
              {blocked && (
                <Button variant="outline" onClick={() => onOpenPath(id)}>
                  Añadir un tema de {name(id)}
                </Button>
              )}
            </div>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
              {list.map((f) => {
                const info = FORMAT_INFO[f.key];
                if (!info) return null;
                const silent = f.audio && !canSpeak;
                const ready = f.available && !silent;
                return (
                  <li key={f.key}>
                    <button
                      type="button"
                      disabled={!ready || compose.isPending}
                      onClick={() => start(f, info.name)}
                      className={cn('grid h-full w-full content-start gap-4 rounded-3xl bg-domain-soft p-5 text-left transition-colors', ready ? 'group hover:bg-domain hover:text-domain-on' : 'text-muted-foreground')}
                    >
                      <svg aria-hidden viewBox="0 0 240 84" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" className={cn('h-20 w-full', ready ? 'text-domain-text group-hover:text-domain-on' : 'opacity-40')}>
                        {info.picture}
                      </svg>
                      <span className="grid gap-1">
                        <span className="font-display text-lg leading-tight font-semibold">{info.name}</span>
                        <span className="text-[15px]">{silent && f.available ? 'Falta una voz inglesa en este equipo.' : f.available ? info.description : f.missing}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {noVoice && (
        <p className="flex items-start gap-3 rounded-2xl bg-muted px-5 py-4">
          <Volume2 aria-hidden className="mt-0.5 size-5 shrink-0" />
          Los ejercicios de oído usan las voces instaladas en el equipo y funcionan sin conexión. En Mac se añaden en Ajustes del Sistema, apartado Accesibilidad, en las opciones de voz. Al instalar una en inglés, aparecerán aquí.
        </p>
      )}
    </div>
  );
}
