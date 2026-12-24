import { DocumentaryList, type Watching } from './DocumentaryList';
import { useDocumentaries } from './useDocumentaries';

/** Documentaries that go with a topic of the path. Nothing when it has none. */
export function TopicDocumentaries({ moduleKey, onWatch }: { moduleKey: string; onWatch: (w: Watching) => void }) {
  const catalog = useDocumentaries();
  const items = catalog.data?.items.filter((d) => d.modules.includes(moduleKey)) ?? [];
  if (items.length === 0) return null;
  return (
    <section aria-label="Documentales del tema" className="grid gap-4">
      <div>
        <h2 className="text-2xl font-bold">Míralo en vídeo</h2>
        <p className="text-muted-foreground">Con pausas para recordar lo que acabas de ver. Verlo no cuenta como aprendido: después toca practicar las tarjetas.</p>
      </div>
      <DocumentaryList groups={[{ items }]} detailed onWatch={onWatch} />
    </section>
  );
}
