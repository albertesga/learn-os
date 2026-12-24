import { Button } from '@/components/ui/button';
import { shortTitle } from '@/features/path/topic';
import { useStarterPath } from '@/features/starter/useStarter';
import { domainClass } from '@/lib/domainTheme';
import { linkOf } from './documentary';
import { useDocumentaries, useSavedVideoSources } from './useDocumentaries';

/** After a bundled documentary: the topic it goes with, to recall it. Nothing for the user's own videos. */
export function PractiseTopic({ sourceId, onOpenTopic }: { sourceId: number; onOpenTopic: (domainId: string, moduleKey: string) => void }) {
  const url = useSavedVideoSources().data?.find((s) => s.id === sourceId)?.url;
  const d = useDocumentaries().data?.items.find((i) => linkOf(i) === url);
  const topic = useStarterPath()
    .data?.domains.find((x) => x.domainId === d?.domainId)
    ?.modules.find((m) => m.key === d?.modules[0]);
  if (!d || !topic) return null;
  return (
    <section aria-label="Siguiente paso" className={`flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-domain-soft p-6 ${domainClass(d.domainId)}`}>
      <div>
        <h2 className="text-xl font-bold text-domain-text">Ahora, recuérdalo</h2>
        <p>
          Practica las {topic.cardCount} tarjetas de «{shortTitle(topic)}» mientras lo tienes fresco.
        </p>
      </div>
      <Button variant="domain" onClick={() => onOpenTopic(d.domainId, topic.key)}>
        Ir al tema
      </Button>
    </section>
  );
}
