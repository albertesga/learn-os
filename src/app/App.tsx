import { useQueryClient } from '@tanstack/react-query';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { AnalyticsHome } from '@/features/analytics/AnalyticsHome';
import { InboxHome } from '@/features/capture/InboxHome';
import { useInboxCounts } from '@/features/capture/useCapture';
import { DataHome } from '@/features/data/DataHome';
import type { Watching } from '@/features/documentaries/DocumentaryList';
import { ExercisesHome } from '@/features/exercises/ExercisesHome';
import { FocusHome, type FocusEntry } from '@/features/focus/FocusHome';
import { GoalsHome } from '@/features/goals/GoalsHome';
import { KnowledgeLibrary } from '@/features/knowledge/KnowledgeLibrary';
import { MethodsExplorer } from '@/features/methods/MethodsExplorer';
import { ProfileFlow } from '@/features/onboarding/ProfileFlow';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { Welcome } from '@/features/onboarding/Welcome';
import { PathHome } from '@/features/path/PathHome';
import { CalendarHome } from '@/features/planner/CalendarHome';
import { TimeSettings } from '@/features/planner/TimeSettings';
import { toDateString } from '@/features/planner/dates';
import { ReportsHome } from '@/features/reports/ReportsHome';
import { ReviewHome } from '@/features/review/ReviewHome';
import { ReviewSettingsPanel } from '@/features/review/ReviewSettingsPanel';
import { SessionPlayer } from '@/features/session/SessionPlayer';
import { useComposeRound, useStartLesson } from '@/features/session/useLesson';
import { ExtractionPanel } from '@/features/sources/ExtractionPanel';
import { SourcesHome } from '@/features/sources/SourcesHome';
import { TodayHome } from '@/features/today/TodayHome';
import { VideoSessionsHome } from '@/features/video/VideoSessionsHome';
import type { CalItem } from '@/lib/ipc/calendar';
import { closeAbandonedLesson, type LessonRun, type Round } from '@/lib/ipc/lesson';
import type { Recommendation } from '@/lib/ipc/planning';
import type { LearningProfile } from '@/lib/ipc/profile';
import { useCanSpeak } from '@/lib/speech';
import { AppShell, SECTION_LABELS, useAppInfo, type Section } from './AppShell';
import { Providers } from './providers';
import { TabbedSection } from './TabbedSection';

// The graph library is the heaviest dependency: it loads only when its tab opens.
const GraphHome = lazy(() => import('@/features/graph/GraphHome').then((m) => ({ default: m.GraphHome })));

const TABS = {
  practice: [
    { id: 'exercises', name: 'Ejercicios' },
    { id: 'review', name: 'Repasar' },
    { id: 'custom', name: 'Sesión a medida' },
  ],
  library: [
    { id: 'cards', name: 'Tarjetas' },
    { id: 'inbox', name: 'Por ordenar' },
    { id: 'sources', name: 'Fuentes' },
    { id: 'videos', name: 'Vídeos' },
    { id: 'graph', name: 'Mapa de conexiones' },
  ],
  progress: [
    { id: 'goals', name: 'Resumen' },
    { id: 'evolution', name: 'Evolución' },
    { id: 'reports', name: 'Informes' },
    { id: 'calendar', name: 'Calendario' },
  ],
  settings: [
    { id: 'profile', name: 'Perfil' },
    { id: 'time', name: 'Tiempo y repaso' },
    { id: 'methods', name: 'Métodos' },
    { id: 'data', name: 'Datos y copias' },
  ],
} as const;
type Tabbed = keyof typeof TABS;
type TabOf<S extends Tabbed> = (typeof TABS)[S][number]['id'];
type Place = { section: 'today' | 'learn' } | { [S in Tabbed]: { section: S; tab: TabOf<S> } }[Tabbed];

