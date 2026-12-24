import { ArrowLeft, ChevronRight, Dumbbell, Hourglass, Play } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { domainClass } from '@/lib/domainTheme';
import type { ReviewQueue } from '@/lib/ipc/review';
import { cn } from '@/lib/utils';
import { ReviewSession } from './ReviewSession';
import { SkillsPanel } from './SkillsPanel';
import { usePostpone, useReviewQueue } from './useReview';
import { useSkillQueue } from './useSkills';

type View = 'home' | 'running' | 'skills' | 'deferred';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** What the user must know about the queue, in a sentence. New questions waiting for their turn are not a backlog. */
export function queueNote(q: ReviewQueue): string {
  const news = q.items.filter((i) => i.isNew).length;
  const late = q.dueTotal - (q.items.length - news);
  if (late > 0) {
    const pace = q.catchUpDays !== null && q.catchUpDays > 1 ? ` Con tus límites te pondrías al día en unos ${q.catchUpDays} días.` : '';
    const paused = q.newPaused ? ' Mientras tanto no entran preguntas nuevas.' : '';
    return `${late === 1 ? '1 repaso vencido queda' : `${late} repasos vencidos quedan`} para otro día.${pace}${paused}`;
  }
  return news > 0 ? `${news === q.items.length ? 'Son' : `${news} son`} preguntas nuevas: entran poco a poco, hasta ${q.settings.newPerDay} al día.` : 'Todo lo que tocaba repasar cabe hoy.';
}

/** Daily review: one button to start. Skills, what was left for later and the limits are one press away. */
export function ReviewHome({ onOpenSettings, onOpenExercises }: { onOpenSettings?: () => void; onOpenExercises?: () => void } = {}) {
  const profile = useLearningProfile();
  const [domainId, setDomainId] = useState('');
  const [view, setView] = useState<View>('home');
  const queue = useReviewQueue(domainId || null);
  const skills = useSkillQueue(domainId || null);
  const domains = profile.data?.catalog ?? [];
  const home = () => setView('home');

  if (view === 'running' && queue.data) return <ReviewSession items={queue.data.items} onFinish={home} />;
  if (view === 'skills') {
    return (
      <SubView title="Habilidades" onBack={home}>
        <SkillsPanel domainId={domainId} />
      </SubView>
    );
  }
  if (view === 'deferred' && queue.data) {
    return (
      <SubView title="Lo que queda para otro día" onBack={home}>
        <Deferred queue={queue.data} onOpenSettings={onOpenSettings} />
      </SubView>
    );
  }
  return (
    <div className="grid gap-6">
      <div role="group" aria-label="Dominio" className="flex flex-wrap gap-2">
        {[{ id: '', name: 'Todos' }, ...domains].map((d) => (
          <Chip key={d.id} selected={domainId === d.id} onToggle={() => setDomainId(d.id)}>
            {d.name}
          </Chip>
        ))}
      </div>
      {queue.isPending && <p className="text-muted-foreground">Cargando…</p>}
      {queue.isError && (
        <p role="alert" className="text-destructive">
          {queue.error.message}
        </p>
      )}
      {queue.data && (
        <>
          <Today queue={queue.data} domainId={domainId} onStart={() => setView('running')} onOpenExercises={onOpenExercises} />
          <div className="grid gap-3 md:grid-cols-2">
            <Row
              icon={<Dumbbell aria-hidden />}
              title="Habilidades"
              detail={skills.data?.today.length ? `${plural(skills.data.today.length, 'práctica', 'prácticas')} para hoy` : 'Hablar, escribir y contar, con su propio ritmo'}
              onClick={() => setView('skills')}
            />
            <Row icon={<Hourglass aria-hidden />} title="Lo que queda para otro día" detail="Motivos, preguntas aplazadas y límites" onClick={() => setView('deferred')} />
          </div>
        </>
      )}
    </div>
  );
}

function SubView({ title, onBack, children }: { title: string; onBack: () => void; children: ReactNode }) {
  return (
    <div className="grid justify-items-start gap-5 *:w-full">
      <Button variant="ghost" className="w-auto" onClick={onBack}>
        <ArrowLeft /> Volver a repasar
      </Button>
      <h1 className="page-title">{title}</h1>
      {children}
    </div>
  );
}

