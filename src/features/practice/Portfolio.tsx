import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { localDateTime } from './format';
import { usePortfolio } from './usePractice';

/** Own productions (cards of the engine's portfolio types and multi-response attempts). */
export function Portfolio({ domainId }: { domainId: string }) {
  const portfolio = usePortfolio(domainId, true);
  if (portfolio.isPending) return <p className="text-muted-foreground">Cargando portafolio…</p>;
  if (portfolio.isError) return <p role="alert" className="text-destructive">{portfolio.error.message}</p>;
  if (portfolio.data.length === 0) return <p className="text-muted-foreground">Aún no hay producciones propias.</p>;
  return (
    <ul className="space-y-3" aria-label="Portafolio">
      {portfolio.data.map((e) =>
        e.kind === 'card' ? (
          <li key={`c${e.itemId}`}>
            <Card className="space-y-1">
              <CardTitle>{e.title}</CardTitle>
              <CardDescription>
                {e.typeLabel} · {localDateTime(e.createdAt)}
              </CardDescription>
              {e.text && <p className="whitespace-pre-wrap text-sm">{e.text}</p>}
            </Card>
          </li>
        ) : (
          <li key={`p${e.attemptId}`}>
            <Card className="space-y-1">
              <CardTitle>{e.methodLabel}</CardTitle>
              <CardDescription>
                {e.prompt} · {localDateTime(e.occurredAt)}
              </CardDescription>
              <ul className="list-disc pl-5 text-sm">
                {e.texts.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </Card>
          </li>
        ),
      )}
    </ul>
  );
}