/** What the target screen opens with (a card, a source, a prefilled session or a domain). */
interface Jump {
  itemId?: number;
  sourceId?: number;
  focus?: FocusEntry;
  domainId?: string;
  /** Topic of the path of `domainId`. */
  moduleKey?: string;
  /** Video session to go on watching. */
  watching?: Watching;
  /** New source of this kind. */
  newSource?: 'video';
}

/** Where the old screen names of the calendar and the recommendations live now. */
const SCREENS: Record<string, Place> = {
  inbox: { section: 'library', tab: 'inbox' },
  graph: { section: 'library', tab: 'graph' },
  video: { section: 'library', tab: 'videos' },
  review: { section: 'practice', tab: 'review' },
  focus: { section: 'practice', tab: 'custom' },
  practice: { section: 'practice', tab: 'exercises' },
  goals: { section: 'progress', tab: 'goals' },
};

type Playing = { kind: 'lesson'; run: LessonRun } | { kind: 'round'; round: Round; name: string; n: number };

function Main({ profile }: { profile: LearningProfile }) {
  const [place, setPlace] = useState<Place>({ section: 'today' });
  // `n` changes on every navigation: the target screen starts afresh with its jump.
  const [jump, setJump] = useState<Jump & { n: number }>({ n: 0 });
  const [playing, setPlaying] = useState<Playing | null>(null);
  const [immersive, setImmersive] = useState(false);
  const onImmersiveChange = useCallback((on: boolean) => setImmersive(on), []);
  const go = (p: Place, j: Jump = {}) => {
    setJump((x) => ({ ...j, n: x.n + 1 }));
    setPlace(p);
  };
  const navigate = (section: Section) => {
    if (section === 'today' || section === 'learn') go({ section });
    else go({ section, tab: TABS[section][0].id } as Place);
  };
  const openItem = (itemId: number) => go({ section: 'library', tab: 'cards' }, { itemId });
  const openSource = (sourceId: number) => go({ section: 'library', tab: 'sources' }, { sourceId });
  const startFocus = (focus: FocusEntry) => go({ section: 'practice', tab: 'custom' }, { focus });
  const openPath = (domainId: string) => go({ section: 'learn' }, { domainId });
  const openTopic = (domainId: string, moduleKey: string) => go({ section: 'learn' }, { domainId, moduleKey });
  const watch = (watching: Watching) => go({ section: 'library', tab: 'videos' }, { watching });
  const startLesson = (run: LessonRun) => setPlaying({ kind: 'lesson', run });

  /** Opens the screen of a calendar item; custom sessions arrive with domain, minutes and card/title prefilled. */
  const launch = (i: CalItem) => {
    if (i.launchScreen === 'focus' && i.domainId) {
      return startFocus({
        domainId: i.domainId,
        minutes: i.minutes ?? undefined,
        objective: i.source === 'planned' ? i.title : undefined,
        itemId: i.linkedKind === 'card' ? (i.linkedId ?? undefined) : undefined,
        itemTitle: i.linkedKind === 'card' ? i.title : undefined,
      });
    }
    const target = SCREENS[i.launchScreen ?? ''];
    if (target) go(target);
  };
  /** Opens what a recommendation points at. Nothing is created: connecting cards only opens the graph. */
  const openRecommendation = (r: Recommendation) => {
    const { screen, targetId } = r.action;
    if (screen === 'card' && targetId !== null) return openItem(targetId);
    if (screen === 'source' && targetId !== null) return openSource(targetId);
    const target = SCREENS[screen];
    if (target) go(target);
  };

  if (playing) return <Player playing={playing} onChange={setPlaying} />;

  const { section } = place;
  const fallback: Section = section === 'today' ? 'library' : 'today';
  return (
    <AppShell section={section} onNavigate={navigate} bare={immersive}>
      {/* A crash in one screen stays inside it: the rail keeps working and the user can leave or retry. */}
      {/* Tabs survive their own changes, or the keyboard focus would be lost with every arrow press. */}
      <ErrorBoundary key={section in TABS ? section : `${section}:${jump.n}`} label={SECTION_LABELS[section]} onLeave={() => navigate(fallback)} leaveLabel={`Ir a ${SECTION_LABELS[fallback]}`}>
        {section === 'today' && (
          <TodayHome
            onStart={startLesson}
            onOpenGoals={() => go(SCREENS.goals!)}
            onOpenPath={openPath}
            onOpenFocus={() => go(SCREENS.focus!)}
            onOpenProfile={() => navigate('settings')}
            onOpenRecommendation={openRecommendation}
          />
        )}
        {section === 'learn' && <PathHome initialDomainId={jump.domainId} initialModuleKey={jump.moduleKey} onStart={startLesson} onWatch={watch} />}
        {place.section === 'practice' && (
          <TabbedSection label="Practicar" tabs={TABS.practice} value={place.tab} onChange={(tab) => go({ section: 'practice', tab })} bare={immersive} resetKey={jump.n}>
            {place.tab === 'exercises' && (
              <ExercisesHome onOpenPath={openPath} onStart={(round, name) => setPlaying({ kind: 'round', round, name, n: 0 })} />
            )}
            {place.tab === 'review' && <ReviewHome onOpenSettings={() => go({ section: 'settings', tab: 'time' })} onOpenExercises={() => go(SCREENS.practice!)} />}
            {place.tab === 'custom' && <FocusHome entry={jump.focus} onImmersiveChange={onImmersiveChange} />}
          </TabbedSection>
        )}
        {place.section === 'library' && (
          <Library tab={place.tab} onTab={(tab) => go({ section: 'library', tab })} resetKey={jump.n}>
            {place.tab === 'cards' && <KnowledgeLibrary initialItemId={jump.itemId} onStartFocus={startFocus} />}
            {place.tab === 'inbox' && <InboxHome onOpenItem={openItem} onOpenSource={openSource} />}
            {place.tab === 'sources' && (
              <SourcesHome
                onOpenItem={openItem}
                initialSourceId={jump.sourceId}
                initialNew={jump.newSource}
                renderExtraction={(d) => <ExtractionPanel detail={d} domains={profile.catalog} onOpenItem={openItem} />}
              />
            )}
            {place.tab === 'videos' && <VideoSessionsHome
                initialSourceId={jump.sourceId}
                initialWatching={jump.watching}
                onOpenTopic={openTopic}
                onOpenItem={openItem}
                onStartFocus={startFocus}
                onAddVideo={() => go({ section: 'library', tab: 'sources' }, { newSource: 'video' })}
              />}
            {place.tab === 'graph' && (
              <Suspense fallback={<p className="text-muted-foreground">Cargando el mapa…</p>}>
                <GraphHome onOpenItem={openItem} />
              </Suspense>
            )}
          </Library>
        )}
        {place.section === 'progress' && (
          <TabbedSection label="Progreso" tabs={TABS.progress} value={place.tab} onChange={(tab) => go({ section: 'progress', tab })} resetKey={jump.n}>
            {place.tab === 'goals' && <GoalsHome onOpenDomain={(domainId) => go({ section: 'progress', tab: 'evolution' }, { domainId })} />}
            {place.tab === 'evolution' && <AnalyticsHome initialDomainId={jump.domainId} />}
            {place.tab === 'reports' && <ReportsHome />}
            {place.tab === 'calendar' && <CalendarHome onLaunch={launch} />}
          </TabbedSection>
        )}
        {place.section === 'settings' && (
          <TabbedSection label="Ajustes" tabs={TABS.settings} value={place.tab} onChange={(tab) => go({ section: 'settings', tab })} resetKey={jump.n}>
            {place.tab === 'profile' && <ProfileFlow />}
            {place.tab === 'time' && (
              <div className="space-y-6">
                <h1 className="page-title">Tiempo y repaso</h1>
                <TimeSettings today={toDateString(new Date())} onOpenProfile={() => go({ section: 'settings', tab: 'profile' })} />
                <ReviewSettingsPanel />
              </div>
            )}
            {place.tab === 'methods' && <MethodsExplorer />}
            {place.tab === 'data' && <DataHome />}
            <Version />
          </TabbedSection>
        )}
      </ErrorBoundary>
    </AppShell>
  );
}

