import { Check, ExternalLink, Play, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useOpenVideoSession } from '@/features/video/useVideoSessions';
import { domainClass } from '@/lib/domainTheme';
import type { Documentary } from '@/lib/ipc/documentaries';
import { counted } from '@/lib/plural';
import { longDay } from '@/lib/text';
import { cn } from '@/lib/utils';
import { creditText, durationText, languageLabel, linkOf } from './documentary';
import { useOpenPage, useSavedVideos, useWatchDocumentary } from './useDocumentaries';

export interface Watching {
  sessionId: number;
  sourceId: number;
}

interface Props {
  /** Groups of cards; the ones with a title show it with their count. */
  groups: { title?: string; items: Documentary[] }[];
  /** Shows the questions to look for while watching. */
  detailed?: boolean;
  /** Off when the screen already offers to resume the open session. */
  offerResume?: boolean;
  onWatch: (w: Watching) => void;
}

/** Documentaries as cards. With a video session half done, it is resumed before starting another one. */
export function DocumentaryList({ groups, detailed, offerResume = true, onWatch }: Props) {
  const open = useOpenVideoSession();
  const { ready, watched } = useSavedVideos();
  const watch = useWatchDocumentary();
  const page = useOpenPage();
  const error = watch.error ?? page.error;
  const pending = open.data;
  const cards = (items: Documentary[]) => (
    <ul className={cn('grid gap-4', detailed ? 'lg:grid-cols-2' : 'sm:grid-cols-2 xl:grid-cols-3')}>
      {items.map((d) => (
        <li key={d.key}>
          <Item
            d={d}
            detailed={detailed}
            watched={watched.has(linkOf(d))}
            busy={watch.isPending && watch.variables.key === d.key}
            disabled={!ready || open.isPending || !!pending || watch.isPending}
            onWatch={() => watch.mutate(d, { onSuccess: onWatch })}
            onPage={() => page.mutate(d)}
          />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="grid gap-6">
      {pending && offerResume && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 px-5 py-3">
          <p>
            Tienes a medias <strong>{pending.sourceTitle}</strong>. Termínalo antes de empezar otro.
          </p>
          <Button variant="outline" onClick={() => onWatch({ sessionId: pending.id, sourceId: pending.sourceId })}>
            Retomar
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="rounded-2xl bg-destructive-soft px-5 py-3 text-destructive">
          {error.message}
        </p>
      )}
      {groups.map(({ title, items }) =>
        title ? (
          <section key={title} aria-label={title} className="grid gap-3">
            <h2 className="text-xl font-bold">
              {title} <span className="text-base font-normal text-muted-foreground">{counted(items.length, 'vídeo', 'vídeos')}</span>
            </h2>
            {cards(items)}
          </section>
        ) : (
          <div key="all">{cards(items)}</div>
        ),
      )}
    </div>
  );
}

interface ItemProps {
  d: Documentary;
  detailed?: boolean;
  watched: boolean;
  busy: boolean;
  disabled: boolean;
  onWatch: () => void;
  onPage: () => void;
}

function Item({ d, detailed, watched, busy, disabled, onWatch, onPage }: ItemProps) {
  const language = languageLabel(d);
  return (
    <article aria-label={d.title} className={cn('flex h-full flex-col overflow-hidden rounded-3xl bg-domain-soft', domainClass(d.domainId))}>
      <div className="flex min-h-13 items-center justify-between gap-3 bg-domain px-5 py-3 text-domain-on">
        <span className="font-display text-xl font-bold">{durationText(d)}</span>
        <span className="flex items-center gap-2 text-[15px] font-semibold">
          {watched && (
            <span className="flex items-center gap-1">
              <Check aria-hidden className="size-4" strokeWidth={3} /> Visto
            </span>
          )}
          {language && <span className="rounded-lg border-2 border-current px-2 whitespace-nowrap">{language}</span>}
        </span>
      </div>
      <div className="flex flex-1 flex-col items-start gap-3 p-5">
        <div>
          <h3 className="font-display text-xl leading-tight font-bold text-domain-text">{d.title}</h3>
          <p className="mt-1 text-[15px] text-muted-foreground">{creditText(d)}</p>
        </div>
        <Rating d={d} onPage={onPage} />
        <p>{d.about}</p>
        {detailed && (
          <div>
            <p className="font-semibold">Mientras lo ves, busca:</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {d.questions.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-auto grid gap-3">
          <p className="text-[15px] text-muted-foreground">
            {d.watch
              ? `Gratis en ${d.watch.channel}${d.watch.until ? `, hasta el ${longDay(d.watch.until)}` : ''}.`
              : 'Sin enlace gratuito conocido: mira en su ficha si está en alguna plataforma.'}
          </p>
          <div className="flex flex-wrap gap-2">
            {!d.watch && (
              <Button variant="domain" onClick={onPage} aria-label={`Ver la ficha de ${d.title}`}>
                <ExternalLink /> Ver ficha
              </Button>
            )}
            <Button variant={d.watch ? 'domain' : 'outline'} disabled={disabled} onClick={onWatch} aria-label={`Ver con pausas: ${d.title}`}>
              <Play className="fill-current" /> {busy ? 'Preparando…' : 'Ver con pausas'}
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}

/** Rating and votes of FilmAffinity. For a free video, it is also the way to its page. */
function Rating({ d, onPage }: { d: Documentary; onPage: () => void }) {
  const f = d.filmaffinity;
  if (!f) return <p className="text-[15px] text-muted-foreground">Sin ficha en FilmAffinity</p>;
  const text =
    f.rating === null || f.votes === null ? (
      'Aún sin nota en FilmAffinity'
    ) : (
      <>
        <strong className="text-lg text-domain-text">{f.rating.toLocaleString('es', { minimumFractionDigits: 1 })}</strong> en FilmAffinity, {counted(f.votes, 'voto', 'votos')}
      </>
    );
  return (
    <p className="flex flex-wrap items-center gap-x-2 text-[15px]">
      <Star aria-hidden className="size-4 fill-current text-domain-text" />
      <span>{text}</span>
      {d.watch && (
        <button type="button" onClick={onPage} aria-label={`Ver la ficha de ${d.title}`} className="font-semibold text-domain-text underline underline-offset-4">
          Ver ficha
        </button>
      )}
    </p>
  );
}
