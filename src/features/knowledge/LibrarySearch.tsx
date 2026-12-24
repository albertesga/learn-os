import { ArrowDownUp, BookOpen, FolderTree, Plus, Search, Settings2, Shapes, SlidersHorizontal, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/field';
import { SOURCE_KIND_LABELS, STATUS_LABELS, STATUSES, type ItemSummary, type KnowledgeStatus, type SourceKind } from '@/lib/ipc/knowledge';
import { snippetParts, type SearchQuery, type SortBy } from '@/lib/ipc/organization';
import type { LearningDomain } from '@/lib/ipc/profile';
import { FillLibrary } from '@/features/starter/FillLibrary';
import { domainClass } from '@/lib/domainTheme';
import { cn } from '@/lib/utils';
import { formatDate, todayIso } from './format';
import { flattenTree } from './tree';
import { useDebounced } from './useDebounced';
import { useCardTypes } from './useKnowledge';
import { AreaTiles } from './AreaTiles';
import { TopicPicker } from './TopicPicker';
import { useCollections, useLibraryAreas, useRecent, useSearch, useTags } from './useOrganization';

type Tab = 'all' | 'recent' | 'favorites';

interface Filters {
  domainId: string;
  cardTypeId: string;
  status: KnowledgeStatus | '';
  tag: string;
  topicId: string;
  collectionId: string;
  sourceKind: SourceKind | '';
  createdFrom: string;
  createdTo: string;
  reviewFrom: string;
  reviewTo: string;
  overdue: boolean;
  includeArchived: boolean;
  sort: SortBy;
}

const EMPTY: Filters = {
  domainId: '',
  cardTypeId: '',
  status: '',
  tag: '',
  topicId: '',
  collectionId: '',
  sourceKind: '',
  createdFrom: '',
  createdTo: '',
  reviewFrom: '',
  reviewTo: '',
  overdue: false,
  includeArchived: false,
  sort: 'relevance',
};

const SORT_LABELS: Record<SortBy, string> = {
  relevance: 'Relevancia',
  updated: 'Última modificación',
  created: 'Fecha de creación',
  title: 'Título',
  next_review: 'Próximo repaso',
  historical_date: 'Fecha histórica',
};

const PAGE = 50;

export function toQuery(text: string, f: Filters, favoritesOnly: boolean, page: number): SearchQuery {
  return {
    text: text.trim() || undefined,
    domainIds: f.domainId ? [f.domainId] : [],
    cardTypeIds: f.cardTypeId ? [Number(f.cardTypeId)] : [],
    statuses: f.status ? [f.status] : [],
    tags: f.tag ? [f.tag] : [],
    topicId: f.topicId ? Number(f.topicId) : null,
    collectionId: f.collectionId ? Number(f.collectionId) : null,
    sourceKinds: f.sourceKind ? [f.sourceKind] : [],
    createdFrom: f.createdFrom || null,
    createdTo: f.createdTo || null,
    reviewFrom: f.reviewFrom || null,
    reviewTo: f.reviewTo || null,
    overdueBefore: f.overdue ? todayIso() : null,
    favoritesOnly,
    includeArchived: f.includeArchived,
    sort: f.sort,
    limit: PAGE,
    offset: page * PAGE,
  };
}

interface Props {
  domains: LearningDomain[];
  onOpen: (id: number) => void;
  onNew: () => void;
  onTypes: () => void;
  onOrganize: () => void;
  /** Opens import/export; receives the current search when it narrows the library. */
  onImportExport?: (query: SearchQuery | null) => void;
}

export function LibrarySearch({ domains, onOpen, onNew, onTypes, onOrganize, onImportExport }: Props) {
  const [tab, setTab] = useState<Tab>('all');
  const [text, setText] = useState('');
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [page, setPage] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [showTools, setShowTools] = useState(false);
  const debounced = useDebounced(text, 200);
  const set = (patch: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(0);
  };
  const query = useMemo(() => toQuery(debounced, filters, tab === 'favorites', page), [debounced, filters, tab, page]);
  const results = useSearch(query, tab !== 'recent');
  const recent = useRecent();
  const types = useCardTypes(filters.domainId || null);
  const tags = useTags();
  const areas = useLibraryAreas();
  const collections = useCollections();
  const flatCollections = useMemo(() => flattenTree(collections.data ?? []), [collections.data]);
  const domainName = (id: string) => domains.find((d) => d.id === id)?.name ?? id;
  const activeFilters = Object.entries(filters).filter(([k, v]) => k !== 'sort' && k !== 'domainId' && k !== 'topicId' && v !== '' && v !== false).length;

  const items: (ItemSummary & { snippet?: string | null })[] = tab === 'recent' ? (recent.data ?? []) : (results.data?.items ?? []);
  const total = tab === 'recent' ? items.length : (results.data?.total ?? 0);
  const error = tab === 'recent' ? recent.error : results.error;
  const narrowed = !!debounced.trim() || activeFilters > 0 || !!filters.domainId || !!filters.topicId;
  const empty = items.length === 0 && !(tab === 'recent' ? recent : results).isPending && !error;

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Tus tarjetas</h1>
        <Button onClick={onNew}>
          <Plus /> Nueva tarjeta
        </Button>
      </div>

      {tab === 'all' && !narrowed && <FillLibrary />}

      <div className="relative">
        <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          aria-label="Buscar en la biblioteca"
          placeholder="Buscar en títulos, explicaciones, ejemplos, fuentes…"
          className="pl-9"
          value={text}
          disabled={tab === 'recent'}
          onChange={(e) => {
            setText(e.target.value);
            setPage(0);
          }}
        />
      </div>

      {tab === 'all' && !!areas.data?.length && (
        <div className="grid gap-3">
          <AreaTiles areas={areas.data} value={filters.domainId} onChange={(domainId) => set({ domainId, topicId: '', cardTypeId: '' })} />
          {filters.domainId && (
            <TopicPicker
              domainId={filters.domainId}
              allLabel={`Todos los temas de ${domainName(filters.domainId)}`}
              value={filters.topicId ? Number(filters.topicId) : null}
              onChange={(id) => set({ topicId: id === null ? '' : String(id) })}
            />
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Vistas" className="flex gap-1">
          {(
            [
              ['all', 'Todas'],
              ['recent', 'Recientes'],
              ['favorites', 'Favoritas'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => {
                setTab(id);
                setPage(0);
              }}
              className={cn('min-h-10 rounded-xl px-4 text-[15px]', tab === id ? 'bg-muted font-semibold' : 'text-muted-foreground hover:bg-muted')}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {tab !== 'recent' && (
            <Button variant="outline" size="sm" aria-expanded={showFilters} onClick={() => setShowFilters((v) => !v)}>
              <SlidersHorizontal /> Filtrar{activeFilters ? ` (${activeFilters})` : ''}
            </Button>
          )}
          <Button variant="outline" size="sm" aria-expanded={showTools} onClick={() => setShowTools((v) => !v)}>
            <Settings2 /> Gestionar
          </Button>
        </div>
      </div>

      {showTools && (
        <div className="flex flex-wrap gap-2 rounded-2xl bg-muted p-4">
          <Button variant="outline" size="sm" onClick={onOrganize}>
            <FolderTree /> Temas y colecciones
          </Button>
          <Button variant="outline" size="sm" onClick={onTypes}>
            <Shapes /> Tipos de tarjeta
          </Button>
          {onImportExport && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onImportExport(tab === 'all' && narrowed ? { ...query, limit: undefined, offset: undefined } : null)}
            >
              <ArrowDownUp /> Importar y exportar
            </Button>
          )}
        </div>
      )}

      {tab !== 'recent' && showFilters && (
          <div className="grid gap-3 rounded-2xl bg-muted p-5 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Tipo">
              {(id) => (
                <Select id={id} value={filters.cardTypeId} onChange={(e) => set({ cardTypeId: e.target.value })}>
                  <option value="">Todos</option>
                  {(types.data ?? []).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                      {!filters.domainId && t.domainId ? ` (${domainName(t.domainId)})` : ''}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Estado">
              {(id) => (
                <Select id={id} value={filters.status} onChange={(e) => set({ status: e.target.value as KnowledgeStatus | '' })}>
                  <option value="">Todos</option>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABELS[s]}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Etiqueta">
              {(id) => (
                <Select id={id} value={filters.tag} onChange={(e) => set({ tag: e.target.value })}>
                  <option value="">Todas</option>
                  {(tags.data ?? []).map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name} ({t.itemCount})
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Colección">
              {(id) => (
                <Select id={id} value={filters.collectionId} onChange={(e) => set({ collectionId: e.target.value })}>
                  <option value="">Todas</option>
                  {flatCollections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.path}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Tipo de fuente">
              {(id) => (
                <Select id={id} value={filters.sourceKind} onChange={(e) => set({ sourceKind: e.target.value as SourceKind | '' })}>
                  <option value="">Todas</option>
                  {Object.entries(SOURCE_KIND_LABELS).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Ordenar por">
              {(id) => (
                <Select id={id} value={filters.sort} onChange={(e) => set({ sort: e.target.value as SortBy })}>
                  {Object.entries(SORT_LABELS).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Creada desde">{(id) => <Input id={id} type="date" value={filters.createdFrom} onChange={(e) => set({ createdFrom: e.target.value })} />}</Field>
            <Field label="Creada hasta">{(id) => <Input id={id} type="date" value={filters.createdTo} onChange={(e) => set({ createdTo: e.target.value })} />}</Field>
            <Field label="Repaso desde">{(id) => <Input id={id} type="date" value={filters.reviewFrom} onChange={(e) => set({ reviewFrom: e.target.value })} />}</Field>
            <Field label="Repaso hasta">{(id) => <Input id={id} type="date" value={filters.reviewTo} onChange={(e) => set({ reviewTo: e.target.value })} />}</Field>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={filters.overdue} onChange={(e) => set({ overdue: e.target.checked })} />
              Repaso vencido
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={filters.includeArchived} onChange={(e) => set({ includeArchived: e.target.checked })} />
              Incluir archivadas
            </label>
            <div className="sm:col-span-2 lg:col-span-4">
              <Button variant="ghost" size="sm" onClick={() => set({ ...EMPTY, domainId: filters.domainId, topicId: filters.topicId })} disabled={activeFilters === 0}>
                Quitar filtros
              </Button>
            </div>
          </div>
      )}

      {error && (
        <p role="alert" className="text-destructive">
          {error.message}
        </p>
      )}
      <p className={cn('text-[15px] text-muted-foreground', empty && 'sr-only')} aria-live="polite">
        {total === 1 ? '1 tarjeta' : `${total} tarjetas`}
      </p>
      {empty && tab === 'favorites' && !debounced && (
        <EmptyState icon={Star} title="Aún no tienes favoritas">
          Abre una tarjeta y pulsa la estrella para tenerla siempre a mano.
        </EmptyState>
      )}
      {empty && tab !== 'favorites' && !narrowed && (
        <EmptyState icon={BookOpen} title="Tu biblioteca está vacía" action={<Button onClick={onNew}>Crear una tarjeta</Button>}>
          Añade los temas incluidos con el botón de arriba o crea tu primera tarjeta.
        </EmptyState>
      )}
      {empty && narrowed && (tab === 'all' || debounced) && (
        <p className="text-muted-foreground">No hay tarjetas con esa búsqueda.</p>
      )}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3" aria-label="Tarjetas">
        {items.map((it) => (
          <li key={it.id} className={domainClass(it.domainId)}>
            <button type="button" onClick={() => onOpen(it.id)} className="flex h-full min-h-36 w-full flex-col justify-between gap-4 rounded-2xl bg-domain-soft p-5 text-left transition-shadow hover:ring-2 hover:ring-domain">
              <span className="block min-w-0">
                <span className="font-display text-lg leading-tight font-semibold">{it.title}</span>
                {it.isFavorite && <Star aria-label="Favorita" className="ml-1.5 inline size-4 fill-domain text-domain" />}
                {it.archivedAt && <span className="ml-2 text-sm text-muted-foreground">(archivada)</span>}
                {it.shortDefinition && !it.snippet && <span className="mt-1 line-clamp-2 text-[15px]">{it.shortDefinition}</span>}
                {it.snippet && (
                  <span className="mt-1 line-clamp-3 text-[15px]" data-testid="snippet">
                    {snippetParts(it.snippet).map((p, i) =>
                      p.match ? (
                        <mark key={i} className="rounded bg-accent px-0.5 text-accent-foreground">
                          {p.text}
                        </mark>
                      ) : (
                        <span key={i}>{p.text}</span>
                      ),
                    )}
                  </span>
                )}
              </span>
              <span className="block text-sm">
                <Memory status={it.status} />
                <span className="mt-1.5 block text-muted-foreground">
                  {filters.domainId ? it.cardTypeLabel : `${domainName(it.domainId)}, ${it.cardTypeLabel.toLowerCase()}`}
                  {it.nextReviewAt && `. Repaso ${formatDate(it.nextReviewAt)}`}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {tab !== 'recent' && total > PAGE && (
        <div className="flex items-center justify-between text-sm">
          <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>
            Anterior
          </Button>
          <span>
            Página {page + 1} de {Math.ceil(total / PAGE)}
          </span>
          <Button variant="outline" size="sm" disabled={(page + 1) * PAGE >= total} onClick={() => setPage(page + 1)}>
            Siguiente
          </Button>
        </div>
      )}
    </section>
  );
}

/** Knowledge status as a bar with one part per state, plus its name. */
function Memory({ status }: { status: KnowledgeStatus }) {
  const at = STATUSES.indexOf(status);
  return (
    <span className="flex items-center gap-2 font-medium text-domain-text">
      <span aria-hidden className="flex gap-1">
        {STATUSES.map((s, i) => (
          <span key={s} className={cn('h-2 w-3 rounded-full', at > 0 && i <= at ? 'bg-domain' : 'bg-domain/20')} />
        ))}
      </span>
      {status === 'captured' ? 'Sin empezar' : STATUS_LABELS[status]}
    </span>
  );
}