function Library({ tab, onTab, resetKey, children }: { tab: TabOf<'library'>; onTab: (t: TabOf<'library'>) => void; resetKey: number; children: React.ReactNode }) {
  const pending = useInboxCounts().data?.pending;
  return (
    <TabbedSection label="Biblioteca" tabs={TABS.library.map((t) => (t.id === 'inbox' ? { ...t, count: pending } : t))} value={tab} onChange={onTab} resetKey={resetKey}>
      {children}
    </TabbedSection>
  );
}

function Version() {
  const info = useAppInfo();
  return (
    <p className="mt-12 text-sm text-muted-foreground" data-testid="app-version">
      {info.data ? `LEARN OS v${info.data.appVersion} · esquema ${info.data.schemaVersion}` : null}
    </p>
  );
}

/** Full screen session or round. "Again" composes a new one with other questions. */
function Player({ playing, onChange }: { playing: Playing; onChange: (p: Playing | null) => void }) {
  const canSpeak = useCanSpeak();
  const lesson = useStartLesson();
  const round = useComposeRound();
  const exit = () => onChange(null);
  if (playing.kind === 'lesson') {
    const { run } = playing;
    return (
      <SessionPlayer
        key={run.sessionId}
        domainId={run.domainId}
        title={run.title}
        steps={run.steps}
        sessionId={run.sessionId}
        note={run.note}
        onExit={exit}
        onAgain={() => lesson.mutate({ domainId: run.domainId, minutes: 5, audio: canSpeak }, { onSuccess: (r) => onChange({ kind: 'lesson', run: r }) })}
        againBusy={lesson.isPending}
        againError={lesson.error?.message}
      />
    );
  }
  const { round: r, name, n } = playing;
  return (
    <SessionPlayer
      key={`round:${n}`}
      domainId={r.domainId}
      title={name}
      steps={r.steps}
      onExit={exit}
      onAgain={() => round.mutate({ format: r.format, domainId: r.domainId }, { onSuccess: (next) => onChange({ kind: 'round', round: next, name, n: n + 1 }) })}
      againBusy={round.isPending}
      againError={round.error?.message}
    />
  );
}

