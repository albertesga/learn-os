import { ArrowLeft, Check, ChevronDown, Play, Plus } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Scene } from '@/components/scenes/Scene';
import { Button } from '@/components/ui/button';
import type { Watching } from '@/features/documentaries/DocumentaryList';
import { TopicDocumentaries } from '@/features/documentaries/TopicDocumentaries';
import { useStartLesson, useToday } from '@/features/session/useLesson';
import { StarterPathHome } from '@/features/starter/StarterPathHome';
import { useModuleCards, useStarterPath } from '@/features/starter/useStarter';
import { domainClass } from '@/lib/domainTheme';
import { addPathModule, type LessonRun } from '@/lib/ipc/lesson';
import type { DomainPath, ModuleStatus } from '@/lib/ipc/starterPack';
import { useCanSpeak } from '@/lib/speech';
import { cn } from '@/lib/utils';
import { roadPath, stopCell } from './road';
import { groupSummary, shortTitle, STATE_LABELS, topicGroups, topicState, type TopicGroup } from './topic';

interface Props {
  initialDomainId?: string;
  /** Opens this topic instead of the whole path. */
  initialModuleKey?: string;
  onStart: (run: LessonRun) => void;
  onWatch: (w: Watching) => void;
}

type View = { kind: 'path' } | { kind: 'topic'; key: string } | { kind: 'import' };
const COLS = 4;
const ROW = 184;
const DOT_CENTRE = 48;

/** The path of each domain, topic by topic. Any topic can be opened: the order is a suggestion. */
export function PathHome({ initialDomainId, initialModuleKey, onStart, onWatch }: Props) {
  const path = useStarterPath();
  const today = useToday();
  const [chosen, setChosen] = useState<string | null>(initialDomainId ?? null);
  const [view, setView] = useState<View>(initialModuleKey ? { kind: 'topic', key: initialModuleKey } : { kind: 'path' });
  if (path.isPending) return <p className="p-10 text-muted-foreground">Cargando…</p>;
  if (path.isError) return <p role="alert" className="p-10 text-destructive">{path.error.message}</p>;
  // The domains of the profile first, in its order; then the rest of the pack.
  const mine = today.data?.domains.map((d) => d.domainId) ?? [];
  const rank = (id: string) => (mine.includes(id) ? mine.indexOf(id) : mine.length);
  const domains = [...path.data.domains].sort((a, b) => rank(a.domainId) - rank(b.domainId));
  const current = domains.find((d) => d.domainId === (chosen ?? today.data?.suggestedDomainId)) ?? domains[0];
  if (!current) return <p className="p-10">La ruta de temas no está disponible.</p>;
  const topic = view.kind === 'topic' ? current.modules.find((m) => m.key === view.key) : undefined;

  if (view.kind === 'import') {
    return (
      <div className="mx-auto grid max-w-6xl justify-items-start gap-5 px-10 py-8 *:w-full">
        <Button variant="ghost" className="w-auto" onClick={() => setView({ kind: 'path' })}>
          <ArrowLeft /> Volver al camino
        </Button>
        <StarterPathHome initialDomainId={current.domainId} />
      </div>
    );
  }
  if (topic) {
    return <Topic key={topic.key} path={current} module={topic} minutes={today.data?.defaultMinutes ?? 12} onBack={() => setView({ kind: 'path' })} onStart={onStart} onWatch={onWatch} />;
  }
  const remembered = current.modules.reduce((n, m) => n + m.remembered, 0);
  const total = current.modules.reduce((n, m) => n + m.cardCount, 0);
  const next = current.modules.find((m) => m.key === current.next?.key);
  return (
    <div className={domainClass(current.domainId)}>
      <header className="relative flex min-h-64 items-center overflow-hidden bg-domain text-domain-on">
        <Scene domainId={current.domainId} />
        <div className="relative mx-auto w-full max-w-6xl px-10 py-8"><div className="grid max-w-[min(34rem,52%)] justify-items-start gap-3">
          <h1 className="text-4xl leading-[1.05] font-bold tracking-tight">Camino de {current.name.toLowerCase()}</h1>
          <p className="text-lg">
            {remembered === 0 ? `${total} tarjetas en ${current.modules.length} temas.` : `Has recordado sin mirar ${remembered} de ${total} tarjetas.`} Puedes entrar en cualquier tema.
          </p>
          {next && current.next ? (
            <div className="grid justify-items-start gap-2">
              <Button onClick={() => setView({ kind: 'topic', key: next.key })} className="h-auto min-h-11 bg-background py-2 text-left text-foreground hover:bg-background/90">
                Siguiente: {shortTitle(next)}
              </Button>
              <p className="text-[15px]">{current.next.reason}</p>
            </div>
          ) : (
            <p className="font-semibold">Has pasado por todos los temas de este camino.</p>
          )}
        </div></div>
      </header>
      <div className="mx-auto max-w-6xl px-10 py-8">
        <div role="group" aria-label="Dominios" className="flex flex-wrap gap-2">
          {domains.map((d) => (
            <button
              key={d.domainId}
              type="button"
              aria-pressed={d.domainId === current.domainId}
              onClick={() => setChosen(d.domainId)}
              className={cn('min-h-11 rounded-xl px-5 text-[15px] font-semibold', d.domainId === current.domainId ? 'bg-domain text-domain-on' : 'bg-muted hover:bg-border')}
            >
              {d.name}
            </button>
          ))}
        </div>
        <Blocks key={current.domainId} groups={topicGroups(current)} nextKey={current.next?.key} onOpen={(key) => setView({ kind: 'topic', key })} />
        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t-2 pt-6">
          <p className="text-muted-foreground">¿Prefieres añadir muchas tarjetas a la vez y decidir una a una?</p>
          <Button variant="outline" onClick={() => setView({ kind: 'import' })}>
            Importar con detalle
          </Button>
        </div>
      </div>
    </div>
  );
}