function Row({ icon, title, detail, onClick }: { icon: ReactNode; title: string; detail: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-4 rounded-2xl bg-muted px-5 py-4 text-left hover:bg-border [&_svg]:size-6 [&_svg]:shrink-0">
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="block text-[15px] text-muted-foreground">{detail}</span>
      </span>
      <ChevronRight aria-hidden />
    </button>
  );
}

function Today({ queue: q, domainId, onStart, onOpenExercises }: { queue: ReviewQueue; domainId: string; onStart: () => void; onOpenExercises?: () => void }) {
  const postpone = usePostpone();
  const done = q.doneToday.reviews;
  const empty = q.items.length === 0;
  return (
    <section aria-label="Repaso de hoy" className={cn('grid justify-items-start gap-4 rounded-3xl bg-domain-soft p-8', domainClass(domainId))}>
      <h1 className="text-4xl leading-[1.05] font-bold tracking-tight">{empty ? 'Nada que repasar hoy' : `${plural(q.items.length, 'pregunta', 'preguntas')} para hoy`}</h1>
      <div className="grid max-w-[60ch] gap-1 text-lg">
        {!empty && <p>Intenta recordar antes de ver la respuesta.</p>}
        <p>{empty && q.dueTotal === 0 ? 'Vuelve mañana o sigue con un ejercicio.' : queueNote(q)}</p>
        {done > 0 && <p>Hoy ya has hecho {plural(done, 'pregunta', 'preguntas')}.</p>}
        {q.window.hasWindows && !q.window.inside && (
          <p>
            Estás fuera de tu ventana preferida
            {q.window.nextStart ? ` (la próxima empieza ${q.window.nextStart[0] === 0 ? 'hoy' : 'mañana'} a las ${q.window.nextStart[1]})` : ''}, pero puedes repasar igualmente.
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {!empty && (
          <Button size="lg" onClick={onStart}>
            <Play className="fill-current" /> Empezar repaso
          </Button>
        )}
        {empty && onOpenExercises && <Button onClick={onOpenExercises}>Hacer un ejercicio</Button>}
        {!empty && (
          <Button variant="ghost" className="hover:bg-background/60" disabled={postpone.isPending} onClick={() => postpone.mutate({ scope: 'today', days: 1, ...(domainId ? { domainId } : {}) })}>
            Dejarlo para mañana
          </Button>
        )}
      </div>
      {postpone.isSuccess && <p className="text-[15px]">Aplazadas {postpone.data.postponed}. Aplazar no cuenta como repasar.</p>}
      {postpone.isError && (
        <p role="alert" className="text-destructive">
          {postpone.error.message}
        </p>
      )}
    </section>
  );
}

function Deferred({ queue: q, onOpenSettings }: { queue: ReviewQueue; onOpenSettings?: () => void }) {
  const postpone = usePostpone();
  return (
    <div className="space-y-4">
      <Card className="space-y-2">
        <h2 className="text-lg font-semibold">Por los límites del día</h2>
        {q.deferredCounts.length === 0 && <p className="text-muted-foreground">Nada: todo lo pendiente cabe hoy.</p>}
        <ul className="space-y-1">
          {q.deferredCounts.map((c) => (
            <li key={c.reason}>
              <strong>{c.count}</strong> {c.label}
            </li>
          ))}
        </ul>
        {onOpenSettings && (
          <Button variant="outline" size="sm" onClick={onOpenSettings}>
            Cambiar límites
          </Button>
        )}
        {q.deferred.length > 0 && (
          <details>
            <summary className="cursor-pointer underline">Ver preguntas</summary>
            <ul className="mt-2 space-y-1 text-sm">
              {q.deferred.map((d) => (
                <li key={d.promptId} className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {d.itemTitle}: {d.prompt}
                    <span className="ml-2 text-muted-foreground">{d.reasonLabel}</span>
                  </span>
                  <Button size="sm" variant="ghost" disabled={postpone.isPending} onClick={() => postpone.mutate({ scope: 'prompt', id: d.promptId, days: 1 })}>
                    Aplazar a mañana
                  </Button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </Card>
      <Card className="space-y-2">
        <h2 className="text-lg font-semibold">Aplazadas por ti</h2>
        {q.postponed.length === 0 && <p className="text-muted-foreground">No hay preguntas aplazadas.</p>}
        <ul className="space-y-1 text-sm">
          {q.postponed.map((p) => (
            <li key={p.promptId}>
              {p.itemTitle}: {p.prompt} <span className="text-muted-foreground">hasta {p.until.slice(0, 10)}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
