import { useQuery } from '@tanstack/react-query';
import { BarChart3, BookOpen, Database, FileText, BookOpenText, CalendarDays, Compass, Dumbbell, FlaskConical, RotateCcw, Inbox, Library, MonitorPlay, Network, Target, Timer, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import { getAppInfo } from '@/lib/ipc/app';
import { QuickCapture } from '@/features/capture/QuickCapture';
import { useInboxCounts } from '@/features/capture/useCapture';
import { cn } from '@/lib/utils';

export type Section = 'plan' | 'starter' | 'inbox' | 'library' | 'sources' | 'focus' | 'review' | 'video' | 'practice' | 'goals' | 'analytics' | 'reports' | 'data' | 'graph' | 'methods' | 'profile';

const NAV: { id: Section; label: string; icon: typeof Library }[] = [
  { id: 'plan', label: 'Plan', icon: CalendarDays },
  { id: 'starter', label: 'Ruta de inicio', icon: Compass },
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

export const SECTION_LABELS = Object.fromEntries(NAV.map((n) => [n.id, n.label])) as Record<Section, string>;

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
  const wide = section === 'plan' || section === 'graph' || section === 'analytics';
  return (
    <div className={cn('min-h-screen', !bare && 'md:flex')}>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground">
        Saltar al contenido
      </a>
      {/* `bare` unmounts the sidebar only; <main> keeps its slot so the children keep their state. */}
      {!bare && (
        <aside className="flex shrink-0 flex-col gap-4 border-b bg-card px-3 py-3 md:sticky md:top-0 md:h-screen md:w-56 md:overflow-y-auto md:border-b-0 md:border-r print:hidden">
          <div className="flex items-center gap-2 px-2 font-semibold tracking-tight">
            <BookOpen aria-hidden className="size-5 text-primary" />
            LEARN OS
          </div>
          {onNavigate && <QuickCapture />}
          {onNavigate && (
            <nav aria-label="Principal" className="flex flex-wrap gap-1 md:flex-col md:flex-nowrap">
              {NAV.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-current={section === id ? 'page' : undefined}
                  onClick={() => onNavigate(id)}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors',
                    section === id ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  <Icon aria-hidden className="size-4" />
                  {label}
                  {id === 'inbox' && !!counts.data?.pending && (
                    <span aria-label={`${counts.data.pending} pendientes`} className="ml-auto rounded-full bg-accent px-1.5 text-xs text-accent-foreground">
                      {counts.data.pending}
                    </span>
                  )}
                </button>
              ))}
            </nav>
          )}
          <span className="px-2 text-xs text-muted-foreground md:mt-auto" data-testid="app-version">
            {info.data ? `v${info.data.appVersion} · esquema ${info.data.schemaVersion}` : null}
          </span>
        </aside>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        {info.isError && (
          <p role="alert" className="border-b border-destructive/40 bg-destructive/5 px-6 py-2 text-sm text-destructive">
            {info.error.message}
          </p>
        )}
        <main id="contenido" tabIndex={-1} className={cn('mx-auto w-full flex-1 focus:outline-none', bare ? 'max-w-none' : cn('px-6 py-8', wide ? 'max-w-6xl' : 'max-w-4xl'))}>
          {children}
        </main>
      </div>
    </div>
  );
}
