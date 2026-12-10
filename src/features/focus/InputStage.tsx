import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { CardDetail } from '@/features/knowledge/CardDetail';
import { CardEditor } from '@/features/knowledge/CardEditor';
import { useCreateItem, useKnowledgeItem, useUpdateItem } from '@/features/knowledge/useKnowledge';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { IpcError } from '@/lib/ipc/core';
import type { FocusSession, ScopeItem } from '@/lib/ipc/focus';
import { emptyItem } from '@/lib/ipc/knowledge';
import { useMarkItem, useScopeItems } from './useFocus';

const issuesOf = (e: unknown) =>
  e instanceof IpcError ? Object.fromEntries(e.issues.map((i) => [i.path, i.message])) : ({} as Record<string, string>);

type Mode = { kind: 'list' } | { kind: 'view'; id: number } | { kind: 'edit'; id: number } | { kind: 'new' };

/** Input stage: study new cards of the scope (new first, limited) or create cards with the normal editor. */
export function InputStage({ session: s }: { session: FocusSession }) {
  const [mode, setMode] = useState<Mode>({ kind: 'list' });
  const scope = useScopeItems(s.id);
  const mark = useMarkItem();
  const back = () => setMode({ kind: 'list' });

  if (mode.kind === 'new') return <NewCard session={s} onDone={back} />;
  if (mode.kind === 'view') return <ViewCard id={mode.id} onBack={back} onEdit={() => setMode({ kind: 'edit', id: mode.id })} />;
  if (mode.kind === 'edit') return <EditCard id={mode.id} onDone={() => setMode({ kind: 'view', id: mode.id })} />;

  const row = (it: ScopeItem) => (
    <li key={it.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-2 text-sm">
      <div className="min-w-0">
        <span className="font-medium">{it.title}</span> <span className="text-muted-foreground">· {it.typeLabel}</span>
        {it.shortDefinition && <p className="text-muted-foreground">{it.shortDefinition}</p>}
      </div>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => setMode({ kind: 'view', id: it.id })} aria-label={`Abrir ${it.title}`}>
          Abrir
        </Button>
        {it.studied ? (
          <span className="self-center text-xs text-muted-foreground">Estudiada</span>
        ) : (
          <Button size="sm" onClick={() => mark.mutate({ sessionId: s.id, itemId: it.id, role: 'studied' })} aria-label={`Marcar ${it.title} como estudiada`}>
            Marcar estudiada
          </Button>
        )}
      </div>
    </li>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Lee y estudia el material nuevo. Marcarlo como estudiado no cuenta como práctica ni recuperación.</p>
        <Button variant="outline" size="sm" onClick={() => setMode({ kind: 'new' })}>
          Nueva tarjeta
        </Button>
      </div>
      {mark.error && (
        <p role="alert" className="text-sm text-destructive">
          {mark.error.message}
        </p>
      )}
      {scope.isPending && <p className="text-muted-foreground">Cargando tarjetas…</p>}
      {scope.data && (
        <>
          <section aria-label="Tarjetas nuevas" className="space-y-2">
            <h2 className="font-semibold">
              Nuevas ({scope.data.newItems.length} de {scope.data.newTotal}; máximo {scope.data.maxNewConcepts} por sesión)
            </h2>
            {scope.data.newItems.length === 0 && <p className="text-sm text-muted-foreground">No hay tarjetas nuevas en el ámbito de la sesión.</p>}
            <ul className="space-y-2">{scope.data.newItems.map(row)}</ul>
          </section>
          {scope.data.otherItems.length > 0 && (
            <section aria-label="Otras tarjetas" className="space-y-2">
              <h2 className="font-semibold">Ya practicadas</h2>
              <ul className="space-y-2">{scope.data.otherItems.map(row)}</ul>
            </section>
          )}
        </>
      )}
      {s.created.length > 0 && (
        <Card>
          <CardTitle>Creadas en esta sesión</CardTitle>
          <CardDescription>{s.created.map((c) => c.title).join(', ')}</CardDescription>
        </Card>
      )}
    </div>
  );
}

function ViewCard({ id, onBack, onEdit }: { id: number; onBack: () => void; onEdit: () => void }) {
  const item = useKnowledgeItem(id);
  const profile = useLearningProfile();
  if (item.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (item.isError) return <p role="alert" className="text-destructive">{item.error.message}</p>;
  const domainName = profile.data?.catalog.find((d) => d.id === item.data.content.domainId)?.name ?? item.data.content.domainId;
  return <CardDetail item={item.data} domainName={domainName} onBack={onBack} onEdit={onEdit} />;
}

function EditCard({ id, onDone }: { id: number; onDone: () => void }) {
  const item = useKnowledgeItem(id);
  const update = useUpdateItem();
  const profile = useLearningProfile();
  if (item.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (item.isError) return <p role="alert" className="text-destructive">{item.error.message}</p>;
  const d = item.data;
  return (
    <CardEditor
      initial={d.content}
      itemId={d.id}
      domains={profile.data?.catalog ?? []}
      citations={d.citations}
      errors={issuesOf(update.error)}
      submitting={update.isPending}
      submitLabel="Guardar cambios"
      onSubmit={(input) => update.mutate({ id, expectedVersion: d.currentVersion, input }, { onSuccess: onDone })}
      onCancel={onDone}
    />
  );
}

/** The normal card editor, with the session's domain and topic prefilled; the card is then linked. */
function NewCard({ session: s, onDone }: { session: FocusSession; onDone: () => void }) {
  const create = useCreateItem();
  const mark = useMarkItem();
  const profile = useLearningProfile();
  const [initial] = useState(() => ({ ...emptyItem(s.domainId, 0), topicIds: s.topicId ? [s.topicId] : [] }));
  const [otherDomain, setOtherDomain] = useState<string | null>(null);
  const error = create.error ?? mark.error;
  if (otherDomain) {
    return (
      <Card role="status" className="space-y-2">
        <CardTitle>Tarjeta creada en otro dominio</CardTitle>
        <CardDescription>«{otherDomain}» está en la biblioteca, pero no se enlaza a esta sesión porque no es de {s.domainName}.</CardDescription>
        <div>
          <Button onClick={onDone}>Volver</Button>
        </div>
      </Card>
    );
  }
  return (
    <section className="space-y-3" aria-label="Nueva tarjeta">
      <h2 className="text-lg font-semibold">Nueva tarjeta</h2>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error.message}
        </p>
      )}
      <CardEditor
        initial={initial}
        domains={profile.data?.catalog ?? []}
        errors={issuesOf(create.error)}
        submitting={create.isPending || mark.isPending}
        submitLabel="Crear tarjeta"
        onSubmit={(input) =>
          create.mutate(input, {
            onSuccess: (d) =>
              d.content.domainId === s.domainId
                ? mark.mutate({ sessionId: s.id, itemId: d.id, role: 'created' }, { onSuccess: onDone })
                : setOtherDomain(d.content.title),
          })
        }
        onCancel={onDone}
      />
    </section>
  );
}
