import { AppShell } from './AppShell';
import { Providers } from './providers';

export function App() {
  return (
    <Providers>
      <AppShell>
        <p className="text-muted-foreground">Bienvenido a LEARN OS.</p>
      </AppShell>
    </Providers>
  );
}
