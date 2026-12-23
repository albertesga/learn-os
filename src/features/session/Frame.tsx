import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Footer shown once a step is answered; it replaces the step's own buttons. */
export const VerdictContext = createContext<ReactNode>(null);

interface FrameProps {
  title: string;
  /** Large text the question is about. */
  children: ReactNode;
  footer: ReactNode;
}

/** Body and footer of one step. The heading takes the focus so that a screen reader reads each new step. */
export function Frame({ title, children, footer }: FrameProps) {
  const verdict = useContext(VerdictContext);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    // Fields with autofocus keep it.
    if (!/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? '')) heading.current?.focus();
  }, []);
  return (
    <>
      <div className="grid min-h-0 flex-1 items-center overflow-y-auto px-6 py-6">
        <div className="mx-auto grid w-full max-w-3xl gap-6">
          <h1 ref={heading} tabIndex={-1} className="text-3xl leading-tight font-bold tracking-tight outline-none">
            {title}
          </h1>
          {children}
        </div>
      </div>
      {verdict ?? <footer className="flex min-h-24 flex-wrap items-center justify-between gap-4 border-t-2 px-8 py-4">{footer}</footer>}
    </>
  );
}

const editing = (t: EventTarget | null) => t instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);

/**
 * Keyboard of a step: numbers choose, Enter confirms. Enter on a button that is not an option keeps
 * its own meaning, and in a textarea it writes a new line.
 */
export function useStepKeys({ onNumber, onEnter }: { onNumber?: (n: number) => void; onEnter?: () => void }) {
  const last = useRef({ onNumber, onEnter });
  useEffect(() => {
    last.current = { onNumber, onEnter };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const { onNumber, onEnter } = last.current;
      const n = Number(e.key);
      if (onNumber && n >= 1 && n <= 9 && !editing(e.target)) {
        e.preventDefault();
        onNumber(n);
        // The focus follows the choice, so that Enter confirms it even after pressing "Volver a escuchar".
        document.querySelectorAll<HTMLElement>('[data-option]')[n - 1]?.focus();
      } else if (e.key === 'Enter' && onEnter && !(e.target instanceof HTMLTextAreaElement)) {
        const button = e.target instanceof HTMLElement ? e.target.closest('button') : null;
        if (button && !button.hasAttribute('data-option')) return;
        e.preventDefault();
        onEnter();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

type OptionState = 'idle' | 'selected' | 'right' | 'wrong';

interface OptionProps {
  state: OptionState;
  number?: number;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
}

/** Big answer button. Right and wrong add a word for screen readers, so colour is never alone. */
export function OptionButton({ state, number, disabled, onClick, children, className }: OptionProps) {
  return (
    <button
      type="button"
      data-option
      aria-pressed={state === 'selected'}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex min-h-16 w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-lg leading-snug font-medium transition-colors',
        state === 'idle' && 'enabled:hover:bg-muted',
        state === 'idle' && disabled && 'opacity-55',
        state === 'selected' && 'border-domain bg-domain-soft',
        state === 'right' && 'border-success bg-success-soft',
        state === 'wrong' && 'border-destructive bg-destructive-soft',
        className,
      )}
    >
      {number !== undefined && (
        <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-lg bg-muted text-sm font-semibold text-muted-foreground">
          {number}
        </span>
      )}
      <span className="min-w-0 flex-1">{children}</span>
      {state === 'right' && <span className="text-sm font-semibold text-success-foreground">Correcta</span>}
      {state === 'wrong' && <span className="text-sm font-semibold text-destructive">Tu respuesta</span>}
    </button>
  );
}
