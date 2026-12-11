import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Field, Input, Select } from '@/components/ui/field';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { GOAL_STATUS_LABELS, MEASURE_LABELS, PRIORITY_LABELS, type Goal, type GoalStatus } from '@/lib/ipc/goals';
import { GoalForm } from './GoalForm';
import {
  useAddCheck,
  useGoalHistory,
  useGoals,
  useGoalStatus,
  useMilestoneDone,
  useVoidCheck,
} from './useGoals';

function deadlineText(g: Goal): string | null {
  switch (g.deadline.state) {
    case 'pace':
      return `Para llegar a la fecha (${g.deadlineOn}) hacen falta unas ${g.deadline.perWeek} ${g.unit || 'unidades'} por semana. Es solo orientativo.`;
    case 'passed':
      return `La fecha límite (${g.deadlineOn}) ya pasó. Puedes ampliarla, marcar la meta como lograda o abandonarla.`;
    default:
      return null;
  }
}

/** Learning goals. Each goal is measured on its own: there is no overall score. */
export function GoalsHome() {
  const profile = useLearningProfile();
  const [domainId, setDomainId] = useState<string>('');
  const goals = useGoals(domainId || null);
  const [editing, setEditing] = useState<Goal | 'new' | null>(null);
  const domains = profile.data?.catalog ?? [];

  if (profile.isPending || goals.isPending) return <p className="p-6 text-muted-foreground">Cargando…</p>;
  if (goals.isError) return <p role="alert" className="p-6 text-destructive">{goals.error.message}</p>;

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Metas</h1>
          <p className="text-sm text-muted-foreground">
            Cada meta se mide por sí sola con datos de tu biblioteca y tu práctica. No hay una puntuación global.
          </p>
        </div>
        <div className="flex items-end gap-2">
          <Field label="Dominio">
            {(id) => (
              <Select id={id} value={domainId} onChange={(e) => setDomainId(e.target.value)}>
                <option value="">Todos</option>
                {domains.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </Select>
            )}
          </Field>
          <Button onClick={() => setEditing('new')}>Nueva meta</Button>
        </div>
      </header>
      {editing && (
        <GoalForm
          key={editing === 'new' ? 'new' : editing.id}
          goal={editing === 'new' ? null : editing}
          domains={domains}
          defaultDomain={domainId || domains[0]?.id || 'english'}
          onDone={() => setEditing(null)}
        />
      )}
      {goals.data.length === 0 && !editing && (
        <Card>
          <CardTitle>Aún no tienes metas</CardTitle>
          <CardDescription>Crea una desde una plantilla (p. ej. «Aprender 100 expresiones») o desde cero.</CardDescription>
        </Card>
      )}
      <ul className="space-y-4">
        {goals.data.map((g) => (
          <GoalCard key={g.id} goal={g} domainName={domains.find((d) => d.id === g.domainId)?.name ?? g.domainId} onEdit={() => setEditing(g)} />
        ))}
      </ul>
    </div>
  );
}

function GoalCard({ goal: g, domainName, onEdit }: { goal: Goal; domainName: string; onEdit: () => void }) {
  const status = useGoalStatus();
  const milestone = useMilestoneDone();
  const addCheck = useAddCheck();
  const voidCheck = useVoidCheck();
  const [note, setNote] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const history = useGoalHistory(showHistory ? g.id : null);
  const pct = Math.min(100, Math.round((g.progress.current / g.progress.target) * 100));
  const setStatus = (s: GoalStatus) => status.mutate({ id: g.id, status: s });
  const note2 = deadlineText(g);

  return (
    <li>
      <Card className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle>{g.title}</CardTitle>
            <CardDescription>
              {domainName} · prioridad {PRIORITY_LABELS[g.priority as 1 | 2 | 3]} · {GOAL_STATUS_LABELS[g.status]} · {MEASURE_LABELS[g.measureKind]}
              {g.startLevel && ` · inicio: ${g.startLevel}`}
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-1">
            <Button size="sm" variant="outline" onClick={onEdit}>Editar</Button>
            {g.status === 'active' && <Button size="sm" variant="outline" onClick={() => setStatus('paused')}>Pausar</Button>}
            {g.status === 'paused' && <Button size="sm" variant="outline" onClick={() => setStatus('active')}>Reanudar</Button>}
            {(g.status === 'active' || g.status === 'paused') && (
              <>
                <Button size="sm" variant="outline" onClick={() => setStatus('achieved')}>Marcar lograda</Button>
                <Button size="sm" variant="ghost" onClick={() => setStatus('abandoned')}>Abandonar</Button>
              </>
            )}
            {(g.status === 'achieved' || g.status === 'abandoned') && (
              <Button size="sm" variant="outline" onClick={() => setStatus('active')}>Reabrir</Button>
            )}
          </div>
        </div>
        <div>
          <div className="flex justify-between text-sm">
            <span>
              {g.progress.current} de {g.progress.target} {g.unit}
            </span>
            <span>{pct}%</span>
          </div>
          <div role="progressbar" aria-label={`Progreso de ${g.title}`} aria-valuenow={g.progress.current} aria-valuemin={0} aria-valuemax={g.progress.target} className="mt-1 h-2 rounded bg-muted">
            <div className="h-2 rounded bg-primary" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Cómo se calcula: {g.progress.explanation}</p>
        </div>
        {note2 && <p className="rounded-md bg-muted p-2 text-sm">{note2}</p>}
        {g.milestones.length > 0 && (
          <ul className="space-y-1 text-sm">
            {g.milestones.map((m) => (
              <li key={m.id}>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={m.reached} disabled={m.reached && !m.doneAt} onChange={(e) => milestone.mutate({ id: m.id, done: e.target.checked })} />
                  {m.title}
                  {m.targetValue !== null && <span className="text-xs text-muted-foreground">({m.targetValue})</span>}
                  {m.reached && !m.doneAt && <span className="text-xs text-muted-foreground">alcanzado por el progreso medido</span>}
                </label>
              </li>
            ))}
          </ul>
        )}
        {g.measureKind === 'manual_checks' && (
          <div className="space-y-2">
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (note.trim()) addCheck.mutate({ goalId: g.id, note }, { onSuccess: () => setNote('') });
              }}
            >
              <Input aria-label="Nueva comprobación" placeholder="Qué hiciste (p. ej. «Expliqué la caída de Roma, 5 min»)" value={note} onChange={(e) => setNote(e.target.value)} />
              <Button type="submit" size="sm">Registrar</Button>
            </form>
            <ul className="space-y-1 text-sm">
              {g.checks.filter((c) => c.voidsId === null).map((c) => (
                <li key={c.id} className={c.voided ? 'text-muted-foreground line-through' : ''}>
                  {c.occurredOn} · {c.note}
                  {!c.voided && (
                    <Button size="sm" variant="ghost" onClick={() => voidCheck.mutate(c.id)}>Anular</Button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div>
          <Button size="sm" variant="ghost" onClick={() => setShowHistory((v) => !v)}>
            {showHistory ? 'Ocultar historial' : 'Ver historial'}
          </Button>
          {showHistory && (
            <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
              {history.data?.map((h) => (
                <li key={h.id}>
                  {h.createdAt.slice(0, 10)} · objetivo {String(h.snapshot.targetValue)} · {String(h.snapshot.title)} · {String(h.snapshot.status)}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>
    </li>
  );
}
