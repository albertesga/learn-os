import { ProfileFlow } from '@/features/onboarding/ProfileFlow';
import { AppShell } from './AppShell';
import { Providers } from './providers';

export function App() {
  return (
    <Providers>
      <AppShell>
        <ProfileFlow />
      </AppShell>
    </Providers>
  );
}
