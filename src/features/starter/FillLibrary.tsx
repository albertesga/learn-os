import { Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useFillLibrary, useStarterPath } from './useStarter';

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** What is still missing from the path, with one button to add it all. Hidden when nothing is. */
export function FillLibrary() {
  const path = useStarterPath();
  const fill = useFillLibrary();
  const missing = path.data?.domains.flatMap((d) => d.modules.filter((m) => !m.imported)) ?? [];
  const cards = missing.reduce((n, m) => n + m.cardCount, 0);

  if (fill.isSuccess) {
    const { created, linked } = fill.data;
    return (
      <p role="status" className="rounded-2xl bg-success-soft px-5 py-4 text-success-foreground">
        {count(created, 'tarjeta añadida', 'tarjetas añadidas')}.{linked > 0 && ` ${count(linked, 'ya la tenías', 'ya las tenías')}.`} Irán saliendo poco a poco en tus sesiones.
      </p>
    );
  }
  if (missing.length === 0) return null;
  return (
    <section aria-label="Temas por añadir" className="rounded-2xl bg-neutral-soft p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-xl">
          <h2 className="text-lg font-semibold">
            Te {missing.length === 1 ? 'falta' : 'faltan'} {count(missing.length, 'tema', 'temas')} con {count(cards, 'tarjeta', 'tarjetas')}
          </h2>
          <p className="mt-1 text-muted-foreground">Se guardan sin contar como aprendidas y tus límites diarios no cambian.</p>
        </div>
        <Button onClick={() => fill.mutate()} disabled={fill.isPending}>
          <Layers /> {fill.isPending ? 'Añadiendo…' : fill.isError ? 'Reintentar' : 'Añadir todos los temas'}
        </Button>
      </div>
      {fill.isError && (
        <p role="alert" className="mt-3 text-destructive">
          No se ha añadido ninguna tarjeta. {fill.error.message}
        </p>
      )}
    </section>
  );
}
