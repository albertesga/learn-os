import { useQuery } from '@tanstack/react-query';
import { ChartColumn, Dumbbell, Library, Map as MapIcon, Settings, Sun } from 'lucide-react';
import type { ReactNode } from 'react';
import { RAIL_BUTTON } from '@/components/ui/rail';
import { QuickCapture } from '@/features/capture/QuickCapture';
import { getAppInfo } from '@/lib/ipc/app';
import { cn } from '@/lib/utils';

export type Section = 'today' | 'learn' | 'practice' | 'library' | 'progress' | 'settings';

const NAV: { id: Section; label: string; icon: typeof Library }[] = [
  { id: 'today', label: 'Hoy', icon: Sun },
  { id: 'learn', label: 'Aprender', icon: MapIcon },
  { id: 'practice', label: 'Practicar', icon: Dumbbell },
  { id: 'library', label: 'Biblioteca', icon: Library },
  { id: 'progress', label: 'Progreso', icon: ChartColumn },
];
const SETTINGS = { id: 'settings', label: 'Ajustes', icon: Settings } as const;

export const SECTION_LABELS = Object.fromEntries([...NAV, SETTINGS].map((n) => [n.id, n.label])) as Record<Section, string>;

export const useAppInfo = () => useQuery({ queryKey: ['app-info'], queryFn: getAppInfo });

interface Props {
  children: ReactNode;
  section: Section;
  onNavigate: (s: Section) => void;
  /** Distraction-free mode: hides the rail (children keep their state). */
  bare?: boolean;
}

/** Five sections plus Capture and Settings. */
export function AppShell({ children, section, onNavigate, bare = false }: Props) {
  const info = useAppInfo();
  const item = ({ id, label, icon: Icon }: (typeof NAV)[number]) => (
    <button
      key={id}
      type="button"
      aria-current={section === id ? 'page' : undefined}
      onClick={() => onNavigate(id)}
      className={cn(RAIL_BUTTON, section === id ? 'bg-white text-[#171c33]' : 'text-rail-foreground hover:bg-white/10 hover:text-white')}
    >
      <Icon aria-hidden className="size-6" />
      {label}
    </button>
  );
  return (
    <div className={cn('min-h-screen', !bare && 'flex')}>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground">
        Saltar al contenido
      </a>
      {/* `bare` unmounts the rail only; <main> keeps its slot so the children keep their state. */}
      {!bare && (
        <nav aria-label="Principal" className="sticky top-0 flex h-screen w-26 shrink-0 flex-col gap-1 overflow-y-auto bg-rail px-2 py-3 print:hidden">
          <p className="mb-2 text-center font-display text-lg leading-none font-bold text-white">
            LEARN
            <br />
            OS
          </p>
          {NAV.map(item)}
          <div className="mt-auto grid gap-1 pt-3">
            <QuickCapture />
            {item(SETTINGS)}
          </div>
        </nav>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        {info.isError && (
          <p role="alert" className="bg-destructive-soft px-6 py-3 text-destructive">
            {info.error.message}
          </p>
        )}
        <main id="contenido" tabIndex={-1} className="min-w-0 flex-1 focus:outline-none">
          {children}
        </main>
      </div>
    </div>
  );
}
