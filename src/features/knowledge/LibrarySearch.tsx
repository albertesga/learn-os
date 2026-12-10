import { ArrowDownUp, FolderTree, Plus, Search, Settings2, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/field';
import { SOURCE_KIND_LABELS, STATUS_LABELS, STATUSES, type ItemSummary, type KnowledgeStatus, type SourceKind } from '@/lib/ipc/knowledge';
import { snippetParts, type SearchQuery, type SortBy } from '@/lib/ipc/organization';
import type { LearningDomain } from '@/lib/ipc/profile';
import { cn } from '@/lib/utils';
import { formatDate, todayIso } from './format';
import { flattenTree } from './tree';
import { useDebounced } from './useDebounced';
import { useCardTypes } from './useKnowledge';
import { useCollections, useRecent, useSearch, useTags, useTopics } from './useOrganization';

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
  const topics = useTopics();
  const collections = useCollections();
  const flatTopics = useMemo(() => flattenTree(topics.data ?? []), [topics.data]);
  const flatCollections = useMemo(() => flattenTree(collections.data ?? []), [collections.data]);
  const domainName = (id: string) => domains.find((d) => d.id === id)?.name ?? id;
  const activeFilters = Object.entries(filters).filter(([k, v]) => k !== 'sort' && v !== '' && v !== false).length;

  const items: (ItemSummary & { snippet?: string | null })[] = tab === 'recent' ? (recent.data ?? []) : (results.data?.items ?? []);
  const total = tab === 'recent' ? items.length : (results.data?.total ?? 0);
  const error = tab === 'recent' ? recent.error : results.error;

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Biblioteca</h1>
          <p className="text-sm text-muted-foreground">Busca, filtra y organiza tus tarjetas de conocimiento.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {onImportExport && (
            <Button
              variant="outline"
              onClick={() => onImportExport(tab === 'all' && (debounced.trim() || activeFilters > 0) ? { ...query, limit: undefined, offset: undefined } : null)}
            >
              <ArrowDownUp /> Importar / Exportar
            </Button>
          )}
          <Button variant="outline" onClick={onOrganize}>
            <FolderTree /> Organizar
          </Button>
          <Button variant="outline" onClick={onTypes}>
            <Settings2 /> Tipos de tarjeta
          </Button>
          <Button onClick={onNew}>
            <Plus /> Nueva tarjeta
          </Button>
        </div>
      </div>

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

      <div role="tablist" aria-label="Vistas" className="flex gap-1 border-b">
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
            className={cn('-mb-px border-b-2 px-3 py-2 text-sm', tab === id ? 'border-primary font-medium' : 'border-transparent text-muted-foreground')}
          >
            {label}
          </button>
        ))}
      </div>

      {tab !== 'recent' && (
        <details className="rounded-lg border bg-card p-4">
          <summary className="cursor-pointer text-sm font-medium">Filtros{activeFilters ? ` (${activeFilters})` : ''}</summary>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Dominio">
              {(id) => (
                <Select id={id} value={filters.domainId} onChange={(e) => set({ domainId: e.target.value, cardTypeId: '' })}>
                  <option value="">Todos</option>
                  {domains.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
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
            <Field label="Tema">
              {(id) => (
                <Select id={id} value={filters.topicId} onChange={(e) => set({ topicId: e.target.value })}>
                  <option value="">Todos</option>
                  {flatTopics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.path}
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
              <Button variant="ghost" size="sm" onClick={() => set(EMPTY)} disabled={activeFilters === 0}>
                Quitar filtros
              </Button>
            </div>
          </div>
        </details>
      )}

      {error && (
        <p role="alert" className="text-destructive">
          {error.message}
        </p>
      )}
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {total === 1 ? '1 tarjeta' : `${total} tarjetas`}
      </p>
      {items.length === 0 && !results.isPending && (
        <p className="text-muted-foreground">
          {tab === 'all' && !debounced && activeFilters === 0 ? 'Aún no hay tarjetas. Crea la primera con «Nueva tarjeta».' : 'No hay resultados.'}
        </p>
      )}
      <ul className="divide-y rounded-lg border bg-card" aria-label="Tarjetas">
        {items.map((it) => (
          <li key={it.id}>
            <button type="button" onClick={() => onOpen(it.id)} className="flex w-full items-start justify-between gap-4 px-4 py-3 text-left hover:bg-muted">
              <span className="min-w-0">
                <span className="font-medium">{it.title}</span>
                {it.isFavorite && <Star aria-label="Favorita" className="ml-1 inline size-3.5 fill-accent text-accent" />}
                {it.archivedAt && <span className="ml-2 text-xs text-muted-foreground">(archivada)</span>}
                <span className="block text-xs text-muted-foreground">
                  {domainName(it.domainId)} · {it.cardTypeLabel}
                  {it.shortDefinition && ` · ${it.shortDefinition}`}
                </span>
                {it.snippet && (
                  <span className="mt-1 block text-sm text-muted-foreground" data-testid="snippet">
                    {snippetParts(it.snippet).map((p, i) =>
                      p.match ? (
                        <mark key={i} className="rounded bg-accent/40 px-0.5 text-foreground">
                          {p.text}
                        </mark>
                      ) : (
                        <span key={i}>{p.text}</span>
                      ),
                    )}
                  </span>
                )}
              </span>
              <span className="shrink-0 text-right text-xs text-muted-foreground">
                <span className="block font-medium text-foreground">{STATUS_LABELS[it.status]}</span>
                {formatDate(it.updatedAt)}
                {it.nextReviewAt && <span className="block">repaso {formatDate(it.nextReviewAt)}</span>}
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
