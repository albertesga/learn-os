import { Inbox, Zap } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Button } from '@/components/ui/button';
import { IpcError } from '@/lib/ipc/core';
import { emptyCapture, type CaptureInput } from '@/lib/ipc/capture';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { CaptureFields } from './CaptureFields';
import { useCreateCapture } from './useCapture';
import { cn } from '@/lib/utils';
import { RAIL_BUTTON } from '@/components/ui/rail';

const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** True for ⌘⇧K (Ctrl+Shift+K outside macOS). */
export function isCaptureShortcut(e: { key: string; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean }) {
  return e.shiftKey && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
}

/** Rail button + window shortcut that open the quick capture dialog. Saving never leaves the current section. */
const OPEN_EVENT = 'learn-os:capture';
/** Opens the capture dialog from any screen, as the button of the rail and the shortcut do. */
export const openCapture = () => window.dispatchEvent(new Event(OPEN_EVENT));

export function QuickCapture() {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (isCaptureShortcut(e)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, []);
  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 3000);
    return () => clearTimeout(t);
  }, [saved]);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-keyshortcuts={isMac() ? 'Meta+Shift+K' : 'Control+Shift+K'}
        className={cn(RAIL_BUTTON, 'bg-accent text-accent-foreground hover:bg-accent/85')}
      >
        <Zap aria-hidden className="size-6" />
        Capturar
      </button>
      {saved && (
        <span role="status" className="fixed bottom-5 left-30 z-40 flex items-center gap-2 rounded-xl bg-primary px-4 py-3 font-medium text-primary-foreground">
          <Inbox aria-hidden className="size-5" /> Guardado en Biblioteca, Por ordenar
        </span>
      )}
      {open && (
        <QuickCaptureDialog
          onClose={() => setOpen(false)}
          onSaved={() => {
            setOpen(false);
            setSaved(true);
          }}
        />
      )}
    </>
  );
}

function QuickCaptureDialog({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const profile = useLearningProfile();
  const create = useCreateCapture();
  const [draft, setDraft] = useState<CaptureInput>(() => emptyCapture());
  const [more, setMore] = useState(false);
  const [localError, setLocalError] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  const errors = create.error instanceof IpcError ? Object.fromEntries(create.error.issues.map((i) => [i.path, i.message])) : {};
  if (localError) errors.content = localError;

  const save = () => {
    if (!draft.content.trim()) {
      setLocalError('Escribe el contenido de la captura');
      return;
    }
    setLocalError('');
    create.mutate(draft, { onSuccess: onSaved });
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    save();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose();
    } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      save();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-[10vh]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Captura rápida" className="w-full max-w-xl rounded-3xl bg-card p-6" onKeyDown={onKeyDown}>
        <form ref={formRef} onSubmit={submit} className="space-y-4" noValidate>
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">Captura rápida</h2>
            <span className="text-xs text-muted-foreground">{isMac() ? '⌘↵' : 'Ctrl+↵'} guardar · Esc cerrar</span>
          </div>
          <CaptureFields value={draft} onChange={setDraft} domains={profile.data?.catalog ?? []} errors={errors} expanded={more} autoFocus />
          {create.error && !Object.keys(errors).length && (
            <p role="alert" className="text-sm text-destructive">
              {create.error.message}
            </p>
          )}
          <div className="flex items-center justify-between gap-2">
            <Button variant="ghost" size="sm" onClick={() => setMore((m) => !m)} aria-expanded={more}>
              {more ? 'Menos opciones' : 'Más opciones'}
            </Button>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={onClose}>
                Cancelar
              </Button>
              <Button type="submit" disabled={create.isPending}>
                Guardar
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
