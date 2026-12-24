import { useState } from 'react';
import { Input } from '@/components/ui/field';
import { useStarterPath } from '@/features/starter/useStarter';
import { domainClass } from '@/lib/domainTheme';
import { cn } from '@/lib/utils';
import { shelves } from './documentary';
import { DocumentaryList, type Watching } from './DocumentaryList';
import { useDocumentaries } from './useDocumentaries';

const day = (s: string) => new Date(`${s}T12:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

/** The bundled documentaries by area and block of the path. */
export function DocumentaryGallery({ onWatch }: { onWatch: (w: Watching) => void }) {
  const catalog = useDocumentaries();
  const path = useStarterPath();
  const [chosen, setChosen] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  if (catalog.isPending || path.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  const error = catalog.error ?? path.error;
  if (error) return <p role="alert" className="text-destructive">{error.message}</p>;
  const { items, checkedOn } = catalog.data!;
  const domains = path.data!.domains.filter((d) => items.some((i) => i.domainId === d.domainId));
  const current = domains.find((d) => d.domainId === chosen) ?? domains[0];
  if (!current) return null;
  const searching = query.trim() !== '';
  // A search looks in every area; without one, only the chosen area shows.
  const found = (searching ? domains : [current]).flatMap((d) => shelves(d, items, query).map((s) => ({ title: s.era ?? d.name, items: s.items })));
  return (
    <section aria-label="Documentales por tema" className="grid gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Áreas" className="flex flex-wrap gap-2">
          {domains.map((d) => {
            const on = !searching && d.domainId === current.domainId;
            return (
              <button
                key={d.domainId}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setChosen(d.domainId);
                  setQuery('');
                }}
                className={cn('min-h-11 rounded-xl px-5 text-[15px] font-semibold', domainClass(d.domainId), on ? 'bg-domain text-domain-on' : 'bg-domain-soft text-domain-text hover:ring-2 hover:ring-domain')}
              >
                {d.name} <span className="font-normal">{items.filter((i) => i.domainId === d.domainId).length}</span>
              </button>
            );
          })}
        </div>
        <Input aria-label="Buscar documentales" placeholder="Buscar: Pompeya, Guerra Fría…" className="max-w-72" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      {found.length === 0 && <p className="text-muted-foreground">Ningún documental habla de «{query.trim()}».</p>}
      <DocumentaryList groups={found} offerResume={false} onWatch={onWatch} />
      <p className="text-sm text-muted-foreground">
        Los vídeos están en la web de su autor y se comprobaron el {day(checkedOn)}. Si uno ya no está disponible, prueba otro del mismo tema.
      </p>
    </section>
  );
}
