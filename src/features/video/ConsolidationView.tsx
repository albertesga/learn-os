import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { ApproveCandidate } from '@/features/sources/ExtractionPanel';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { KNOWLEDGE_KEY } from '@/features/knowledge/useKnowledge';
import { setCandidateRejected, type Candidate } from '@/lib/ipc/sources';
import { NOTE_KIND_LABELS, type VideoNote } from '@/lib/ipc/videoSessions';
import type { Consolidation } from '@/lib/ipc/videoConsolidation';
import {
  CONSOLIDATION_KEY,
  useConfirmConcepts,
  useConsolidation,
  useGenerateCandidates,
  useScheduleFollowUp,
  useVerifyNote,
} from './useConsolidation';

const STATUS_LABEL = { pending: 'Pendiente', approved: 'Creada', rejected: 'Descartada' } as const;

interface Props {
  onBack: () => void;
  onOpenItem?: (id: number) => void;
  /** What to do next with this video, shown first. */
  next?: (sourceId: number) => React.ReactNode;
}

/** After a video session: concepts, questions, notes, card proposals, verification and follow-up. */
export function ConsolidationView({ sessionId, ...rest }: Props & { sessionId: number }) {
  const q = useConsolidation(sessionId);
  if (q.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (q.isError) return <p role="alert" className="text-destructive">{q.error.message}</p>;
  return <Loaded c={q.data} {...rest} />;
}

function Loaded({ c, onBack, onOpenItem, next }: Props & { c: Consolidation }) {
  const s = c.session;
  const qc = useQueryClient();
  const profile = useLearningProfile();
  const [approving, setApproving] = useState<Candidate | null>(null);
  const reject = useMutation({
    mutationFn: ({ id, rejected }: { id: number; rejected: boolean }) => setCandidateRejected(id, rejected),
    onSuccess: () => void qc.invalidateQueries({ queryKey: CONSOLIDATION_KEY }),
  });

  if (approving) {
    return (
      <ApproveCandidate
        candidate={approving}
        domains={profile.data?.catalog ?? []}
        onDone={() => {
          setApproving(null);
          void qc.invalidateQueries({ queryKey: CONSOLIDATION_KEY });
          void qc.invalidateQueries({ queryKey: KNOWLEDGE_KEY });
        }}
      />
    );
  }

  return (
    <section className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft /> Volver
        </Button>
        <h1 className="page-title mt-1">Consolidación: {s.sourceTitle}</h1>
        <p className="text-sm text-muted-foreground">
          Tiempo dedicado: {Math.round(s.activeSeconds / 60)} min. Todo lo que ves lo escribiste tú o está en la fuente; no se crea ninguna tarjeta sin tu aprobación.
        </p>
      </div>

      {next?.(s.sourceId)}

      <Concepts c={c} />

      <Block title="Preguntas clave">
        {c.questions.length === 0 ? <Empty>No anotaste preguntas.</Empty> : <NoteList notes={c.questions} />}
      </Block>

      <Block title="Notas originales">
        {s.notes.length === 0 ? <Empty>No tomaste notas.</Empty> : <NoteList notes={s.notes.filter((n) => !n.archivedAt)} showKind />}
      </Block>

      <Cards c={c} onApprove={setApproving} onReject={(id, rejected) => reject.mutate({ id, rejected })} onOpenItem={onOpenItem} />

      <Verify c={c} />
      <FollowUps c={c} />
    </section>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="space-y-2 rounded-md border bg-card p-4">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}
const Empty = ({ children }: { children: React.ReactNode }) => <p className="text-sm text-muted-foreground">{children}</p>;

function NoteList({ notes, showKind = false }: { notes: VideoNote[]; showKind?: boolean }) {
  return (
    <ul className="space-y-1 text-sm">
      {notes.map((n) => (
        <li key={n.id}>
          <span className="text-muted-foreground">
            {n.display ? `${n.display} · ` : ''}
            {showKind ? `${NOTE_KIND_LABELS[n.kind]} · ` : ''}
          </span>
          {n.body}
        </li>
      ))}
    </ul>
  );
}

function Concepts({ c }: { c: Consolidation }) {
  const confirm = useConfirmConcepts();
  const [edited, setEdited] = useState<Record<number, string>>({});
  const [off, setOff] = useState<Record<number, boolean>>({});
  const [extra, setExtra] = useState('');
  const pending = c.conceptProposals.map((p, i) => ({ i, p })).filter(({ p }) => !p.confirmed);
  const chosen = [
    ...pending.filter(({ i }) => !off[i]).map(({ i, p }) => (edited[i] ?? p.text).trim()),
    ...(extra.trim() ? [extra.trim()] : []),
  ].filter(Boolean);
  return (
    <Block title="Conceptos principales">
      {c.mainConcepts.length > 0 && <p className="text-sm">En la fuente: {c.mainConcepts.join(', ')}</p>}
      {pending.length === 0 && <Empty>No hay conceptos propuestos nuevos. Puedes añadir uno.</Empty>}
      <ul className="space-y-2">
        {pending.map(({ i, p }) => (
          <li key={i} className="flex items-center gap-2">
            <input type="checkbox" aria-label={`Incluir ${p.text}`} checked={!off[i]} onChange={(e) => setOff({ ...off, [i]: !e.target.checked })} />
            <Input aria-label={`Concepto ${p.text}`} value={edited[i] ?? p.text} onChange={(e) => setEdited({ ...edited, [i]: e.target.value })} />
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        <Input aria-label="Añadir concepto" className="max-w-xs" placeholder="Añadir un concepto" value={extra} onChange={(e) => setExtra(e.target.value)} />
        <Button
          size="sm"
          disabled={chosen.length === 0 || confirm.isPending}
          onClick={() => confirm.mutate({ sessionId: c.session.id, concepts: chosen }, { onSuccess: () => { setExtra(''); setEdited({}); setOff({}); } })}
        >
          Confirmar conceptos
        </Button>
      </div>
      {confirm.isError && <p role="alert" className="text-sm text-destructive">{confirm.error.message}</p>}
    </Block>
  );
}

function Cards({
  c,
  onApprove,
  onReject,
  onOpenItem,
}: {
  c: Consolidation;
  onApprove: (x: Candidate) => void;
  onReject: (id: number, rejected: boolean) => void;
  onOpenItem?: (id: number) => void;
}) {
  const gen = useGenerateCandidates();
  return (
    <Block title="Tarjetas a crear">
      <div className="flex items-center gap-2">
        <Button size="sm" variant="outline" disabled={gen.isPending} onClick={() => gen.mutate(c.session.id)}>
          Generar propuestas
        </Button>
        <span className="text-xs text-muted-foreground">Sin IA: salen de tus conceptos confirmados, preguntas, listas de actividades y marcas.</span>
      </div>
      {gen.isError && <p role="alert" className="text-sm text-destructive">{gen.error.message}</p>}
      {c.candidates.length === 0 ? (
        <Empty>Aún no hay propuestas.</Empty>
      ) : (
        <ul className="space-y-2">
          {c.candidates.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-2 text-sm">
              <div>
                <p className="font-medium">{x.title}</p>
                <p className="text-xs text-muted-foreground">
                  {x.originLabel || 'Propuesta'} · {STATUS_LABEL[x.status]}
                  {x.itemTitle ? ` · ${x.itemTitle}` : ''}
                </p>
              </div>
              <div className="flex gap-2">
                {x.status === 'pending' && (
                  <>
                    <Button size="sm" onClick={() => onApprove(x)}>Revisar y crear</Button>
                    <Button size="sm" variant="ghost" onClick={() => onReject(x.id, true)}>Descartar</Button>
                  </>
                )}
                {x.status === 'rejected' && <Button size="sm" variant="ghost" onClick={() => onReject(x.id, false)}>Recuperar</Button>}
                {x.status === 'approved' && x.itemId != null && onOpenItem && (
                  <Button size="sm" variant="outline" onClick={() => onOpenItem(x.itemId!)}>Abrir tarjeta</Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Block>
  );
}

function Verify({ c }: { c: Consolidation }) {
  const verify = useVerifyNote();
  return (
    <Block title="A verificar">
      {c.verifyNotes.length === 0 && c.sourceChecks.length === 0 && <Empty>No marcaste nada por verificar.</Empty>}
      <ul className="space-y-1 text-sm">
        {c.verifyNotes.map((n) => (
          <li key={n.id} className="flex items-center justify-between gap-2">
            <span>
              {n.display ? `${n.display} · ` : ''}
              {n.body}
              {n.verifiedAt && <span className="text-muted-foreground"> · verificada</span>}
            </span>
            {!n.verifiedAt && (
              <Button size="sm" variant="outline" disabled={verify.isPending} onClick={() => verify.mutate(n.id)}>
                Marcar como verificada
              </Button>
            )}
          </li>
        ))}
        {c.sourceChecks.map((t, i) => (
          <li key={i}>Afirmación a comprobar: {t}</li>
        ))}
      </ul>
      {verify.isError && <p role="alert" className="text-sm text-destructive">{verify.error.message}</p>}
    </Block>
  );
}

function FollowUps({ c }: { c: Consolidation }) {
  const sched = useScheduleFollowUp();
  const [date, setDate] = useState('');
  const id = c.session.id;
  return (
    <Block title="Repaso de seguimiento">
      <p className="text-xs text-muted-foreground">Las opciones de 1, 3 y 7 días son una convención de la app, no un dato científico.</p>
      <div className="flex flex-wrap items-center gap-2">
        {([[1, 'Mañana'], [3, 'En 3 días'], [7, 'En 1 semana']] as const).map(([d, label]) => (
          <Button key={d} size="sm" variant="outline" disabled={sched.isPending} onClick={() => sched.mutate({ sessionId: id, when: { inDays: d } })}>
            {label}
          </Button>
        ))}
        <Input aria-label="Fecha personalizada" type="date" className="w-44" value={date} onChange={(e) => setDate(e.target.value)} />
        <Button size="sm" variant="outline" disabled={!date || sched.isPending} onClick={() => sched.mutate({ sessionId: id, when: { date } })}>
          Programar fecha
        </Button>
      </div>
      {sched.isError && <p role="alert" className="text-sm text-destructive">{sched.error.message}</p>}
      {c.followUps.length > 0 && (
        <ul className="text-sm">
          {c.followUps.map((f) => (
            <li key={f.id}>
              {f.dueOn} · {f.doneAt ? 'hecho' : 'pendiente'}
            </li>
          ))}
        </ul>
      )}
    </Block>
  );
}

