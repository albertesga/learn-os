import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/field';
import { AreaTiles } from '@/features/knowledge/AreaTiles';
import { useLibraryAreas } from '@/features/knowledge/useOrganization';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { GOAL_STATUS_LABELS, MEASURE_LABELS, PRIORITY_LABELS, type Goal, type GoalStatus, type GoalTemplate } from '@/lib/ipc/goals';
import { GoalForm } from './GoalForm';
import { GoalRing } from './GoalRing';
import { TemplateGallery } from './TemplateGallery';
import { WeekBars } from './WeekBars';
import { useAddCheck, useGoalHistory, useGoals, useGoalStatus, useMilestoneDone, useVoidCheck } from './useGoals';

function deadlineText(g: Goal): string | null {
  switch (g.deadline.state) {
    case 'pace':
      return `Para llegar a la fecha (${g.deadlineOn}) hacen falta unas ${g.deadline.perWeek.toLocaleString('es')} ${g.unit || 'unidades'} por semana. Es solo orientativo.`;
    case 'passed':
      return `La fecha límite (${g.deadlineOn}) ya pasó. Puedes ampliarla, dar el objetivo por logrado o abandonarlo.`;
    default:
      return null;
  }
}

interface Props {
  /** Opens the detail of a domain. */
  onOpenDomain?: (domainId: string) => void;
}

