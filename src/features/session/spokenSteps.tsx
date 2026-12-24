import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { stopSpeaking, useCanSpeak } from '@/lib/speech';
import { Frame, OptionButton, useStepKeys } from './Frame';
import { PlayButton, QuestionCard, type StepProps } from './closedSteps';
import { stepTitle } from './copy';
import { SelfGrade } from './SelfGrade';
import { selfAnswer } from './selfAnswer';
import { Timer } from './Timer';

/** A whole sentence said aloud from its translation, then compared. */
export function SayStep({ step, domainId, onAnswer }: StepProps) {
  const [shown, setShown] = useState(false);
  const canSpeak = useCanSpeak();
  const grade = (n: number) => {
    const a = selfAnswer(n);
    if (a) onAnswer(a);
  };
  useStepKeys({ onNumber: shown ? grade : undefined, onEnter: shown ? undefined : () => setShown(true) });
  return (
    <Frame
      title={stepTitle(step, domainId)}
      footer={
        shown ? (
          <SelfGrade onGrade={grade} />
        ) : (
          <>
            <p className="text-muted-foreground">Di la frase entera en voz alta antes de mirar.</p>
            <Button onClick={() => setShown(true)} className="min-w-40">
              Ver respuesta
            </Button>
          </>
        )
      }
    >
      <QuestionCard text={step.question} detail={step.detail} />
      {shown && (
        <div className="flex items-center justify-between gap-4 rounded-3xl border-2 border-domain px-6 py-5">
          <p role="status" lang="en" className="text-xl font-semibold">
            {step.answer}
          </p>
          {canSpeak && step.speak && <PlayButton text={step.speak} />}
        </div>
      )}
    </Frame>
  );
}

type Stage = 'prepare' | 'speak' | 'compare' | 'judge';

/** Speaking task: prepare, speak against the clock, compare with a model answer and only then judge it. */
export function SpeakStep({ step, domainId, onAnswer }: StepProps) {
  const canSpeak = useCanSpeak();
  const [stage, setStage] = useState<Stage>('prepare');
  const [attempt, setAttempt] = useState(1);
  const [timeUp, setTimeUp] = useState(false);
  const [met, setMet] = useState<string[]>([]);
  const { task } = step;
  const seconds = (attempt === 1 ? step.seconds : task?.repeatSeconds) ?? 60;
  const toggle = (key: string) => setMet((m) => (m.includes(key) ? m.filter((k) => k !== key) : [...m, key]));
  const start = () => {
    stopSpeaking(); // The model is not heard while speaking.
    setTimeUp(false);
    setStage('speak');
  };
  const repeat = () => {
    setAttempt((n) => n + 1);
    start();
  };
  const save = () =>
    onAnswer({
      ok: met.length > 0,
      rating: met.length === step.criteria.length ? 3 : met.length > 0 ? 2 : 1,
      text: '',
      attempt: { text: '', rubric: Object.fromEntries(step.criteria.map((c) => [c.key, met.includes(c.key)])) },
    });
  const judge = () => {
    stopSpeaking();
    setStage('judge');
  };
  useStepKeys({
    onNumber: stage === 'judge' ? (n) => step.criteria[n - 1] && toggle(step.criteria[n - 1]!.key) : undefined,
    onEnter: { prepare: start, speak: () => setStage('compare'), compare: judge, judge: save }[stage],
  });
  const title = { prepare: `${stepTitle(step, domainId)}: prepárate`, speak: 'Habla en voz alta', compare: 'Compara con un modelo', judge: '¿Qué has conseguido?' }[stage];
  return (
    <Frame
      title={title}
      footer={
        {
          prepare: (
            <>
              <p className="text-muted-foreground">Piensa ideas sueltas, no frases enteras.</p>
              <Button onClick={start} className="min-w-40">
                Empezar a hablar
              </Button>
            </>
          ),
          speak: (
            <>
              <p className="text-muted-foreground">Si te falta una palabra, explícala con otras.</p>
              <Button onClick={() => setStage('compare')} className="min-w-40">
                He terminado
              </Button>
            </>
          ),
          compare: (
            <>
              <Button variant="outline" onClick={repeat}>
                <RotateCcw />
                Repetir en {task?.repeatSeconds ?? seconds} segundos
              </Button>
              <Button onClick={judge} className="min-w-40">
                Seguir
              </Button>
            </>
          ),
          judge: (
            <>
              <Button variant="ghost" onClick={() => setStage('compare')}>
                Volver al modelo
              </Button>
              <Button onClick={save} className="min-w-40">
                Guardar
              </Button>
            </>
          ),
        }[stage]
      }
    >
      {stage === 'judge' && (
        <div role="group" aria-label="Criterios" className="grid gap-3">
          {step.criteria.map((c, i) => (
            <OptionButton key={c.key} number={i + 1} state={met.includes(c.key) ? 'selected' : 'idle'} onClick={() => toggle(c.key)}>
              {c.label}
            </OptionButton>
          ))}
        </div>
      )}
      {stage === 'compare' && (
        <>
          <div className="grid gap-3 rounded-3xl border-2 border-domain px-6 py-5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-semibold">Una respuesta posible</h2>
              {canSpeak && step.speak && <PlayButton text={step.speak} />}
            </div>
            <p lang="en" className="text-lg leading-relaxed">
              {step.answer}
            </p>
          </div>
          {task && (
            <p className="text-lg">
              <span className="font-semibold">Para seguir hablando: </span>
              <span lang="en">{task.followUp}</span>
            </p>
          )}
        </>
      )}
      {(stage === 'prepare' || stage === 'speak') && (
        <>
          <QuestionCard text={step.question} detail={step.detail} />
          <Timer
            key={`${stage}-${attempt}`}
            auto
            seconds={stage === 'prepare' ? (task?.prepareSeconds ?? 30) : seconds}
            onEnd={() => setTimeUp(true)}
          />
          {timeUp && (
            <p role="status" className="font-semibold">
              {stage === 'prepare' ? 'Tiempo de preparar. Empieza a hablar cuando quieras.' : 'Tiempo. Acaba la frase y termina.'}
            </p>
          )}
          {task && (
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="grid content-start gap-2">
                <h2 className="font-semibold">Cubre estos puntos</h2>
                <ul className="grid list-disc gap-1 pl-5">
                  {task.points.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
              <div className="grid content-start gap-2">
                <h2 className="font-semibold">Intenta usar</h2>
                <ul className="flex flex-wrap gap-2">
                  {task.useful.map((x) => (
                    <li key={x} className="rounded-full bg-domain-soft px-3 py-1 font-medium">
                      {x}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </>
      )}
    </Frame>
  );
}
