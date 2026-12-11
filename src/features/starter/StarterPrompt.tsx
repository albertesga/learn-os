import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useStarterPath } from './useStarter';

/** "Where to start" card for Today: empty-library prompt and the next module per domain. */
export function StarterPrompt({ onOpen }: { onOpen: () => void }) {
  const path = useStarterPath();
  if (!path.data) return null;
  const next = path.data.domains.filter((d) => d.next && d.next.rule !== 'in_progress');
  if (!path.data.libraryEmpty && next.length === 0) return null;
  return (
    <section className="space-y-2 rounded-lg border bg-card p-4" aria-label="Ruta de inicio">
      <p className="flex items-center gap-2 font-semibold">
        <Compass className="size-4" aria-hidden />
        {path.data.libraryEmpty ? 'Aún no tienes tarjetas: empieza por la ruta de inicio' : 'Siguiente módulo de la ruta'}
      </p>
      <ul className="space-y-1 text-sm">
        {next.map((d) => (
          <li key={d.domainId}>
            <span className="font-medium">{d.name}:</span> {d.next!.title} <span className="text-muted-foreground">({d.next!.reason})</span>
          </li>
        ))}
      </ul>
      <Button size="sm" onClick={onOpen}>
        Abrir la ruta de inicio
      </Button>
    </section>
  );
}
