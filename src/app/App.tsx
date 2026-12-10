import { useState } from 'react';
import { KnowledgeLibrary } from '@/features/knowledge/KnowledgeLibrary';
import { MethodsExplorer } from '@/features/methods/MethodsExplorer';
import { PracticeHome } from '@/features/practice/PracticeHome';
import { ProfileFlow } from '@/features/onboarding/ProfileFlow';
import { SourcesHome } from '@/features/sources/SourcesHome';
import { InboxHome } from '@/features/capture/InboxHome';
import { ExtractionPanel } from '@/features/sources/ExtractionPanel';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { AppShell, type Section } from './AppShell';
import { Providers } from './providers';

function Sections() {
  const profile = useLearningProfile();
  const [chosen, setChosen] = useState<Section | null>(null);
  // Cross-section navigation (e.g. from a source to one of its cards) remounts the target section.
  const [jump, setJump] = useState<{ itemId?: number; sourceId?: number; n: number }>({ n: 0 });
  const openItem = (itemId: number) => {
    setJump((j) => ({ itemId, n: j.n + 1 }));
    setChosen('library');
  };
  const openSource = (sourceId: number) => {
    setJump((j) => ({ sourceId, n: j.n + 1 }));
    setChosen('sources');
  };
  const navigate = (s: Section) => {
    setJump((j) => ({ n: j.n + 1 }));
    setChosen(s);
  };
  // Until onboarding is finished the profile is the natural starting point.
  const section: Section = chosen ?? (profile.data?.onboardingCompletedAt ? 'library' : 'profile');
  return (
    <AppShell section={section} onNavigate={navigate}>
      {section === 'inbox' && <InboxHome key={jump.n} onOpenItem={openItem} onOpenSource={openSource} />}
      {section === 'library' && <KnowledgeLibrary key={jump.n} initialItemId={jump.itemId} />}
      {section === 'sources' && (
        <SourcesHome
          key={jump.n}
          onOpenItem={openItem}
          initialSourceId={jump.sourceId}
          renderExtraction={(d) => <ExtractionPanel detail={d} domains={profile.data?.catalog ?? []} onOpenItem={openItem} />}
        />
      )}
      {section === 'practice' && <PracticeHome />}
      {section === 'methods' && <MethodsExplorer />}
      {section === 'profile' && <ProfileFlow />}
    </AppShell>
  );
}

export function App() {
  return (
    <Providers>
      <Sections />
    </Providers>
  );
}
