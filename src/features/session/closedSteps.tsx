import { ArrowDown, ArrowUp, Plus, Turtle, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { move } from '@/features/practice/format';
import type { Step } from '@/lib/ipc/lesson';
import { speak } from '@/lib/speech';
import { cn } from '@/lib/utils';
import { Frame, OptionButton, useStepKeys } from './Frame';
import { stepTitle } from './copy';
import type { Answer } from './useRecorder';

export interface StepProps {
  step: Step;
  domainId: string;
  answered: boolean;
  onAnswer: (a: Answer) => void;
}

export function PlayButton({ text }: { text: string }) {
  return (
    <button
      type="button"
      aria-label="Escuchar"
      onClick={() => speak(text)}
      className="grid size-14 shrink-0 place-items-center rounded-full bg-domain text-domain-on transition-transform hover:scale-105"
    >
      <Volume2 aria-hidden className="size-6" />
    </button>
  );
}

/** The question is what is heard: again, and again slower. */
export function Listening({ text }: { text: string }) {
  return (
    <div className="grid justify-items-center gap-4">
      <button
        type="button"
        aria-label="Volver a escuchar"
        onClick={() => speak(text)}
        className="grid size-32 place-items-center rounded-full bg-domain text-domain-on transition-transform hover:scale-105"
      >
        <Volume2 aria-hidden className="size-14" />
      </button>
      <Button variant="ghost" onClick={() => speak(text, 'slow')}>
        <Turtle /> Más despacio
      </Button>
    </div>
  );
}

/** What the question is about, in the colour of the domain. */
export function QuestionCard({ text, detail }: { text?: string; detail?: string }) {
  if (!text && !detail) return null;
  return (
    <div className="grid gap-2 rounded-3xl bg-domain-soft px-6 py-5">
      {text && <p className={cn('font-semibold text-balance', text.length > 60 ? 'text-xl leading-snug' : 'font-display text-3xl leading-tight')}>{text}</p>}
      {detail && <p className="text-lg text-muted-foreground">{detail}</p>}
    </div>
  );
}

/** One right option: meaning, term, century, technique, before, true or false, listening and clues. */
export function ChoiceStep({ step, domainId, answered, onAnswer }: StepProps) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [hints, setHints] = useState(1);
  const clues = step.format === 'who';
  useEffect(() => {
    if (step.format === 'listen' && step.speak) speak(step.speak);
  }, [step]);
  const check = () => {
    if (answered || !chosen) return;
    const ok = step.correct.includes(chosen);
    onAnswer({ ok, rating: ok ? 3 : 1, text: step.options.find((o) => o.id === chosen)?.text });
  };
  useStepKeys({
    onNumber: (n) => !answered && step.options[n - 1] && setChosen(step.options[n - 1]!.id),
    onEnter: answered ? undefined : check,
  });
  return (
    <Frame
      title={stepTitle(step, domainId)}
      footer={
        <>
          <p className="text-muted-foreground">{clues ? 'Cuantas menos pistas uses, mejor.' : 'Elige con el ratón o con los números.'}</p>
          <Button onClick={check} disabled={!chosen} className="min-w-40">
            Comprobar
          </Button>
        </>
      }
    >
      {step.format === 'listen' && step.speak && <Listening text={step.speak} />}
      {clues ? (
        <div className="grid gap-3">
          {(answered ? step.hints : step.hints.slice(0, hints)).map((h) => (
            <p key={h} className="rounded-2xl bg-domain-soft px-5 py-4 text-lg font-medium">
              {h}
            </p>
          ))}
          {!answered && hints < step.hints.length && (
            <Button variant="outline" className="justify-self-start" onClick={() => setHints(hints + 1)}>
              <Plus /> Otra pista
            </Button>
          )}
        </div>
      ) : (
        <QuestionCard text={step.question} detail={step.detail} />
      )}
      <div className={cn('grid gap-3', step.options.every((o) => o.text.length < 60) && 'sm:grid-cols-2')}>
        {step.options.map((o, i) => (
          <OptionButton
            key={o.id}
            number={i + 1}
            disabled={answered}
            onClick={() => setChosen(o.id)}
            state={answered ? (step.correct.includes(o.id) ? 'right' : o.id === chosen ? 'wrong' : 'idle') : o.id === chosen ? 'selected' : 'idle'}
          >
            {o.text}
          </OptionButton>
        ))}
      </div>
    </Frame>
  );
}

