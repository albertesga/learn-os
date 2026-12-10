import { useState } from 'react';
import { KnowledgeLibrary } from '@/features/knowledge/KnowledgeLibrary';
import { MethodsExplorer } from '@/features/methods/MethodsExplorer';
import { PracticeHome } from '@/features/practice/PracticeHome';
import { ProfileFlow } from '@/features/onboarding/ProfileFlow';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { AppShell, type Section } from './AppShell';
import { Providers } from './providers';

function Sections() {
  const profile = useLearningProfile();
  const [chosen, setChosen] = useState<Section | null>(null);
  // Until onboarding is finished the profile is the natural starting point.
  const section: Section = chosen ?? (profile.data?.onboardingCompletedAt ? 'library' : 'profile');
  return (
    <AppShell section={section} onNavigate={setChosen}>
      {section === 'library' && <KnowledgeLibrary />}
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
