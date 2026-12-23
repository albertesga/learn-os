import { Eye, Mic, PencilLine, Play, Shuffle } from 'lucide-react';
import { useState } from 'react';
import { DomainTile } from '@/components/DomainTile';
import { Scene } from '@/components/scenes/Scene';
import { Button } from '@/components/ui/button';
import { GoalRing } from '@/features/goals/GoalRing';
import { useGoals } from '@/features/goals/useGoals';
import { Recommendations } from '@/features/planner/Recommendations';
import { TodayPlan } from '@/features/planner/TodayPlan';
import { useStartLesson, useToday } from '@/features/session/useLesson';
import { domainClass, sceneOf } from '@/lib/domainTheme';
import { IpcError } from '@/lib/ipc/core';
import type { DomainToday, LessonRun, Today } from '@/lib/ipc/lesson';
import type { Recommendation } from '@/lib/ipc/planning';
import { useCanSpeak } from '@/lib/speech';
import { cn } from '@/lib/utils';

interface Props {
  onStart: (run: LessonRun) => void;
  onOpenGoals: () => void;
  onOpenPath: (domainId: string) => void;
  /** Opens the custom session that is blocking a new one. */
  onOpenFocus: () => void;
  onOpenProfile: () => void;
  onOpenRecommendation: (r: Recommendation) => void;
}

const RECOGNISE: Record<string, string> = { english: 'Empareja y escucha', history: 'Siglos y pistas', rhetoric: 'Caza el recurso', humor: '¿Qué técnica es?', custom: 'Empareja y elige' };
const USE: Record<string, string> = { english: 'Dos frases tuyas', history: 'Una línea del tiempo', rhetoric: 'Un minuto hablando', humor: 'Tres remates tuyos', custom: 'Dos ejemplos tuyos' };

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function contents(d: DomainToday, minutes: number, newPaused: boolean): string {
  const size = d.sizes.find((s) => s.minutes === minutes);
  if (!size) return '';
  const parts = [
    size.newCards > 0 && plural(size.newCards, 'tarjeta nueva', 'tarjetas nuevas'),
    size.reviews > 0 && plural(size.reviews, 'repaso', 'repasos'),
  ].filter(Boolean);
  if (parts.length === 0 && d.known === 0) {
    if (d.cards === 0 && d.moduleTitle === null) return 'Este dominio aún no tiene tarjetas. Captura algo o crea la primera en Biblioteca.';
    return newPaused ? 'Hoy no hay repasos de este dominio.' : 'Ya has llegado al máximo de preguntas nuevas de hoy: este tema te espera mañana.';
  }
  if (parts.length === 0) return 'Lo de hoy ya está hecho. Si sigues, será práctica y no cambiará tus repasos.';
  return `${parts.join(' y ')}.`;
}

/** Today: one suggested session, one button. Everything else is a choice below it. */
export function TodayHome({ onStart, onOpenGoals, onOpenPath, onOpenFocus, onOpenProfile, onOpenRecommendation }: Props) {
  const today = useToday();
  if (today.isPending) return <p className="p-10 text-muted-foreground">Cargando…</p>;
  if (today.isError) return <p role="alert" className="p-10 text-destructive">{today.error.message}</p>;
  const { domains, suggestedDomainId } = today.data;
  const first = domains.find((d) => d.domainId === suggestedDomainId) ?? domains[0];
  if (!first) {
    return (
      <div className="grid justify-items-start gap-4 p-10">
        <h1 className="page-title">Elige qué quieres aprender</h1>
        <p>Tu perfil no tiene ningún dominio seleccionado.</p>
        <Button onClick={onOpenProfile}>Abrir mi perfil</Button>
      </div>
    );
  }
  return (
    <>
      <Suggested today={today.data} suggested={first} onStart={onStart} onOpenPath={onOpenPath} onOpenFocus={onOpenFocus} />
      <div className="mx-auto grid max-w-6xl gap-12 px-10 pb-16">
        <Goals onOpen={onOpenGoals} domains={domains} />
        <details className="group rounded-3xl border-2 px-6 py-4">
          <summary className="font-display text-lg font-semibold">Ver plan completo</summary>
          <div className="mt-4 grid gap-6">
            <TodayPlan />
            <Recommendations onOpen={onOpenRecommendation} />
          </div>
        </details>
      </div>
    </>
  );
}