/** Two columns. A wrong pair can be tried again, but its cards count as missed. */
export function MatchStep({ step, domainId, answered, onAnswer }: StepProps) {
  const [picked, setPicked] = useState<{ side: 'left' | 'right'; id: number } | null>(null);
  const [solved, setSolved] = useState<number[]>([]);
  const [missed, setMissed] = useState<number[]>([]);
  const [clash, setClash] = useState<{ left: number; right: number } | null>(null);
  useEffect(() => {
    if (!clash) return;
    const t = setTimeout(() => setClash(null), 700);
    return () => clearTimeout(t);
  }, [clash]);
  const pick = (side: 'left' | 'right', id: number) => {
    setClash(null);
    if (!picked || picked.side === side) {
      setPicked({ side, id });
      return;
    }
    const left = side === 'left' ? id : picked.id;
    const right = side === 'right' ? id : picked.id;
    setPicked(null);
    if (left !== right) {
      setMissed((m) => [...new Set([...m, left, right])]);
      setClash({ left, right });
      return;
    }
    const done = [...solved, id];
    setSolved(done);
    if (done.length === step.pairs.length) {
      onAnswer({
        ok: missed.length === 0,
        rating: missed.length === 0 ? 3 : 1,
        missed,
        headline: missed.length === 0 ? 'Todas a la primera' : `${step.pairs.length - missed.length} de ${step.pairs.length} a la primera`,
      });
    }
  };
  const state = (side: 'left' | 'right', id: number) =>
    solved.includes(id) ? 'right' : clash?.[side] === id ? 'wrong' : picked?.side === side && picked.id === id ? 'selected' : 'idle';
  const column = (side: 'left' | 'right', label: string, rows: { id: number; text: string }[]) => (
    <div role="group" aria-label={label} className="grid gap-3">
      {rows.map((r) => {
        const s = state(side, r.id);
        return (
          <button
            key={r.id}
            type="button"
            data-option
            aria-pressed={s === 'selected'}
            disabled={answered || s === 'right'}
            onClick={() => pick(side, r.id)}
            className={cn(
              'flex min-h-20 w-full items-center rounded-2xl border-2 px-4 py-3 text-left leading-snug font-medium transition-colors',
              side === 'left' ? 'text-lg' : 'text-[15px]',
              s === 'idle' && 'enabled:hover:bg-muted',
              s === 'selected' && 'border-domain bg-domain-soft',
              s === 'right' && 'border-success bg-success-soft',
              s === 'wrong' && 'border-destructive bg-destructive-soft',
            )}
          >
            {r.text}
          </button>
        );
      })}
    </div>
  );
  return (
    <Frame title={stepTitle(step, domainId)} footer={<p className="text-muted-foreground">Elige un elemento de cada columna.</p>}>
      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3">
        {column('left', 'Términos', step.pairs.map((p) => ({ id: p.itemId, text: p.left })))}
        {column('right', 'Significados', step.options.map((o) => ({ id: Number(o.id), text: o.text })))}
      </div>
      <p role="status" className="sr-only">
        {clash ? 'Esa pareja no es correcta' : solved.length > 0 ? `${solved.length} de ${step.pairs.length} parejas` : ''}
      </p>
    </Frame>
  );
}

