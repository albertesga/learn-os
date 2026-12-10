import { ArrowLeft } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/field';
import type { TreeNode } from '@/lib/ipc/organization';
import type { LearningDomain } from '@/lib/ipc/profile';
import { flattenTree } from './tree';
import {
  useCollections,
  useCreateNode,
  useMergeTags,
  useRenameTag,
  useTags,
  useTopics,
  useUpdateNode,
  type TreeKind,
} from './useOrganization';

const errorOf = (e: unknown) => (e instanceof Error ? e.message : null);

/** Management of topics, collections and tags. */
export function OrganizePanel({ domains, onBack }: { domains: LearningDomain[]; onBack: () => void }) {
  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Organizar</h1>
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft /> Biblioteca
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        Temas y colecciones se pueden anidar; una tarjeta puede estar en varios. Asígnalos desde «Editar» en cada tarjeta. Archivar no borra nada.
      </p>
      <div className="grid gap-6 lg:grid-cols-2">
        <TreeManager kind="topic" title="Temas" domains={domains} />
        <TreeManager kind="collection" title="Colecciones" domains={domains} />
      </div>
      <TagManager />
    </section>
  );
}

function TreeManager({ kind, title, domains }: { kind: TreeKind; title: string; domains: LearningDomain[] }) {
  const topics = useTopics();
  const collections = useCollections();
  const data = kind === 'topic' ? topics.data : collections.data;
  const flat = useMemo(() => flattenTree(data ?? []), [data]);
  const create = useCreateNode();
  const [name, setName] = useState('');
  const [parentId, setParentId] = useState('');
  const [domainId, setDomainId] = useState('');
  const noun = kind === 'topic' ? 'tema' : 'colección';

  const submit = (e: FormEvent) => {
    e.preventDefault();
    create.mutate(
      { kind, input: { name, parentId: parentId ? Number(parentId) : null, domainId: kind === 'topic' && domainId ? domainId : null } },
      { onSuccess: () => setName('') },
    );
  };

  return (
    <div className="space-y-3 rounded-lg border bg-card p-4" aria-label={title} role="region">
      <h2 className="font-semibold">{title}</h2>
      <ul className="space-y-1 text-sm">
        {flat.length === 0 && <li className="text-muted-foreground">Sin {kind === 'topic' ? 'temas' : 'colecciones'}.</li>}
        {flat.map((n) => (
          <NodeRow key={n.id} kind={kind} node={n} depth={n.depth} candidates={flat} />
        ))}
      </ul>
      <form onSubmit={submit} className="grid gap-2 sm:grid-cols-2">
        <Field label={`Nuevo ${noun}`}>{(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        <Field label={`Dentro de (${noun})`}>
          {(id) => (
            <Select id={id} value={parentId} onChange={(e) => setParentId(e.target.value)}>
              <option value="">— Nivel superior —</option>
              {flat.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.path}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {kind === 'topic' && (
          <Field label="Dominio del tema">
            {(id) => (
              <Select id={id} value={domainId} onChange={(e) => setDomainId(e.target.value)}>
                <option value="">Transversal</option>
                {domains.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )}
        <div className="flex items-end">
          <Button type="submit" size="sm" disabled={!name.trim() || create.isPending}>
            Crear {noun}
          </Button>
        </div>
      </form>
      {errorOf(create.error) && (
        <p role="alert" className="text-sm text-destructive">
          {errorOf(create.error)}
        </p>
      )}
    </div>
  );
}

function NodeRow({ kind, node, depth, candidates }: { kind: TreeKind; node: TreeNode; depth: number; candidates: (TreeNode & { path: string })[] }) {
  const update = useUpdateNode();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(node.name);
  const [parentId, setParentId] = useState(node.parentId === null ? '' : String(node.parentId));

  const save = (e: FormEvent) => {
    e.preventDefault();
    update.mutate(
      { kind, id: node.id, update: { name, parentId: parentId ? Number(parentId) : null } },
      { onSuccess: () => setEditing(false) },
    );
  };

  return (
    <li style={{ paddingLeft: `${depth * 1.25}rem` }}>
      {editing ? (
        <form onSubmit={save} className="flex flex-wrap items-end gap-2 py-1">
          <Input aria-label={`Nombre de ${node.name}`} className="w-40" value={name} onChange={(e) => setName(e.target.value)} />
          <Select aria-label={`Mover ${node.name}`} className="w-48" value={parentId} onChange={(e) => setParentId(e.target.value)}>
            <option value="">— Nivel superior —</option>
            {candidates
              .filter((c) => c.id !== node.id)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.path}
                </option>
              ))}
          </Select>
          <Button type="submit" size="sm">
            Guardar
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
            Cancelar
          </Button>
          {errorOf(update.error) && (
            <p role="alert" className="w-full text-xs text-destructive">
              {errorOf(update.error)}
            </p>
          )}
        </form>
      ) : (
        <span className="flex items-center justify-between gap-2">
          <span>
            {node.name} <span className="text-muted-foreground">({node.itemCount})</span>
          </span>
          <span className="flex gap-1">
            <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
              Editar
            </Button>
            <Button variant="ghost" size="sm" onClick={() => update.mutate({ kind, id: node.id, update: { archived: true } })}>
              Archivar
            </Button>
          </span>
        </span>
      )}
    </li>
  );
}

function TagManager() {
  const tags = useTags();
  const rename = useRenameTag();
  const merge = useMergeTags();
  const [tagId, setTagId] = useState('');
  const [newName, setNewName] = useState('');
  const [targetId, setTargetId] = useState('');
  const list = tags.data ?? [];

  return (
    <div className="space-y-3 rounded-lg border bg-card p-4" role="region" aria-label="Etiquetas">
      <h2 className="font-semibold">Etiquetas</h2>
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sin etiquetas.</p>
      ) : (
        <p className="flex flex-wrap gap-1">
          {list.map((t) => (
            <span key={t.id} className="rounded-full bg-muted px-2 py-0.5 text-xs">
              {t.name} ({t.itemCount})
            </span>
          ))}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
        <Field label="Etiqueta">
          {(id) => (
            <Select id={id} value={tagId} onChange={(e) => setTagId(e.target.value)}>
              <option value="">Elige…</option>
              {list.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Nuevo nombre">{(id) => <Input id={id} value={newName} onChange={(e) => setNewName(e.target.value)} />}</Field>
        <Button
          size="sm"
          variant="outline"
          disabled={!tagId || !newName.trim()}
          onClick={() => rename.mutate({ id: Number(tagId), name: newName }, { onSuccess: () => setNewName('') })}
        >
          Renombrar
        </Button>
        <Field label="Fusionar en">
          {(id) => (
            <Select id={id} value={targetId} onChange={(e) => setTargetId(e.target.value)}>
              <option value="">Elige…</option>
              {list
                .filter((t) => String(t.id) !== tagId)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
            </Select>
          )}
        </Field>
        <div />
        <Button
          size="sm"
          variant="outline"
          disabled={!tagId || !targetId}
          onClick={() => merge.mutate({ sourceId: Number(tagId), targetId: Number(targetId) }, { onSuccess: () => { setTagId(''); setTargetId(''); } })}
        >
          Fusionar
        </Button>
      </div>
      {(errorOf(rename.error) || errorOf(merge.error)) && (
        <p role="alert" className="text-sm text-destructive">
          {errorOf(rename.error) ?? errorOf(merge.error)}
        </p>
      )}
    </div>
  );
}