function Suggested({ today, suggested, onStart, onOpenPath, onOpenFocus }: { today: Today; suggested: DomainToday } & Pick<Props, 'onStart' | 'onOpenPath' | 'onOpenFocus'>) {
  const [domainId, setDomainId] = useState(suggested.domainId);
  const [minutes, setMinutes] = useState(today.status === 'rest' ? Math.min(...suggested.sizes.map((s) => s.minutes)) : today.defaultMinutes);
  const canSpeak = useCanSpeak();
  const start = useStartLesson();
  const d = today.domains.find((x) => x.domainId === domainId) ?? suggested;
  const rest = today.status === 'rest';
  const isSuggested = d.domainId === suggested.domainId;
  const name = d.name.toLowerCase();
  const size = d.sizes.find((s) => s.minutes === minutes);
  const done = size?.newCards === 0 && size.reviews === 0;
  // Nothing due, nothing new allowed and nothing studied yet to practise with.
  const nothing = done && d.known === 0;
  const scene = sceneOf(d.domainId);
  const begin = () => start.mutate({ domainId: d.domainId, minutes, audio: canSpeak }, { onSuccess: onStart });
  const steps = [
    { icon: Eye, name: 'Conoce', text: size?.newCards ? plural(size.newCards, 'tarjeta nueva', 'tarjetas nuevas') : 'Hoy, nada nuevo' },
    { icon: Shuffle, name: 'Reconoce', text: RECOGNISE[scene] },
    { icon: PencilLine, name: 'Recuerda', text: 'Responde sin mirar' },
    { icon: Mic, name: 'Usa', text: USE[scene] },
  ];
  return (
    <div className={domainClass(d.domainId)}>
      <header className="relative flex min-h-[min(56vh,480px)] items-center overflow-hidden bg-domain text-domain-on">
        <Scene domainId={d.domainId} />
        <div className="relative mx-auto w-full max-w-6xl px-10 py-10">
          <div className="grid max-w-[min(36rem,56%)] justify-items-start gap-5">
          <h1 className="text-5xl leading-[1.05] font-bold tracking-tight">{rest ? 'Hoy descansas' : isSuggested ? `Hoy toca ${name}` : `Hoy, ${name}`}</h1>
          <div className="grid gap-1 text-lg leading-snug">
            {d.moduleTitle && <p className="font-semibold">{d.moduleTitle}</p>}
            <p>
              {contents(d, minutes, today.newPaused)}
              {d.addsCards > 0 && ` Al empezar se añaden sus ${d.addsCards} tarjetas a tu biblioteca.`}
            </p>
            {rest ? <p>{today.reason || 'Es tu día libre.'}</p> : isSuggested && !done && today.reason && <p className="text-base opacity-90">{today.reason}</p>}
            {today.newPaused && <p className="text-base opacity-90">Sin tarjetas nuevas hasta ponerte al día con los repasos.</p>}
          </div>
          <div role="group" aria-label="Duración" className="flex flex-wrap gap-2">
            {d.sizes.map((s) => (
              <button
                key={s.minutes}
                type="button"
                aria-pressed={s.minutes === minutes}
                onClick={() => setMinutes(s.minutes)}
                className={cn(
                  'min-h-11 rounded-xl border-2 px-4 font-semibold transition-colors',
                  s.minutes === minutes ? 'border-domain-on bg-domain-on text-domain' : 'border-domain-on/50 hover:border-domain-on',
                )}
              >
                {s.minutes} min
              </button>
            ))}
          </div>
          <Button
            size={rest ? 'default' : 'lg'}
            onClick={begin}
            disabled={start.isPending || nothing}
            className={cn('bg-domain-on hover:bg-domain-on/90', scene === 'humor' ? 'text-white' : 'text-[#171c33]')}
          >
            <Play className="fill-current" /> {start.isPending ? 'Preparando…' : rest ? 'Hacer una sesión corta' : 'Empezar sesión'}
          </Button>
          {start.isError && (
            <div role="alert" className="grid justify-items-start gap-2 rounded-2xl bg-background px-4 py-3 text-foreground">
              <p>{start.error.message}</p>
              {start.error instanceof IpcError && start.error.kind === 'conflict' && (
                <Button size="sm" variant="outline" onClick={onOpenFocus}>
                  Ir a esa sesión
                </Button>
              )}
            </div>
          )}
          {today.spentMinutes > 0 && <p className="text-base">Hoy llevas {plural(today.spentMinutes, 'minuto', 'minutos')}.</p>}
          </div>
        </div>
      </header>
      <ol className="grid grid-cols-4 border-b-2" aria-label="Pasos de la sesión">
        {steps.map(({ icon: Icon, name: n, text }) => (
          <li key={n} className="flex items-center gap-3 border-r-2 px-6 py-5 last:border-r-0">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-domain-soft text-domain-text">
              <Icon aria-hidden className="size-6" />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-lg leading-tight font-semibold">{n}</span>
              <span className="block text-sm text-muted-foreground">{text}</span>
            </span>
          </li>
        ))}
      </ol>
      <div className="mx-auto max-w-6xl px-10 py-10">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold">{today.domains.length > 1 ? '¿Prefieres otra cosa hoy?' : 'Tu camino'}</h2>
          <Button variant="outline" onClick={() => onOpenPath(d.domainId)}>
            Elegir un tema
          </Button>
        </div>
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-4">
          {today.domains
            .filter((x) => x.domainId !== d.domainId)
            .map((x) => (
              <li key={x.domainId}>
                <DomainTile domainId={x.domainId} name={x.name} detail={x.moduleTitle?.split(' · ').at(-1) ?? plural(x.cards, 'tarjeta', 'tarjetas')} label={`Cambiar a ${x.name}`} onClick={() => setDomainId(x.domainId)} />
              </li>
            ))}
        </ul>
      </div>
    </div>
  );
}

function Goals({ onOpen, domains }: { onOpen: () => void; domains: DomainToday[] }) {
  const goals = useGoals();
  if (!goals.data) return null;
  const active = goals.data.filter((g) => g.status === 'active').slice(0, 3);
  return (
    <section aria-label="Tus objetivos">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">Tus objetivos</h2>
        <Button variant="outline" onClick={onOpen}>
          {active.length > 0 ? 'Ver todos' : 'Elegir un objetivo'}
        </Button>
      </div>
      {active.length === 0 ? (
        <p className="text-muted-foreground">Aún no tienes ninguno. Hay plantillas listas para añadir con una pulsación.</p>
      ) : (
        <ul className="grid gap-6 lg:grid-cols-3">
          {active.map((g) => (
            <li key={g.id}>
              <GoalRing goal={g} domainName={domains.find((d) => d.domainId === g.domainId)?.name ?? g.domainId} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
