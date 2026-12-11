import { useQuery } from '@tanstack/react-query';
import { BarChart3, BookOpen, Database, FileText, BookOpenText, CalendarDays, Dumbbell, FlaskConical, RotateCcw, Inbox, Library, MonitorPlay, Network, Target, Timer, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import { getAppInfo } from '@/lib/ipc/app';
import { QuickCapture } from '@/features/capture/QuickCapture';
import { useInboxCounts } from '@/features/capture/useCapture';
import { cn } from '@/lib/utils';

export type Section = 'plan' | 'inbox' | 'library' | 'sources' | 'focus' | 'review' | 'video' | 'practice' | 'goals' | 'analytics' | 'reports' | 'data' | 'graph' | 'methods' | 'profile';

const NAV: { id: Section; label: string; icon: typeof Library }[] = [
  { id: 'plan', label: 'Plan', icon: CalendarDays },
  { id: 'inbox', label: 'Bandeja', icon: Inbox },
  { id: 'library', label: 'Biblioteca', icon: Library },
  { id: 'sources', label: 'Fuentes', icon: BookOpenText },
  { id: 'focus', label: 'Focus', icon: Timer },
  { id: 'review', label: 'Repaso', icon: RotateCcw },
  { id: 'video', label: 'Vídeo', icon: MonitorPlay },
  { id: 'practice', label: 'Practicar', icon: Dumbbell },
  { id: 'goals', label: 'Metas', icon: Target },
  { id: 'analytics', label: 'Progreso', icon: BarChart3 },
  { id: 'reports', label: 'Informes', icon: FileText },
  { id: 'graph', label: 'Grafo', icon: Network },
  { id: 'data', label: 'Datos', icon: Database },
  { id: 'methods', label: 'Métodos', icon: FlaskConical },
  { id: 'profile', label: 'Perfil', icon: UserRound },
];

interface Props {
  children: ReactNode;
  section?: Section;
  onNavigate?: (s: Section) => void;
  /** Distraction-free mode: hides navigation and quick capture (children keep their state). */
  bare?: boolean;
}

export function AppShell({ children, section, onNavigate, bare = false }: Props) {
  const info = useQuery({ queryKey: ['app-info'], queryFn: getAppInfo });
  const counts = useInboxCounts();
  return (
    <div className="flex min-h-screen flex-col">
      {/* `bare` unmounts the header only; <main> keeps its slot so the children keep their state. */}
      {!bare && (
        <header className="flex items-center justify-between border-b bg-card px-6 py-3 print:hidden">
          <div className="flex items-center gap-2 font-semibold tracking-tight">
            <BookOpen aria-hidden className="size-5 text-primary" />
            LEARN OS
          </div>
          {onNavigate && (
            <nav aria-label="Principal" className="flex gap-1">
              {NAV.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-current={section === id ? 'page' : undefined}
                  onClick={() => onNavigate(id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm',
                    section === id ? 'bg-muted font-medium' : 'text-muted-foreground hover:bg-muted',
                  )}
                >
                  <Icon aria-hidden className="size-4" />
                  {label}
                  {id === 'inbox' && !!counts.data?.pending && (
                    <span aria-label={`${counts.data.pending} pendientes`} className="rounded-full bg-accent px-1.5 text-xs text-accent-foreground">
                      {counts.data.pending}
                    </span>
                  )}
                </button>
              ))}
            </nav>
          )}
          {onNavigate && (
            <div className="flex items-center gap-2">
              <QuickCapture />
            </div>
          )}
          <span className="text-xs text-muted-foreground" data-testid="app-version">
            {info.data ? `v${info.data.appVersion} · esquema ${info.data.schemaVersion}` : null}
          </span>
        </header>
      )}
      {info.isError && (
        <p role="alert" className="border-b border-destructive/40 bg-destructive/5 px-6 py-2 text-sm text-destructive">
          {info.error.message}
        </p>
      )}
      <main className={cn('mx-auto w-full flex-1', bare ? 'max-w-none' : 'max-w-4xl px-6 py-8')}>{children}</main>
    </div>
  );
}