export function OrderWordsStep({ step, domainId, answered, onAnswer }: StepProps) {
  const [used, setUsed] = useState<string[]>([]);
  const text = (id: string) => step.options.find((o) => o.id === id)?.text ?? '';
  const sentence = used.map(text).join(' ');
  const check = () => {
    if (answered || used.length === 0) return;
    // Repeated words are interchangeable: what counts is the sentence.
    const ok = sentence === step.answer;
    onAnswer({ ok, rating: ok ? 3 : 1, text: sentence });
  };
  useStepKeys({ onEnter: answered ? undefined : check });
  const word = 'min-h-13 rounded-2xl px-4 text-lg font-semibold';
  return (
    <Frame
      title={stepTitle(step, domainId)}
      footer={
        <>
          <Button variant="ghost" onClick={() => setUsed([])} disabled={used.length === 0}>
            Empezar de nuevo
          </Button>
          <Button onClick={check} disabled={used.length === 0} className="min-w-40">
            Comprobar
          </Button>
        </>
      }
    >
      <QuestionCard text={step.question} />
      <div role="group" aria-label="Tu frase" className="flex min-h-20 flex-wrap content-end gap-2 border-b-3 pb-3">
        {used.map((id) => (
          <button key={id} type="button" disabled={answered} onClick={() => setUsed(used.filter((u) => u !== id))} className={cn(word, 'bg-domain text-domain-on')}>
            {text(id)}
          </button>
        ))}
      </div>
      <div role="group" aria-label="Palabras" className="flex min-h-16 flex-wrap gap-2">
        {step.options.map((o) => (
          <button
            key={o.id}
            type="button"
            disabled={answered || used.includes(o.id)}
            onClick={() => setUsed([...used, o.id])}
            className={cn(word, 'bg-muted enabled:hover:bg-domain-soft disabled:opacity-25')}
          >
            {o.text}
          </button>
        ))}
      </div>
    </Frame>
  );
}

export function TimelineStep({ step, domainId, answered, onAnswer }: StepProps) {
  const [order, setOrder] = useState(() => step.options.map((o) => o.id));
  const shown = answered ? step.correct : order;
  const text = (id: string) => step.options.find((o) => o.id === id)?.text ?? '';
  const check = () => {
    if (answered) return;
    const ok = order.every((id, i) => id === step.correct[i]);
    // As a review it only scores the card that is asked: what goes before it and what goes after.
    const asked = String(step.itemIds[0]);
    const earlier = (ids: string[]) => ids.slice(0, ids.indexOf(asked)).sort().join();
    const placed = step.record.kind === 'review' ? earlier(order) === earlier(step.correct) : ok;
    onAnswer({ ok, rating: placed ? 3 : 1, attempt: { order: order.map(Number) }, headline: ok ? 'Orden correcto' : 'Este es el orden correcto' });
  };
  useStepKeys({ onEnter: answered ? undefined : check });
  return (
    <Frame
      title={stepTitle(step, domainId)}
      footer={
        <>
          <p className="text-muted-foreground">Mueve cada hecho con las flechas.</p>
          <Button onClick={check} className="min-w-40">
            Comprobar
          </Button>
        </>
      }
    >
      <ol className="relative grid gap-3 pl-11 before:absolute before:top-5 before:bottom-5 before:left-4 before:w-1.5 before:rounded-full before:bg-domain">
        {shown.map((id, i) => (
          <li
            key={id}
            className="relative flex min-h-16 items-center gap-2 rounded-2xl bg-muted py-2 pr-3 pl-5 text-lg font-semibold before:absolute before:-left-[37px] before:size-5 before:rounded-full before:border-5 before:border-domain before:bg-background"
          >
            <span className="flex-1">{text(id)}</span>
            {!answered && (
              <>
                <Button size="icon" variant="ghost" className="size-11" aria-label={`Subir ${text(id)}`} disabled={i === 0} onClick={() => setOrder(move(order, i, -1))}>
                  <ArrowUp />
                </Button>
                <Button size="icon" variant="ghost" className="size-11" aria-label={`Bajar ${text(id)}`} disabled={i === order.length - 1} onClick={() => setOrder(move(order, i, 1))}>
                  <ArrowDown />
                </Button>
              </>
            )}
          </li>
        ))}
      </ol>
    </Frame>
  );
}
