import { useState } from 'react';
import { Input } from '@/components/ui/field';
import { shortTitle } from '@/features/path/topic';
import { useStarterPath } from '@/features/starter/useStarter';
import { domainClass } from '@/lib/domainTheme';
import { longDay } from '@/lib/text';
import { cn } from '@/lib/utils';
import { shelves } from './documentary';
import { DocumentaryList, type Watching } from './DocumentaryList';
import { useDocumentaries } from './useDocumentaries';

/** The bundled documentaries by area and block of the path. */
export function DocumentaryGallery({ onWatch }: { onWatch: (w: Watching) => void }) {
  const catalog = useDocumentaries();
  const path = useStarterPath();
  const [chosen, setChosen] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [free, setFree] = useState(false);
  if (catalog.isPending || path.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  const error = catalog.error ?? path.error;
  if (error) return <p role="alert" className="text-destructive">{error.message}</p>;
  const { items: all, checkedOn } = catalog.data!;
  const items = free ? all.filter((i) => i.watch) : all;
  const domains = path.data!.domains.filter((d) => all.some((i) => i.domainId === d.domainId));
  const count = (domainId: string, of = items) => of.filter((i) => i.domainId === domainId).length;
  // Opens on the area with the most to see.
  const current = domains.find((d) => d.domainId === chosen) ?? [...domains].sort((a, b) => count(b.domainId, all) - count(a.domainId, all))[0];
  if (!current) return null;
  const topics = new Map(domains.flatMap((d) => d.modules.map((m) => [m.key, shortTitle(m)] as const)));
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
                {d.name} <span className="font-normal">{count(d.domainId)}</span>
              </button>
            );
          })}
        </div>
        <Input aria-label="Buscar documentales" placeholder="Buscar: Pompeya, Guerra Fría…" className="max-w-72" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button
          type="button"
          aria-pressed={free}
          onClick={() => setFree(!free)}
          className={cn('min-h-11 rounded-xl border-2 px-4 text-[15px] font-semibold', free ? 'border-foreground bg-foreground text-background' : 'border-border hover:border-foreground')}
        >
          Solo los gratis
        </button>
      </div>
      {found.length === 0 && <p className="text-muted-foreground">{searching ? `Ningún documental habla de «${query.trim()}».` : 'Ningún documental gratis en esta área.'}</p>}
      <DocumentaryList key={searching ? 'search' : current.domainId} groups={found} folded={!searching} topicOf={(d) => topics.get(d.modules[0]!)} offerResume={false} onWatch={onWatch} />
      <p className="text-sm text-muted-foreground">
        Los vídeos gratuitos están en la web de quien los publica. Enlaces, notas y votos de FilmAffinity se leyeron el {longDay(checkedOn)}: la nota puede haber cambiado desde entonces. Las conferencias, charlas y lecciones no llevan nota.
      </p>
    </section>
  );
}