/** The path in blocks. Only the one with the suggested topic starts open, so the screen shows where the user is. */
function Blocks({ groups, nextKey, onOpen }: { groups: TopicGroup[]; nextKey?: string; onOpen: (key: string) => void }) {
  const at = Math.max(0, groups.findIndex((g) => g.topics.some((t) => t.module.key === nextKey)));
  const [open, setOpen] = useState<Set<number>>(() => new Set([at]));
  const toggle = (i: number) =>
    setOpen((was) => {
      const next = new Set(was);
      if (!next.delete(i)) next.add(i);
      return next;
    });
  return (
    <div className="mt-8 grid gap-3">
      {groups.map((g, i) =>
        g.era === null ? (
          <section key={i} aria-label="Temas">
            <Road topics={g.topics} nextKey={nextKey} onOpen={onOpen} />
          </section>
        ) : (
          <Block key={g.era} group={{ ...g, era: g.era }} number={i + 1} here={i === at && nextKey !== undefined} open={open.has(i)} onToggle={() => toggle(i)}>
            <Road topics={g.topics} nextKey={nextKey} onOpen={onOpen} />
          </Block>
        ),
      )}
    </div>
  );
}

function Block({ group, number, here, open, onToggle, children }: { group: TopicGroup & { era: string }; number: number; here: boolean; open: boolean; onToggle: () => void; children: ReactNode }) {
  const sum = groupSummary(group);
  const complete = sum.done === group.topics.length;
  return (
    <section aria-label={group.era} className={cn('rounded-3xl', open ? 'border-2' : 'bg-domain-soft')}>
      <h2>
        <button type="button" aria-expanded={open} onClick={onToggle} className="flex w-full items-center gap-5 rounded-3xl px-6 py-4 text-left">
          <span aria-hidden className={cn('grid size-12 shrink-0 place-items-center rounded-full font-display text-xl font-bold', complete || here ? 'bg-domain text-domain-on' : 'bg-background text-domain-text')}>
            {complete ? <Check className="size-6" strokeWidth={3} /> : number}
          </span>
          <span className="grid min-w-0 flex-1 gap-0.5">
            <span className="font-display text-xl leading-tight font-bold">{group.era}</span>
            <span className="text-[15px]">
              {group.topics.length} {group.topics.length === 1 ? 'tema' : 'temas'}
              {sum.level && `, nivel orientativo ${sum.level}`}
              {here && ', vas por aquí'}
            </span>
          </span>
          <span className="hidden w-52 shrink-0 gap-1.5 text-right text-sm sm:grid">
            <span>
              {sum.remembered} de {sum.total} recordadas
            </span>
            <span aria-hidden className={cn('h-2.5 overflow-hidden rounded-full', open ? 'bg-domain-soft' : 'bg-background')}>
              <span className="block h-full rounded-full bg-domain" style={{ width: `${sum.total ? (sum.remembered / sum.total) * 100 : 0}%` }} />
            </span>
          </span>
          <ChevronDown aria-hidden className={cn('size-6 shrink-0 transition-transform', open && 'rotate-180')} />
        </button>
      </h2>
      {open && <div className="px-4 pt-4 pb-2">{children}</div>}
    </section>
  );
}