function Start() {
  const profile = useLearningProfile();
  const qc = useQueryClient();
  const closed = useRef(false);
  useEffect(() => {
    if (closed.current) return;
    closed.current = true;
    // A guided session cut short by an unexpected exit is closed with its time, once per launch.
    closeAbandonedLesson().then(
      (was) => was && void qc.invalidateQueries(),
      (e: unknown) => console.error('No se pudo cerrar la sesión anterior', e),
    );
  }, [qc]);
  if (profile.isPending) return <p className="p-10 text-muted-foreground">Cargando…</p>;
  if (profile.isError) {
    return (
      <div role="alert" className="grid justify-items-start gap-4 p-10">
        <p className="text-destructive">No se pudo abrir tu perfil: {profile.error.message}</p>
        <button type="button" className="font-semibold underline" onClick={() => void profile.refetch()}>
          Reintentar
        </button>
      </div>
    );
  }
  if (!profile.data.onboardingCompletedAt) return <Welcome profile={profile.data} onDone={() => void qc.invalidateQueries()} />;
  return <Main profile={profile.data} />;
}

export function App() {
  return (
    <Providers>
      <ErrorBoundary label="LEARN OS" onLeave={() => window.location.reload()} leaveLabel="Recargar">
        <Start />
      </ErrorBoundary>
    </Providers>
  );
}
