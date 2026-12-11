import { useCallback, useState } from 'react';
import { FocusHome, type FocusEntry } from '@/features/focus/FocusHome';
import { KnowledgeLibrary } from '@/features/knowledge/KnowledgeLibrary';
import { MethodsExplorer } from '@/features/methods/MethodsExplorer';
import { PracticeHome } from '@/features/practice/PracticeHome';
import { ProfileFlow } from '@/features/onboarding/ProfileFlow';
import { ReviewHome } from '@/features/review/ReviewHome';
import { SourcesHome } from '@/features/sources/SourcesHome';
import { VideoSessionsHome } from '@/features/video/VideoSessionsHome';
import { AnalyticsHome } from '@/features/analytics/AnalyticsHome';
import { DataHome } from '@/features/data/DataHome';
import { ReportsHome } from '@/features/reports/ReportsHome';
import { GoalsHome } from '@/features/goals/GoalsHome';
import { GraphHome } from '@/features/graph/GraphHome';
import { PlannerHome } from '@/features/planner/PlannerHome';
import { StarterPathHome } from '@/features/starter/StarterPathHome';
import type { CalItem } from '@/lib/ipc/calendar';
import type { Recommendation } from '@/lib/ipc/planning';
import { InboxHome } from '@/features/capture/InboxHome';
import { ExtractionPanel } from '@/features/sources/ExtractionPanel';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { AppShell, SECTION_LABELS, type Section } from './AppShell';
import { Providers } from './providers';

function Sections() {
  const profile = useLearningProfile();
  const [chosen, setChosen] = useState<Section | null>(null);
  // Cross-section navigation (e.g. from a source to one of its cards) remounts the target section.
  const [jump, setJump] = useState<{ itemId?: number; sourceId?: number; focus?: FocusEntry; n: number }>({ n: 0 });
  // Distraction-free mode: while a Focus session runs, the shell (navigation, quick capture) is hidden.
  const [immersive, setImmersive] = useState(false);
  const onImmersiveChange = useCallback((on: boolean) => setImmersive(on), []);
  const startFocus = (focus: FocusEntry) => {
    setJump((j) => ({ focus, n: j.n + 1 }));
    setChosen('focus');
  };
  const openItem = (itemId: number) => {
    setJump((j) => ({ itemId, n: j.n + 1 }));
    setChosen('library');
  };
  const openSource = (sourceId: number) => {
    setJump((j) => ({ sourceId, n: j.n + 1 }));
    setChosen('sources');
  };
  /** Opens the screen of a calendar item; Focus entries arrive with domain, minutes and card/title prefilled. */
  const launch = (i: CalItem) => {
    if (i.launchScreen === 'focus' && i.domainId) {
      startFocus({
        domainId: i.domainId,
        minutes: i.minutes ?? undefined,
        objective: i.source === 'planned' ? i.title : undefined,
        itemId: i.linkedKind === 'card' ? (i.linkedId ?? undefined) : undefined,
        itemTitle: i.linkedKind === 'card' ? i.title : undefined,
      });
      return;
    }
    const target = ['inbox', 'review', 'video', 'practice', 'goals'].find((s) => s === i.launchScreen);
    if (target) navigate(target as Section);
  };
  /** Opens what a recommendation points at. Nothing is created: connecting cards only opens the graph. */
  const openRecommendation = (r: Recommendation) => {
    const { screen, targetId } = r.action;
    if (screen === 'card' && targetId !== null) return openItem(targetId);
    if (screen === 'source' && targetId !== null) return openSource(targetId);
    if (['review', 'practice', 'goals', 'graph'].includes(screen)) navigate(screen as Section);
  };
  const navigate = (s: Section) => {
    setJump((j) => ({ n: j.n + 1 }));
    setChosen(s);
  };
  // Until onboarding is finished the profile is the natural starting point.
  const section: Section = chosen ?? (profile.data?.onboardingCompletedAt ? 'library' : 'profile');
  const focus = section === 'focus' && <FocusHome key={jump.n} entry={jump.focus} onImmersiveChange={onImmersiveChange} />;
  // A crash in one screen stays inside it: the sidebar keeps working and the user can leave or retry.
  const fallback: Section = section === 'plan' ? 'library' : 'plan';
  return (
    <AppShell section={section} onNavigate={navigate} bare={immersive && section === 'focus'}>
      <ErrorBoundary
        key={`${section}:${jump.n}`}
        label={SECTION_LABELS[section]}
        onLeave={() => navigate(fallback)}
        leaveLabel={`Ir a ${SECTION_LABELS[fallback]}`}
      >
        {section === 'plan' && <PlannerHome key={jump.n} onLaunch={launch} onOpenRecommendation={openRecommendation} onOpenProfile={() => navigate('profile')} onOpenStarter={() => navigate('starter')} />}
        {section === 'starter' && <StarterPathHome key={jump.n} />}
        {section === 'inbox' && <InboxHome key={jump.n} onOpenItem={openItem} onOpenSource={openSource} />}
        {section === 'library' && <KnowledgeLibrary key={jump.n} initialItemId={jump.itemId} onStartFocus={startFocus} />}
        {section === 'sources' && (
          <SourcesHome
            key={jump.n}
            onOpenItem={openItem}
            initialSourceId={jump.sourceId}
            renderExtraction={(d) => <ExtractionPanel detail={d} domains={profile.data?.catalog ?? []} onOpenItem={openItem} />}
          />
        )}
        {focus}
        {section === 'review' && <ReviewHome key={jump.n} />}
        {section === 'video' && <VideoSessionsHome key={jump.n} initialSourceId={jump.sourceId} onOpenItem={openItem} onStartFocus={startFocus} />}
        {section === 'practice' && <PracticeHome />}
        {section === 'goals' && <GoalsHome />}
        {section === 'analytics' && <AnalyticsHome key={jump.n} />}
        {section === 'reports' && <ReportsHome key={jump.n} />}
        {section === 'data' && <DataHome key={jump.n} />}
        {section === 'graph' && <GraphHome key={jump.n} onOpenItem={openItem} />}
        {section === 'methods' && <MethodsExplorer />}
        {section === 'profile' && <ProfileFlow />}
      </ErrorBoundary>
    </AppShell>
  );
}

export function App() {
  return (
    <Providers>
      <ErrorBoundary label="LEARN OS" onLeave={() => window.location.reload()} leaveLabel="Recargar">
        <Sections />
      </ErrorBoundary>
    </Providers>
  );
}
