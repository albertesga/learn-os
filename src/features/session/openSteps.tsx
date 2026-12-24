import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Turtle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { mmss } from '@/features/practice/format';
import { checkAnswer } from '@/lib/ipc/lesson';
import { speak } from '@/lib/speech';
import { Frame, OptionButton, useStepKeys } from './Frame';
import { Listening, PlayButton, QuestionCard, type StepProps } from './closedSteps';
import { productionLabel, stepTitle } from './copy';

/** A new card, before any question about it. */
export function MeetStep({ step, onNext, canSpeak }: { step: StepProps['step']; onNext: () => void; canSpeak: boolean }) {
  useStepKeys({ onEnter: onNext });
  const [example, translation] = step.hints;
  const said = step.speak && example && example !== step.speak ? `${step.speak}. ${example}` : step.speak;
  return (
    <Frame
      title={step.question}
      footer={
        <>
          <p className="text-muted-foreground">Léela y dila en voz alta una vez.</p>
          <Button onClick={onNext} className="min-w-40">
            Entendido
          </Button>
        </>
      }
    >
      <div className="grid gap-5 rounded-3xl bg-domain p-8 text-domain-on">
        <div className="flex items-start justify-between gap-4">
          <div className="grid gap-2">
            {step.detail && <p className="font-display text-xl font-semibold">{step.detail}</p>}
            <p className="text-2xl leading-snug font-semibold text-balance">{step.answer}</p>
          </div>
          {canSpeak && said && (
            <div className="flex shrink-0 items-center gap-2">
              <button type="button" aria-label="Más despacio" onClick={() => speak(said, 'slow')} className="grid size-11 place-items-center rounded-full hover:bg-domain-on/15">
                <Turtle aria-hidden className="size-5" />
              </button>
              <span className="rounded-full bg-domain-on/15 p-1.5">
                <PlayButton text={said} />
              </span>
            </div>
          )}
        </div>
        {step.explanation && step.explanation !== step.answer && <p className="text-lg leading-relaxed">{step.explanation}</p>}
        {example && (
          <div className="rounded-2xl bg-domain-on/8 px-5 py-4 text-lg">
            <p className="font-semibold">{example}</p>
            {translation && <p>{translation}</p>}
          </div>
        )}
      </div>
    </Frame>
  );
}

/** Written answer checked by the backend: translation, correction, gap and dictation. */
export function WriteStep({ step, domainId, answered, onAnswer }: StepProps) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const dictation = step.format === 'dictation';
  const language = domainId !== 'english' ? 'any' : dictation || step.format !== 'translate' || step.target === 'term' ? 'en' : 'es';
  useEffect(() => {
    if (dictation && step.speak) speak(step.speak);
  }, [dictation, step]);
  const check = async () => {
    if (answered || busy || !text.trim()) return;
    setBusy(true);
    setError('');
    try {
      const v = await checkAnswer(step.itemIds[0] ?? 0, step.accepted, text);
      onAnswer({ ok: v !== 'wrong', rating: v === 'wrong' ? 1 : 3, text, ...(v === 'typo' ? { typo: true, headline: 'Correcto, con una errata' } : {}) });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo comprobar la respuesta');
    } finally {
      setBusy(false);
    }
  };
  useStepKeys({ onEnter: answered ? undefined : () => void check() });
  return (
    <Frame
      title={stepTitle(step, domainId)}
      footer={
        <>
          <Button variant="ghost" onClick={() => onAnswer({ ok: false, rating: 1, headline: 'Esta era la respuesta' })}>
            No lo sé
          </Button>
          <Button onClick={() => void check()} disabled={busy || !text.trim()} className="min-w-40">
            Comprobar
          </Button>
        </>
      }
    >
      {dictation && step.speak ? <Listening text={step.speak} /> : <QuestionCard text={step.question} detail={step.detail} />}
      {dictation && <p className="text-center text-muted-foreground">{step.hints.join(' ')}</p>}
      <input
        autoFocus
        aria-label="Tu respuesta"
        lang={language === 'en' ? 'en' : 'es'}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        maxLength={500}
        disabled={answered}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={{ en: 'Escribe en inglés', es: 'Escribe en español', any: 'Escribe tu respuesta' }[language]}
        className="w-full rounded-2xl border-2 bg-background px-5 py-4 text-2xl outline-none placeholder:text-muted-foreground focus:border-domain disabled:opacity-70"
      />
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
    </Frame>
  );
}