function Road({ topics, nextKey, onOpen }: { topics: TopicGroup['topics']; nextKey?: string; onOpen: (key: string) => void }) {
  const rows = Math.ceil(topics.length / COLS);
  return (
    <div className="relative" style={{ height: rows * ROW }}>
      <svg aria-hidden viewBox={`0 0 100 ${rows * ROW}`} preserveAspectRatio="none" className="absolute inset-0 size-full">
        <path d={roadPath(topics.length, COLS, ROW, DOT_CENTRE)} fill="none" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="stroke-domain-soft" />
      </svg>
      <ol className="relative grid h-full grid-cols-4" style={{ gridAutoRows: ROW }}>
        {topics.map(({ module: m, title }, i) => {
          const cell = stopCell(i, COLS);
          return (
            <li key={m.key} style={{ gridRow: cell.row + 1, gridColumn: cell.col + 1 }}>
              <Stop module={m} title={title} next={m.key === nextKey} onOpen={() => onOpen(m.key)} />
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Stop({ module: m, title, next, onOpen }: { module: ModuleStatus; title: string; next: boolean; onOpen: () => void }) {
  const state = topicState(m);
  const r = 44;
  const length = 2 * Math.PI * r;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-current={next ? 'step' : undefined}
      aria-label={`${title}, ${STATE_LABELS[state]}, ${m.remembered} de ${m.cardCount} recordadas${next ? ', siguiente recomendado' : ''}`}
      className="group mx-auto grid w-full max-w-52 justify-items-center gap-2 rounded-2xl px-1 text-center"
    >
      <span
        className={cn(
          'relative grid size-24 place-items-center rounded-full font-display text-3xl font-bold transition-transform group-hover:scale-105',
          state === 'done' || next ? 'bg-domain text-domain-on' : 'bg-background text-domain-text',
        )}
      >
        <svg aria-hidden viewBox="0 0 96 96" className="absolute inset-0 -rotate-90">
          <circle cx="48" cy="48" r={r} fill="none" strokeWidth="8" className="stroke-domain-soft" />
          {m.remembered > 0 && (
            <circle cx="48" cy="48" r={r} fill="none" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(length * Math.min(m.remembered, m.cardCount)) / m.cardCount} ${length}`} className={next ? 'stroke-domain-text' : 'stroke-domain'} />
          )}
        </svg>
        {state === 'done' ? <Check className="size-9" strokeWidth={3} /> : next ? <Play className="size-8 fill-current" /> : m.order}
      </span>
      <span className="grid gap-0.5">
        <span className="line-clamp-2 leading-tight font-semibold">{title}</span>
        <span className="text-sm text-muted-foreground">{state === 'todo' ? `${m.cardCount} tarjetas` : `${m.remembered} de ${m.cardCount}`}</span>
      </span>
    </button>
  );
}

interface TopicProps extends Pick<Props, 'onStart' | 'onWatch'> {
  path: DomainPath;
  module: ModuleStatus;
  minutes: number;
  onBack: () => void;
}

function Topic({ path, module: m, minutes, onBack, onStart, onWatch }: TopicProps) {
  const qc = useQueryClient();
  const canSpeak = useCanSpeak();
  const cards = useModuleCards(path.domainId, m.key);
  const start = useStartLesson();
  const add = useMutation({ mutationFn: () => addPathModule(path.domainId, m.key), onSuccess: () => void qc.invalidateQueries() });
  const title = shortTitle(m);
  const error = start.error ?? add.error;
  return (
    <div className={domainClass(path.domainId)}>
      <header className="relative flex min-h-72 items-center overflow-hidden bg-domain text-domain-on">
        <Scene domainId={path.domainId} />
        <div className="relative mx-auto w-full max-w-6xl px-10 py-8"><div className="grid max-w-[min(34rem,52%)] justify-items-start gap-4">
          <button type="button" onClick={onBack} className="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 font-semibold hover:underline">
            <ArrowLeft aria-hidden className="size-5" /> Camino de {path.name.toLowerCase()}
          </button>
          <h1 className="text-4xl leading-[1.05] font-bold tracking-tight">{title}</h1>
          <p className="text-lg">{m.description}</p>
          <Button
            size="lg"
            disabled={start.isPending}
            onClick={() => start.mutate({ domainId: path.domainId, moduleKey: m.key, minutes, audio: canSpeak }, { onSuccess: onStart })}
            className="bg-background text-foreground hover:bg-background/90"
          >
            <Play className="fill-current" /> {start.isPending ? 'Preparando…' : `Empezar, ${minutes} min`}
          </Button>
        </div></div>
      </header>
      <div className="mx-auto grid max-w-6xl gap-6 px-10 py-8">
        {error && (
          <p role="alert" className="rounded-2xl bg-destructive-soft px-5 py-3 text-destructive">
            {error.message}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted-foreground">
            {m.imported ? `Has recordado sin mirar ${m.remembered} de ${m.cardCount}.` : `Al empezar se añaden sus ${m.cardCount} tarjetas a tu biblioteca.`}
            {m.level && ` Nivel orientativo ${m.level}.`}
            {m.affinity.length > 0 && ` Encaja con tu perfil: ${m.affinity.map((a) => a.label).join(', ')}.`}
          </p>
          {!m.imported && (
            <Button variant="outline" onClick={() => add.mutate()} disabled={add.isPending}>
              <Plus /> Solo añadir las tarjetas
            </Button>
          )}
        </div>
        <TopicDocumentaries moduleKey={m.key} onWatch={onWatch} />
        <h2 className="text-2xl font-bold">Lo que vas a aprender</h2>
        {cards.isPending && <p className="text-muted-foreground">Cargando…</p>}
        {cards.isError && <p role="alert" className="text-destructive">{cards.error.message}</p>}
        <ul className="grid gap-3 md:grid-cols-2">
          {cards.data?.map((c) => (
            <li key={c.uid} className="rounded-2xl bg-domain-soft p-5">
              <p className="font-display text-lg font-semibold text-domain-text">{c.title}</p>
              <p className="mt-1">{c.definition}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
