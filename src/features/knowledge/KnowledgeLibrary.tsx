import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { IpcError } from '@/lib/ipc/core';
import { emptyItem, type CardType, type ItemDetail, type ItemInput } from '@/lib/ipc/knowledge';
import type { SearchQuery } from '@/lib/ipc/organization';
import type { LearningDomain } from '@/lib/ipc/profile';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { CardDetail } from './CardDetail';
import { CardEditor } from './CardEditor';
import { CardTypeEditor } from './CardTypeEditor';
import { LibrarySearch } from './LibrarySearch';
import { ImportExportPanel } from './ImportExportPanel';
import { OrganizePanel } from './OrganizePanel';
import { useCardTypes, useCreateItem, useKnowledgeItem, useUpdateItem } from './useKnowledge';

type View =
  | { kind: 'list' }
  | { kind: 'new' }
  | { kind: 'detail'; id: number }
  | { kind: 'edit'; id: number }
  | { kind: 'types' }
  | { kind: 'organize' }
  | { kind: 'import'; query: SearchQuery | null };

export interface FocusStart {
  itemId: number;
  itemTitle: string;
  domainId: string;
}

export function KnowledgeLibrary({
  initialItemId,
  onStartFocus,
}: { initialItemId?: number | null; onStartFocus?: (start: FocusStart) => void } = {}) {
  const profile = useLearningProfile();
  const [view, setView] = useState<View>(initialItemId ? { kind: 'detail', id: initialItemId } : { kind: 'list' });
  if (profile.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (profile.isError) return <p role="alert" className="text-destructive">{profile.error.message}</p>;
  const domains = profile.data.catalog;
  if (domains.length === 0) return <p>No hay dominios.</p>;

  switch (view.kind) {
    case 'new':
      return (
        <NewCard
          domains={domains}
          onDone={(d) => setView({ kind: 'detail', id: d.id })}
          onCancel={() => setView({ kind: 'list' })}
          onOpen={(id) => setView({ kind: 'detail', id })}
        />
      );
    case 'detail':
      return (
        <Detail
          id={view.id}
          domains={domains}
          onBack={() => setView({ kind: 'list' })}
          onEdit={() => setView({ kind: 'edit', id: view.id })}
          onStartFocus={onStartFocus}
        />
      );
    case 'edit':
      return <EditCard id={view.id} domains={domains} onDone={() => setView({ kind: 'detail', id: view.id })} />;
    case 'types':
      return <TypesView domains={domains} onBack={() => setView({ kind: 'list' })} />;
    case 'organize':
      return <OrganizePanel domains={domains} onBack={() => setView({ kind: 'list' })} />;
    case 'import':
      return (
        <ImportExportPanel
          domains={domains}
          searchQuery={view.query}
          onBack={() => setView({ kind: 'list' })}
          onOpen={(id) => setView({ kind: 'detail', id })}
        />
      );
    default:
      return (
        <LibrarySearch
          domains={domains}
          onOpen={(id) => setView({ kind: 'detail', id })}
          onNew={() => setView({ kind: 'new' })}
          onTypes={() => setView({ kind: 'types' })}
          onOrganize={() => setView({ kind: 'organize' })}
          onImportExport={(query) => setView({ kind: 'import', query })}
        />
      );
  }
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

function NewCard({
  domains,
  onDone,
  onCancel,
  onOpen,
}: {
  domains: LearningDomain[];
  onDone: (d: ItemDetail) => void;
  onCancel: () => void;
  onOpen: (id: number) => void;
}) {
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
        onOpenItem={onOpen}
      />
    </section>
  );
}

function Detail({
  id,
  domains,
  onBack,
  onEdit,
  onStartFocus,
}: {
  id: number;
  domains: LearningDomain[];
  onBack: () => void;
  onEdit: () => void;
  onStartFocus?: (start: FocusStart) => void;
}) {
  const item = useKnowledgeItem(id);
  if (item.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (item.isError) return <p role="alert" className="text-destructive">{item.error.message}</p>;
  const domainName = domains.find((d) => d.id === item.data.content.domainId)?.name ?? item.data.content.domainId;
  const d = item.data;
  return (
    <CardDetail
      item={d}
      domainName={domainName}
      onBack={onBack}
      onEdit={onEdit}
      onStartFocus={onStartFocus && (() => onStartFocus({ itemId: d.id, itemTitle: d.content.title, domainId: d.content.domainId }))}
    />
  );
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
        itemId={d.id}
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