const SELF: { rating: 1 | 2 | 3; label: string; outcome: 'fail' | 'partial' | 'success' }[] = [
  { rating: 1, label: 'No me salió', outcome: 'fail' },
  { rating: 2, label: 'A medias', outcome: 'partial' },
  { rating: 3, label: 'Me salió', outcome: 'success' },
];

/** Free recall: the answer stays hidden until the attempt, then the user compares and judges. */
export function RecallStep({ step, domainId, onAnswer }: StepProps) {
  const [text, setText] = useState('');
  const [shown, setShown] = useState(false);
  const grade = (n: number) => {
    const s = SELF[n - 1];
    if (s) onAnswer({ ok: s.rating > 1, rating: s.rating, text, attempt: { selfOutcome: s.outcome } });
  };
  useStepKeys({ onNumber: shown ? grade : undefined, onEnter: shown ? undefined : () => setShown(true) });
  return (
    <Frame
      title={stepTitle(step, domainId)}
      footer={
        shown ? (
          <>
            <p className="font-semibold">¿Cómo ha ido?</p>
            <div className="flex flex-wrap gap-2">
              {SELF.map((s, i) => (
                <Button key={s.rating} variant={s.rating === 3 ? 'default' : 'outline'} onClick={() => grade(i + 1)}>
                  {i + 1}. {s.label}
                </Button>
              ))}
            </div>
          </>
        ) : (
          <>
            <p className="text-muted-foreground">Dilo en voz alta o escríbelo antes de mirar.</p>
            <Button onClick={() => setShown(true)} className="min-w-40">
              Ver respuesta
            </Button>
          </>
        )
      }
    >
      <QuestionCard text={step.question} detail={step.detail} />
      <textarea
        aria-label="Tu respuesta (opcional)"
        rows={3}
        maxLength={4000}
        disabled={shown}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Tu respuesta (opcional)"
        className="w-full resize-none rounded-2xl border-2 bg-background px-5 py-4 text-lg outline-none placeholder:text-muted-foreground focus:border-domain disabled:opacity-70"
      />
      {shown && (
        <div role="status" className="grid gap-2 rounded-3xl border-2 border-domain px-6 py-5">
          <p className="text-xl font-semibold whitespace-pre-line">{step.answer}</p>
          {step.explanation && step.explanation !== step.answer && <p className="text-muted-foreground">{step.explanation}</p>}
        </div>
      )}
    </Frame>
  );
}

const beep = () => {
  // A short tone made by the system: no audio files and no network.
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    osc.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
    osc.onended = () => void ctx.close();
  } catch {
    // No audio: the timer is also visible.
  }
};

