import { Plus, Settings2, Star } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Select } from '@/components/ui/field';
import { IpcError } from '@/lib/ipc/core';
import { emptyItem, STATUS_LABELS, type CardType, type ItemDetail, type ItemInput } from '@/lib/ipc/knowledge';
import type { LearningDomain } from '@/lib/ipc/profile';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { CardDetail } from './CardDetail';
import { CardEditor } from './CardEditor';
import { CardTypeEditor } from './CardTypeEditor';
import { formatDate } from './format';
import { useCardTypes, useCreateItem, useKnowledgeItem, useKnowledgeItems, useUpdateItem } from './useKnowledge';

type View =
  | { kind: 'list' }
  | { kind: 'new' }
  | { kind: 'detail'; id: number }
  | { kind: 'edit'; id: number }
  | { kind: 'types' };

export function KnowledgeLibrary() {
  const profile = useLearningProfile();
  const [view, setView] = useState<View>({ kind: 'list' });
  if (profile.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (profile.isError) return <p role="alert" className="text-destructive">{profile.error.message}</p>;
  const domains = profile.data.catalog;
  if (domains.length === 0) return <p>No hay dominios.</p>;

  switch (view.kind) {
    case 'new':
      return <NewCard domains={domains} onDone={(d) => setView({ kind: 'detail', id: d.id })} onCancel={() => setView({ kind: 'list' })} />;
    case 'detail':
      return <Detail id={view.id} domains={domains} onBack={() => setView({ kind: 'list' })} onEdit={() => setView({ kind: 'edit', id: view.id })} />;
    case 'edit':
      return <EditCard id={view.id} domains={domains} onDone={() => setView({ kind: 'detail', id: view.id })} />;
    case 'types':
      return <TypesView domains={domains} onBack={() => setView({ kind: 'list' })} />;
    default:
      return <List domains={domains} onOpen={(id) => setView({ kind: 'detail', id })} onNew={() => setView({ kind: 'new' })} onTypes={() => setView({ kind: 'types' })} />;
  }
}

function List({ domains, onOpen, onNew, onTypes }: { domains: LearningDomain[]; onOpen: (id: number) => void; onNew: () => void; onTypes: () => void }) {
  const [domainId, setDomainId] = useState('');
  const items = useKnowledgeItems({ domainId: domainId || null });
  const name = (id: string) => domains.find((d) => d.id === id)?.name ?? id;
  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Biblioteca</h1>
          <p className="text-sm text-muted-foreground">Tus tarjetas de conocimiento, de la más reciente a la más antigua.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onTypes}>
            <Settings2 /> Tipos de tarjeta
          </Button>
          <Button onClick={onNew}>
            <Plus /> Nueva tarjeta
          </Button>
        </div>
      </div>
      <div className="max-w-xs">
        <Field label="Filtrar por dominio">
          {(id) => (
            <Select id={id} value={domainId} onChange={(e) => setDomainId(e.target.value)}>
              <option value="">Todos</option>
              {domains.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      {items.isError && <p role="alert" className="text-destructive">{items.error.message}</p>}
      {items.data?.length === 0 && <p className="text-muted-foreground">Aún no hay tarjetas. Crea la primera con «Nueva tarjeta».</p>}
      <ul className="divide-y rounded-lg border bg-card" aria-label="Tarjetas">
        {(items.data ?? []).map((it) => (
          <li key={it.id}>
            <button type="button" onClick={() => onOpen(it.id)} className="flex w-full items-start justify-between gap-4 px-4 py-3 text-left hover:bg-muted">
              <span>
                <span className="font-medium">{it.title}</span>
                {it.isFavorite && <Star aria-label="Favorita" className="ml-1 inline size-3.5 fill-accent text-accent" />}
                <span className="block text-xs text-muted-foreground">
                  {name(it.domainId)} · {it.cardTypeLabel}
                  {it.shortDefinition && ` · ${it.shortDefinition}`}
                </span>
              </span>
              <span className="shrink-0 text-right text-xs text-muted-foreground">
                <span className="block font-medium text-foreground">{STATUS_LABELS[it.status]}</span>
                {formatDate(it.updatedAt)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

const issuesOf = (e: unknown) =>
  e instanceof IpcError ? Object.fromEntries(e.issues.map((i) => [i.path, i.message])) : ({} as Record<string, string>);

function ErrorBanner({ error }: { error: unknown }) {
  if (!error) return null;
  const msg = error instanceof Error ? error.message : 'Error al guardar';
  return (
    <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
      {msg}
    </p>
  );
}

function NewCard({ domains, onDone, onCancel }: { domains: LearningDomain[]; onDone: (d: ItemDetail) => void; onCancel: () => void }) {
  const create = useCreateItem();
  const [initial] = useState<ItemInput>(() => emptyItem(domains[0]!.id, 0));
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Nueva tarjeta</h1>
      <ErrorBanner error={create.error} />
      <CardEditor
        initial={initial}
        domains={domains}
        errors={issuesOf(create.error)}
        submitting={create.isPending}
        submitLabel="Crear tarjeta"
        onSubmit={(input) => create.mutate(input, { onSuccess: onDone })}
        onCancel={onCancel}
      />
    </section>
  );
}

function Detail({ id, domains, onBack, onEdit }: { id: number; domains: LearningDomain[]; onBack: () => void; onEdit: () => void }) {
  const item = useKnowledgeItem(id);
  if (item.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (item.isError) return <p role="alert" className="text-destructive">{item.error.message}</p>;
  const domainName = domains.find((d) => d.id === item.data.content.domainId)?.name ?? item.data.content.domainId;
  return <CardDetail item={item.data} domainName={domainName} onBack={onBack} onEdit={onEdit} />;
}

function EditCard({ id, domains, onDone }: { id: number; domains: LearningDomain[]; onDone: () => void }) {
  const item = useKnowledgeItem(id);
  const update = useUpdateItem();
  if (item.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (item.isError) return <p role="alert" className="text-destructive">{item.error.message}</p>;
  const d = item.data;
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Editar «{d.content.title}»</h1>
      <p className="text-sm text-muted-foreground">Guardar crea la versión {d.currentVersion + 1}; las anteriores se conservan.</p>
      <ErrorBanner error={update.error} />
      <CardEditor
        initial={d.content}
        domains={domains}
        citations={d.citations}
        errors={issuesOf(update.error)}
        submitting={update.isPending}
        submitLabel="Guardar cambios"
        onSubmit={(input) => update.mutate({ id, expectedVersion: d.currentVersion, input }, { onSuccess: onDone })}
        onCancel={onDone}
      />
    </section>
  );
}

function TypesView({ domains, onBack }: { domains: LearningDomain[]; onBack: () => void }) {
  const types = useCardTypes(null);
  const [editing, setEditing] = useState<CardType | 'new' | null>(null);
  const custom = (types.data ?? []).filter((t) => !t.isBuiltin);
  const name = (id: string | null) => (id ? (domains.find((d) => d.id === id)?.name ?? id) : 'Todos los dominios');
  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Tipos de tarjeta</h1>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onBack}>
            Volver
          </Button>
          <Button onClick={() => setEditing('new')}>
            <Plus /> Nuevo tipo
          </Button>
        </div>
      </div>
      {editing && (
        <CardTypeEditor key={editing === 'new' ? 'new' : editing.id} domains={domains} existing={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />
      )}
      <div>
        <h2 className="font-semibold">Tus tipos</h2>
        {custom.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aún no has creado tipos propios.</p>
        ) : (
          <ul className="mt-2 space-y-1">
            {custom.map((t) => (
              <li key={t.id} className="flex items-center justify-between rounded-md border bg-card px-3 py-2 text-sm">
                <span>
                  {t.label} <span className="text-muted-foreground">· {name(t.domainId)} · {t.fields.filter((f) => !f.archived).length} campos</span>
                </span>
                <Button variant="ghost" size="sm" onClick={() => setEditing(t)}>
                  Editar
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <h2 className="font-semibold">Tipos iniciales</h2>
        <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
          {(types.data ?? [])
            .filter((t) => t.isBuiltin)
            .map((t) => (
              <li key={t.id}>
                {t.label} <span className="text-muted-foreground">· {name(t.domainId)}</span>
              </li>
            ))}
        </ul>
      </div>
    </section>
  );
}
