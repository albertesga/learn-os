import { useQueryClient } from '@tanstack/react-query';
import { Check, RotateCcw, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { finishLesson, type LessonSummary, type Step } from '@/lib/ipc/lesson';
import { domainClass } from '@/lib/domainTheme';
import { stopSpeaking, useCanSpeak, useStopSpeaking } from '@/lib/speech';
import { cn } from '@/lib/utils';
import { ChoiceStep, MatchStep, OrderWordsStep, TimelineStep, type StepProps } from './closedSteps';
import { MeetStep, RecallStep, UseStep, WriteStep } from './openSteps';
import { SayStep, SpeakStep } from './spokenSteps';
import { PHASE_LABELS } from './copy';
import { VerdictContext } from './Frame';
import { LessonEnd, RoundEnd } from './SessionEnd';
import { useRecorder, type Answer } from './useRecorder';

const SELF_JUDGED = ['recall', 'say', 'speak', 'minute', 'punchlines', 'sentence'];

const VIEWS: Partial<Record<Step['format'], (p: StepProps) => React.JSX.Element>> = {
  match: MatchStep,
  order_words: OrderWordsStep,
  timeline: TimelineStep,
  translate: WriteStep,
  gap: WriteStep,
  fix: WriteStep,
  dictation: WriteStep,
  recall: RecallStep,
  say: SayStep,
  speak: SpeakStep,
  minute: UseStep,
  punchlines: UseStep,
  sentence: UseStep,
};

export interface PlayerProps {
  domainId: string;
  title: string;
  steps: Step[];
  /** Guided session; without it this is a single exercise. */
  sessionId?: number;
  note?: string | null;
  onExit: () => void;
  /** Same exercise again, or another short session. */
  onAgain: () => void;
  againBusy?: boolean;
  againError?: string;
}

/** Inserts the repeat of a missed question before the final production (or at the end). */
export function withRepeat(steps: Step[], at: number): Step[] {
  const missed = steps[at];
  if (!missed) return steps;
  const again: Step = { ...missed, id: `${missed.id}-again`, record: { kind: 'none' }, pairs: missed.pairs.map((p) => ({ ...p, promptId: null })) };
  const use = steps.findIndex((s, i) => i > at && s.phase === 'use');
  const where = use === -1 ? steps.length : use;
  return [...steps.slice(0, where), again, ...steps.slice(where)];
}

export function SessionPlayer(p: PlayerProps) {
  useStopSpeaking();
  const qc = useQueryClient();
  const canSpeak = useCanSpeak();
  const recorder = useRecorder({ domainId: p.domainId, sessionId: p.sessionId });
  const [steps, setSteps] = useState(p.steps);
  const [at, setAt] = useState(0);
  const [verdict, setVerdict] = useState<Answer | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const [leaving, setLeaving] = useState(false);
  const [summary, setSummary] = useState<LessonSummary | null>(null);
  const [endError, setEndError] = useState<string | null>(null);
  const shownAt = useRef(new Date());
  const step = steps[at];
  const done = !step;
  const repeated = step?.id.endsWith('-again') ?? false;

  const go = (next: number) => {
    stopSpeaking();
    setVerdict(null);
    shownAt.current = new Date();
    setAt(next);
    if (next >= steps.length) void close();
  };

  const answer = (a: Answer) => {
    if (!step || verdict) return;
    recorder.save(step, a, shownAt.current);
    if (!repeated && step.phase !== 'use') {
      setScore((s) => ({ right: s.right + (a.ok ? 1 : 0), total: s.total + 1 }));
      // On a board the missed pair is tried again right there. A round of timelines can be repeated whole.
      const again = step.format === 'timeline' ? p.sessionId !== undefined : step.format !== 'match';
      if (!a.ok && again) setSteps((s) => withRepeat(s, at));
    }
    if (SELF_JUDGED.includes(step.format)) go(at + 1);
    else setVerdict(a);
  };

  /** The user's answer was valid although the check did not recognise it. */
  const accept = () => {
    if (!step) return;
    recorder.correct(step.id, 3);
    setSteps((s) => s.filter((x) => x.id !== `${step.id}-again`));
    if (!repeated) setScore((s) => ({ ...s, right: s.right + 1 }));
    setVerdict({ ok: true, rating: 3, headline: 'Anotada como válida' });
  };

  /** The check forgave a typo, but the user had written something else. */
  const reject = () => {
    if (!step) return;
    recorder.correct(step.id, 1);
    if (!repeated) {
      setSteps((s) => withRepeat(s, at));
      setScore((s) => ({ ...s, right: s.right - 1 }));
    }
    setVerdict({ ok: false, rating: 1, headline: 'Anotada como fallo' });
  };

  const close = async () => {
    await recorder.settle();
    if (p.sessionId === undefined) return;
    setEndError(null);
    try {
      setSummary(await finishLesson(p.sessionId));
    } catch (e) {
      setEndError(e instanceof Error ? e.message : 'No se pudo cerrar la sesión');
    }
  };

  const leave = async () => {
    // What was answered is already saved; the session is closed with its time.
    if (!done) await close();
    void qc.invalidateQueries();
    p.onExit();
  };
  const again = async () => {
    await recorder.settle();
    void qc.invalidateQueries();
    p.onAgain();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setLeaving((l) => !l);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const phases = useMemo(() => [...new Set(steps.map((s) => s.phase))], [steps]);
  const progress = Math.round((Math.min(at, steps.length) / Math.max(1, steps.length)) * 100);
  const View = step && (VIEWS[step.format] ?? ChoiceStep);

  return (
    <section aria-label={p.title} className={cn('flex h-screen flex-col bg-background', domainClass(p.domainId))}>
      <header className="flex items-center gap-5 px-6 py-4">
        <Button size="icon" variant="ghost" className="size-11" aria-label={done ? 'Cerrar' : 'Salir de la sesión'} onClick={() => (done ? void leave() : setLeaving(true))}>
          <X className="size-6!" />
        </Button>
        <div
          role="progressbar"
          aria-label="Avance de la sesión"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="h-3.5 flex-1 overflow-hidden rounded-full bg-muted"
        >
          <div className="h-full rounded-full bg-domain transition-[width] duration-300" style={{ width: `${progress}%` }} />
        </div>
        {phases.length > 1 ? (
          <ol className="flex gap-4 text-sm font-semibold" aria-label="Partes de la sesión">
            {phases.map((ph) => (
              <li key={ph} aria-current={step?.phase === ph ? 'step' : undefined} className={step?.phase === ph ? 'text-domain-text' : 'font-medium text-muted-foreground'}>
                {PHASE_LABELS[ph]}
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm font-medium text-muted-foreground">
            {Math.min(at + 1, steps.length)} de {steps.length}
          </p>
        )}
      </header>

      {leaving && !done && (
        <div role="alertdialog" aria-label="Salir de la sesión" className="mx-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-domain-soft px-5 py-3">
          <p className="font-medium">¿Salir ahora? Lo que has respondido ya está guardado.</p>
          <div className="flex gap-2">
            <Button autoFocus variant="outline" onClick={() => setLeaving(false)}>
              Seguir aquí
            </Button>
            <Button onClick={() => void leave()}>Salir</Button>
          </div>
        </div>
      )}
      {p.note && at === 0 && <p className="mx-6 rounded-2xl bg-muted px-5 py-3 font-medium">{p.note}</p>}
      {recorder.error && (
        <div role="alert" className="mx-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-destructive-soft px-5 py-3 text-destructive">
          <p className="font-medium">No se ha guardado una respuesta: {recorder.error}</p>
          <Button variant="outline" onClick={recorder.retry}>
            Reintentar
          </Button>
        </div>
      )}

      {step && View && (
        <VerdictContext.Provider
          value={
            verdict && (
              <Verdict
                step={step}
                answer={verdict}
                willRepeat={steps.some((s, i) => i > at && s.id === `${step.id}-again`)}
                onNext={() => go(at + 1)}
                onAccept={!repeated && !verdict.ok && step.accepted.length > 0 && !!verdict.text ? accept : undefined}
                onReject={verdict.typo ? reject : undefined}
                onHard={
                  verdict.ok && verdict.rating === 3 && step.phase === 'recall' && step.record.kind === 'review'
                    ? () => {
                        recorder.correct(step.id, 2);
                        setVerdict({ ...verdict, rating: 2, headline: 'Correcto. Volverá un poco antes' });
                      }
                    : undefined
                }
              />
            )
          }
        >
          {step.format === 'card' ? (
            <MeetStep key={step.id} step={step} canSpeak={canSpeak} onNext={() => go(at + 1)} />
          ) : (
            <View key={step.id} step={step} domainId={p.domainId} answered={verdict !== null} onAnswer={answer} />
          )}
        </VerdictContext.Provider>
      )}
      {done && p.sessionId === undefined && <RoundEnd domainId={p.domainId} title={p.title} score={score} onAgain={() => void again()} againBusy={p.againBusy} againError={p.againError} onLeave={() => void leave()} />}
      {done && p.sessionId !== undefined && (
        <LessonEnd domainId={p.domainId} summary={summary} error={endError} onRetry={() => void close()} onAgain={() => void again()} againBusy={p.againBusy} againError={p.againError} onLeave={() => void leave()} />
      )}
    </section>
  );
}

function Verdict({ step, answer: a, willRepeat, onNext, onAccept, onReject, onHard }: { step: Step; answer: Answer; willRepeat: boolean; onNext: () => void; onAccept?: () => void; onReject?: () => void; onHard?: () => void }) {
  const Icon = a.ok ? Check : RotateCcw;
  const showAnswer = step.format !== 'match' && step.answer !== '';
  return (
    <footer className={cn('flex min-h-28 flex-wrap items-center justify-between gap-4 px-8 py-5', a.ok ? 'bg-success-soft text-success-foreground' : 'bg-destructive-soft text-destructive')}>
      <div className="flex min-w-0 flex-1 items-start gap-4">
        <Icon aria-hidden className="mt-0.5 size-7 shrink-0" />
        <div role="status" className="grid max-h-40 gap-1 overflow-y-auto">
          <p className="font-display text-xl font-semibold">{a.headline ?? (a.ok ? 'Correcto' : 'Todavía no')}</p>
          {showAnswer && <p className="font-semibold text-foreground">{step.answer}</p>}
          {step.explanation && step.explanation !== step.answer && <p className="text-foreground">{step.explanation}</p>}
          {willRepeat && <p className="text-sm">Volverá a salir antes de terminar.</p>}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-foreground">
        {onAccept && (
          <Button variant="ghost" onClick={onAccept}>
            Mi respuesta era válida
          </Button>
        )}
        {onReject && (
          <Button variant="ghost" onClick={onReject}>
            No era eso
          </Button>
        )}
        {onHard && (
          <Button variant="ghost" onClick={onHard}>
            Me ha costado
          </Button>
        )}
        <Button autoFocus onClick={onNext} className="min-w-40">
          Seguir
        </Button>
      </div>
    </footer>
  );
}