function Timer({ seconds, onEnd }: { seconds: number; onEnd: () => void }) {
  const [left, setLeft] = useState(seconds);
  const [running, setRunning] = useState(false);
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  });
  useEffect(() => {
    if (!running) return;
    const until = Date.now() + left * 1000;
    const t = setInterval(() => {
      const rest = Math.max(0, Math.round((until - Date.now()) / 1000));
      setLeft(rest);
      if (rest === 0) {
        setRunning(false);
        beep();
        end.current();
      }
    }, 250);
    return () => clearInterval(t);
    // `left` is only the starting point of each run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);
  return (
    <div className="flex items-center gap-5">
      <p role="timer" aria-label="Tiempo restante" className="font-display text-6xl font-bold tabular-nums">
        {mmss(left)}
      </p>
      <Button variant="domain" onClick={() => (left === 0 ? setLeft(seconds) : setRunning(!running))}>
        {running ? <Pause /> : <Play />}
        {running ? 'Pausar' : left === 0 ? 'Otra vez' : 'Empezar a hablar'}
      </Button>
    </div>
  );
}

/** Own production: two sentences, three punchlines or a one-minute argument, judged with its rubric. */
export function UseStep({ step, domainId, onAnswer }: StepProps) {
  const minute = step.format === 'minute';
  const [texts, setTexts] = useState(() => Array.from({ length: step.minResponses }, () => ''));
  const [spoken, setSpoken] = useState(false);
  const [judging, setJudging] = useState(false);
  const [met, setMet] = useState<string[]>([]);
  const filled = texts.map((t) => t.trim()).filter(Boolean);
  const ready = minute || filled.length > 0;
  const toggle = (key: string) => setMet((m) => (m.includes(key) ? m.filter((k) => k !== key) : [...m, key]));
  const finish = () => {
    const rubric = Object.fromEntries(step.criteria.map((c) => [c.key, met.includes(c.key)]));
    const text = filled.join('\n');
    const attempt =
      step.record.kind === 'practice' && step.record.methodKey === 'en_productive_vocab'
        ? { fields: Object.fromEntries(filled.map((t, i) => [`sentence_${i + 1}`, t])), rubric }
        : minute
          ? { text, rubric }
          : { responses: filled, rubric };
    onAnswer({ ok: met.length > 0, rating: met.length === step.criteria.length ? 3 : met.length > 0 ? 2 : 1, text: minute ? text : '', attempt });
  };
  const label = (i: number) => (minute ? 'Tu idea principal (opcional)' : texts.length > 1 ? `${productionLabel(step, domainId)} ${i + 1}` : productionLabel(step, domainId));
  const next = () => (step.criteria.length === 0 ? finish() : setJudging(true));
  useStepKeys({ onNumber: judging ? (n) => step.criteria[n - 1] && toggle(step.criteria[n - 1]!.key) : undefined, onEnter: judging ? finish : undefined });
  return (
    <Frame
      title={judging ? '¿Qué cumple?' : stepTitle(step, domainId)}
      footer={
        judging ? (
          <>
            <Button variant="ghost" onClick={() => setJudging(false)}>
              Volver a mi texto
            </Button>
            <Button onClick={finish} className="min-w-40">
              Guardar
            </Button>
          </>
        ) : (
          <>
            <p className="text-muted-foreground">{minute ? 'Afirmación, una razón, un ejemplo y cierre.' : 'No tiene que ser perfecto: tiene que ser tuyo.'}</p>
            <Button onClick={next} disabled={!ready} className="min-w-40">
              He terminado
            </Button>
          </>
        )
      }
    >
      {judging ? (
        <>
          {filled.length > 0 && (
            <div className="grid gap-1 rounded-3xl bg-domain-soft px-6 py-5 text-lg font-medium">
              {filled.map((t, i) => (
                <p key={i} className="whitespace-pre-line">
                  {t}
                </p>
              ))}
            </div>
          )}
          {step.answer && (
            <p className="text-muted-foreground">
              Ejemplo de la tarjeta: <span className="font-medium text-foreground">{step.answer}</span>
            </p>
          )}
          <div role="group" aria-label="Criterios" className="grid gap-3">
            {step.criteria.map((c, i) => (
              <OptionButton key={c.key} number={i + 1} state={met.includes(c.key) ? 'selected' : 'idle'} onClick={() => toggle(c.key)}>
                {c.label}
              </OptionButton>
            ))}
          </div>
        </>
      ) : (
        <>
          <QuestionCard text={step.question} detail={step.detail} />
          {minute && step.seconds !== null && <Timer seconds={step.seconds} onEnd={() => setSpoken(true)} />}
          {spoken && (
            <p role="status" className="font-semibold">
              Tiempo. Apunta tu idea principal o termina.
            </p>
          )}
          {texts.map((t, i) => (
            <textarea
              key={i}
              autoFocus={i === 0 && !minute}
              aria-label={label(i)}
              rows={texts.length > 1 ? 2 : 3}
              maxLength={2000}
              value={t}
              onChange={(e) => setTexts(texts.map((x, k) => (k === i ? e.target.value : x)))}
              placeholder={label(i)}
              className="w-full resize-none rounded-2xl border-2 bg-background px-5 py-4 text-lg outline-none placeholder:text-muted-foreground focus:border-domain"
            />
          ))}
        </>
      )}
    </Frame>
  );
}