/** Summary of the progress: the week, each area and the goals. Everything is measured on its own: there is no overall score. */
export function GoalsHome({ onOpenDomain }: Props) {
  const profile = useLearningProfile();
  const goals = useGoals();
  const [editing, setEditing] = useState<Goal | 'new' | GoalTemplate | null>(null);
  const [closed, setClosed] = useState(false);
  const domains = profile.data?.catalog ?? [];

  if (profile.isPending || goals.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (goals.isError) return <p role="alert" className="text-destructive">{goals.error.message}</p>;
  const name = (id: string) => domains.find((d) => d.id === id)?.name ?? id;
  const current = goals.data.filter((g) => g.status === 'active' || g.status === 'paused');
  const past = goals.data.filter((g) => g.status === 'achieved' || g.status === 'abandoned');
  const isTemplate = (x: Goal | GoalTemplate): x is GoalTemplate => 'key' in x;

  if (editing) {
    const template = editing !== 'new' && isTemplate(editing) ? editing : undefined;
    const goal = editing !== 'new' && !isTemplate(editing) ? editing : null;
    return <GoalForm goal={goal} template={template} domains={domains} defaultDomain={domains[0]?.id ?? 'english'} onDone={() => setEditing(null)} />;
  }
  return (
    <div className="grid gap-12">
      <WeekBars domains={domains} />
      {onOpenDomain && <Areas onOpen={onOpenDomain} />}
      <section aria-label="Tus objetivos" className="grid gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold">Tus objetivos</h2>
          <Button variant="outline" onClick={() => setEditing('new')}>Crear uno a medida</Button>
        </div>
        {current.length === 0 && <p className="text-muted-foreground">Aún no tienes ninguno. Añade uno de los de abajo con una pulsación.</p>}
        <ul className="grid gap-4 lg:grid-cols-2">
          {current.map((g) => (
            <GoalCard key={g.id} goal={g} domainName={name(g.domainId)} onEdit={() => setEditing(g)} />
          ))}
        </ul>
        {past.length > 0 && (
          <div>
            <Button variant="ghost" size="sm" aria-expanded={closed} onClick={() => setClosed((c) => !c)}>
              {closed ? 'Ocultar los cerrados' : `Ver los cerrados (${past.length})`}
            </Button>
            {closed && (
              <ul className="mt-3 grid gap-4 lg:grid-cols-2">
                {past.map((g) => (
                  <GoalCard key={g.id} goal={g} domainName={name(g.domainId)} onEdit={() => setEditing(g)} />
                ))}
              </ul>
            )}
          </div>
        )}
      </section>
      <TemplateGallery domains={domains} onCustomise={setEditing} />
    </div>
  );
}

/** Cards of each area remembered, in progress and not started. There is no total: areas are not comparable. */
function Areas({ onOpen }: { onOpen: (domainId: string) => void }) {
  const areas = useLibraryAreas();
  if (areas.isError) return <p role="alert" className="text-destructive">{areas.error.message}</p>;
  if (!areas.data?.length) return null;
  return (
    <section aria-label="Tus áreas" className="grid gap-4">
      <div>
        <h2 className="text-2xl font-bold">Tus áreas</h2>
        <p className="mt-1 text-muted-foreground">Una tarjeta cuenta como recordada si la has sacado de memoria alguna vez, sin ver las opciones. Pulsa un área para ver el detalle.</p>
      </div>
      <AreaTiles label="Tus áreas" areas={areas.data} onChange={onOpen} />
    </section>
  );
}

function GoalCard({ goal: g, domainName, onEdit }: { goal: Goal; domainName: string; onEdit: () => void }) {
  const status = useGoalStatus();
  const milestone = useMilestoneDone();
  const addCheck = useAddCheck();
  const voidCheck = useVoidCheck();
  const [note, setNote] = useState('');
  const [open, setOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const history = useGoalHistory(showHistory ? g.id : null);
  const setStatus = (s: GoalStatus) => status.mutate({ id: g.id, status: s });
  const deadline = deadlineText(g);
  const reached = g.progress.current >= g.progress.target;

  return (
    <li>
      <Card className="grid gap-4">
        <GoalRing goal={g} domainName={domainName} />
        {deadline && <p className="rounded-xl bg-muted px-4 py-3 text-sm">{deadline}</p>}
        {reached && g.status === 'active' && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-success-soft px-4 py-3 text-success-foreground">
            <p className="font-medium">Has llegado al objetivo.</p>
            <Button size="sm" onClick={() => setStatus('achieved')}>Darlo por logrado</Button>
          </div>
        )}
        {g.measureKind === 'manual_checks' && g.status === 'active' && (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (note.trim()) addCheck.mutate({ goalId: g.id, note }, { onSuccess: () => setNote('') });
            }}
          >
            <Input aria-label="Nueva comprobación" placeholder="Qué hiciste (p. ej. «Expliqué la caída de Roma, 5 min»)" value={note} onChange={(e) => setNote(e.target.value)} />
            <Button type="submit" variant="outline">Registrar</Button>
          </form>
        )}
        <div>
          <Button size="sm" variant="ghost" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            {open ? 'Menos' : 'Detalles y cambios'}
          </Button>
        </div>
        {open && (
          <div className="grid gap-4 border-t-2 pt-4 text-sm">
            <p>
              Cómo se calcula: {g.progress.explanation}{' '}
              <span className="text-muted-foreground">
                {MEASURE_LABELS[g.measureKind]}. Prioridad {PRIORITY_LABELS[g.priority as 1 | 2 | 3].toLowerCase()}. {GOAL_STATUS_LABELS[g.status]}.
                {g.startLevel && ` Punto de partida: ${g.startLevel}.`}
              </span>
            </p>
            {g.milestones.length > 0 && (
              <ul className="grid gap-1">
                {g.milestones.map((m) => (
                  <li key={m.id}>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={m.reached} disabled={m.reached && !m.doneAt} onChange={(e) => milestone.mutate({ id: m.id, done: e.target.checked })} />
                      {m.title}
                      {m.targetValue !== null && <span className="text-muted-foreground">({m.targetValue})</span>}
                      {m.reached && !m.doneAt && <span className="text-muted-foreground">alcanzado por el progreso medido</span>}
                    </label>
                  </li>
                ))}
              </ul>
            )}
            {g.checks.length > 0 && (
              <ul className="grid gap-1">
                {g.checks.filter((c) => c.voidsId === null).map((c) => (
                  <li key={c.id} className={c.voided ? 'text-muted-foreground line-through' : ''}>
                    {c.occurredOn}, {c.note}
                    {!c.voided && (
                      <Button size="sm" variant="ghost" onClick={() => voidCheck.mutate(c.id)}>Anular</Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={onEdit}>Editar</Button>
              {g.status === 'active' && <Button size="sm" variant="outline" onClick={() => setStatus('paused')}>Pausar</Button>}
              {g.status === 'paused' && <Button size="sm" variant="outline" onClick={() => setStatus('active')}>Reanudar</Button>}
              {(g.status === 'active' || g.status === 'paused') && (
                <>
                  <Button size="sm" variant="outline" onClick={() => setStatus('achieved')}>Marcar logrado</Button>
                  <Button size="sm" variant="ghost" onClick={() => setStatus('abandoned')}>Abandonar</Button>
                </>
              )}
              {(g.status === 'achieved' || g.status === 'abandoned') && (
                <Button size="sm" variant="outline" onClick={() => setStatus('active')}>Reabrir</Button>
              )}
              <Button size="sm" variant="ghost" aria-expanded={showHistory} onClick={() => setShowHistory((v) => !v)}>
                {showHistory ? 'Ocultar historial' : 'Ver historial'}
              </Button>
            </div>
            {showHistory && (
              <ul className="grid gap-1 text-muted-foreground">
                {history.data?.map((h) => (
                  <li key={h.id}>
                    {h.createdAt.slice(0, 10)}: {String(h.snapshot.title)}, {String(h.snapshot.targetValue)}, {GOAL_STATUS_LABELS[h.snapshot.status as GoalStatus] ?? ''}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Card>
    </li>
  );
}
