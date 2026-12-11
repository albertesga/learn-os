import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea, Input } from '@/components/ui/field';
import { QUESTION_TYPE_LABELS, type RetrievalPrompt } from '@/lib/ipc/retrieval';
import { cn } from '@/lib/utils';

/** Rating the app proposes when it could check the answer itself (1 = Otra vez, 3 = Bien). */
export type SuggestedRating = 1 | 3 | null;

export interface RevealInfo {
  /** What the user typed, chose or arranged (stored with the review). */
  answerText: string;
  suggestedRating: SuggestedRating;
}

interface TimelineItem {
  id: number;
  title: string;
  date: string | null;
}

const timelineItems = (p: RetrievalPrompt): TimelineItem[] => {
  const items = p.context.items;
  return Array.isArray(items) ? (items as TimelineItem[]) : [];
};

/** Deterministic shuffle (same prompt, same order) that never returns the correct order. */
function shuffled<T>(list: T[], seed: number): T[] {
  const out = [...list];
  let s = (seed * 2654435761) % 4294967296 || 1;
  const next = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = next() % (i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  if (out.length > 1 && out.every((x, i) => x === list[i])) out.push(out.shift()!);
  return out;
}

const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();

function Reveal({ children, onClick, disabled }: { children: string; onClick: () => void; disabled?: boolean }) {
  return (
    <Button type="button" onClick={onClick} disabled={disabled}>
      {children}
    </Button>
  );
}

/**
 * One interaction per question type (not every exercise is a front/back flashcard). The user
 * attempts first; the answer is shown only after `onReveal`. Types the app can check (multiple
 * choice, cloze, timeline) propose a rating that the user may change.
 */
export function PromptInteraction({
  prompt,
  onReveal,
  revealed,
}: {
  prompt: RetrievalPrompt;
  onReveal: (info: RevealInfo) => void;
  revealed: boolean;
}) {
  const [text, setText] = useState('');
  const [parts, setParts] = useState({ thesis: '', reasons: '', warrant: '' });
  const [choice, setChoice] = useState<string | null>(null);
  const items = useMemo(() => timelineItems(prompt), [prompt]);
  const [order, setOrder] = useState<TimelineItem[]>(() => shuffled(items, prompt.id));

  const sentence = typeof prompt.context.sentence === 'string' ? prompt.context.sentence : '';
  const type = prompt.questionType;

  const reveal = () => {
    switch (type) {
      case 'multiple_choice':
        onReveal({ answerText: choice ?? '', suggestedRating: choice === null ? null : norm(choice) === norm(prompt.answer) ? 3 : 1 });
        return;
      case 'cloze':
        onReveal({ answerText: text, suggestedRating: text.trim() === '' ? null : norm(text) === norm(prompt.answer) ? 3 : 1 });
        return;
      case 'timeline_reconstruction': {
        const ok = order.every((x, i) => x.id === items[i]?.id);
        onReveal({ answerText: order.map((x) => x.title).join(' → '), suggestedRating: ok ? 3 : 1 });
        return;
      }
      case 'argument_reconstruction':
        onReveal({
          answerText: [parts.thesis && `Tesis: ${parts.thesis}`, parts.reasons && `Razones: ${parts.reasons}`, parts.warrant && `Garantía: ${parts.warrant}`]
            .filter(Boolean)
            .join('\n'),
          suggestedRating: null,
        });
        return;
      default:
        onReveal({ answerText: text, suggestedRating: null });
    }
  };

  const move = (i: number, d: -1 | 1) =>
    setOrder((o) => {
      const j = i + d;
      if (j < 0 || j >= o.length) return o;
      const next = [...o];
      [next[i], next[j]] = [next[j]!, next[i]!];
      return next;
    });

  const verdict =
    revealed && type === 'multiple_choice' && choice !== null
      ? norm(choice) === norm(prompt.answer)
      : revealed && type === 'cloze' && text.trim() !== ''
        ? norm(text) === norm(prompt.answer)
        : revealed && type === 'timeline_reconstruction'
          ? order.every((x, i) => x.id === items[i]?.id)
          : null;

  return (
    <div className="space-y-3">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{QUESTION_TYPE_LABELS[type]}</p>
      <p className="text-lg font-medium">{type === 'cloze' && sentence ? 'Completa la frase' : prompt.prompt}</p>

      {type === 'cloze' && (
        <>
          <p className="rounded-md bg-muted p-3">{sentence}</p>
          <Input aria-label="Palabra que falta" value={text} onChange={(e) => setText(e.target.value)} disabled={revealed} />
        </>
      )}

      {type === 'multiple_choice' && (
        <fieldset className="space-y-2" disabled={revealed}>
          <legend className="sr-only">Opciones</legend>
          {prompt.options.map((o) => (
            <label key={o} className={cn('flex items-center gap-2 rounded-md border p-2', choice === o && 'border-primary')}>
              <input type="radio" name={`prompt-${prompt.id}`} checked={choice === o} onChange={() => setChoice(o)} />
              {o}
            </label>
          ))}
        </fieldset>
      )}

      {type === 'timeline_reconstruction' && (
        <ol aria-label="Hechos por ordenar" className="space-y-2">
          {order.map((x, i) => (
            <li key={x.id} className="flex items-center gap-2 rounded-md border p-2">
              <span className="flex-1">{x.title}</span>
              {revealed && x.date && <span className="text-xs text-muted-foreground">{x.date}</span>}
              {!revealed && (
                <>
                  <Button type="button" size="sm" variant="outline" aria-label={`Subir ${x.title}`} disabled={i === 0} onClick={() => move(i, -1)}>
                    ↑
                  </Button>
                  <Button type="button" size="sm" variant="outline" aria-label={`Bajar ${x.title}`} disabled={i === order.length - 1} onClick={() => move(i, 1)}>
                    ↓
                  </Button>
                </>
              )}
            </li>
          ))}
        </ol>
      )}

      {type === 'argument_reconstruction' && (
        <div className="space-y-2">
          {(
            [
              ['thesis', 'Tesis'],
              ['reasons', 'Razones'],
              ['warrant', 'Garantía'],
            ] as const
          ).map(([k, label]) => (
            <label key={k} className="block text-sm">
              {label}
              <Textarea rows={2} value={parts[k]} onChange={(e) => setParts((p) => ({ ...p, [k]: e.target.value }))} disabled={revealed} />
            </label>
          ))}
        </div>
      )}

      {['free_recall', 'short_answer', 'reverse_recall', 'explanation', 'comparison', 'example_creation'].includes(type) && (
        <Textarea
          aria-label="Tu intento"
          rows={type === 'free_recall' || type === 'short_answer' || type === 'reverse_recall' ? 2 : 4}
          placeholder="Escribe tu intento antes de ver la respuesta (opcional)"
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={revealed}
        />
      )}

      {!revealed && (
        <Reveal onClick={reveal} disabled={type === 'multiple_choice' && choice === null}>
          {type === 'multiple_choice' || type === 'cloze' || type === 'timeline_reconstruction' ? 'Comprobar' : 'Mostrar respuesta'}
        </Reveal>
      )}

      {revealed && (
        <div className="space-y-1 rounded-md border bg-card p-3" aria-live="polite">
          {verdict !== null && (
            <p className={cn('text-sm font-medium', verdict ? 'text-success-foreground' : 'text-destructive')}>{verdict ? 'Correcto' : 'No coincide'}</p>
          )}
          {type !== 'timeline_reconstruction' && (
            <p>
              <span className="text-xs uppercase tracking-wide text-muted-foreground">Respuesta: </span>
              {prompt.answer || 'Sin respuesta guardada en la tarjeta: compara con lo que sabes.'}
            </p>
          )}
          {type === 'timeline_reconstruction' && prompt.answer && <p>Orden correcto: {prompt.answer}</p>}
        </div>
      )}
    </div>
  );
}
