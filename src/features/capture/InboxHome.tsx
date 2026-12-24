import { Archive, ArchiveRestore, ArrowLeft, BookPlus, Clock, Copy, Inbox, Layers, Plus, Trash2, Undo2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/field';
import { Tabs } from '@/components/ui/tabs';
import { IpcError } from '@/lib/ipc/core';
import {
  CAPTURE_KIND_LABELS,
  captureToInput,
  MISSING_LABELS,
  prepareCardFromCapture,
  type Capture,
  type CaptureDetail,
  type CaptureInput,
  type InboxView,
} from '@/lib/ipc/capture';
import type { ItemInput } from '@/lib/ipc/knowledge';
import type { LearningDomain } from '@/lib/ipc/profile';
import { CardEditor } from '@/features/knowledge/CardEditor';
import { formatDate } from '@/features/knowledge/format';
import { useLearningProfile } from '@/features/onboarding/useProfile';
import { CaptureFields } from './CaptureFields';
import { openCapture } from './QuickCapture';
import {
  useArchiveCapture,
  useCaptureDetail,
  useCardFromCapture,
  useDeleteCapture,
  useDuplicates,
  useInbox,
  useMergeCaptures,
  usePostpone,
  useReactivate,
  useSourceFromCapture,
  useUpdateCapture,
} from './useCapture';

const issuesOf = (e: unknown) =>
  e instanceof IpcError ? Object.fromEntries(e.issues.map((i) => [i.path, i.message])) : ({} as Record<string, string>);

const STATUS_TEXT: Record<Capture['status'], string> = {
  pending: 'Pendiente',
  postponed: 'Pospuesta',
  processed: 'Procesada',
  archived: 'Archivada',
  merged: 'Fusionada',
};

interface Props {
  onOpenItem?: (id: number) => void;
  onOpenSource?: (id: number) => void;
}

export function InboxHome({ onOpenItem, onOpenSource }: Props) {
  const profile = useLearningProfile();
  const [view, setView] = useState<InboxView>('pending');
  const [selected, setSelected] = useState<number | null>(null);
  const [merging, setMerging] = useState<number[] | null>(null);
  const list = useInbox(view);
  const domains = profile.data?.catalog ?? [];

  if (selected != null)
    return (
      <CapturePanel
        id={selected}
        domains={domains}
        onBack={() => setSelected(null)}
        onOpenItem={onOpenItem}
        onOpenSource={onOpenSource}
        onSelect={setSelected}
      />
    );

  const counts = list.data?.counts;
  const label = (name: string, n?: number) => (n ? `${name} (${n})` : name);
  const tabs = [
    { id: 'pending' as const, label: label('Pendientes', counts?.pending) },
    { id: 'postponed' as const, label: label('Pospuestas', counts?.postponed) },
    { id: 'processed' as const, label: label('Procesadas', counts?.processed) },
    { id: 'archived' as const, label: label('Archivadas', counts?.archived) },
  ];
  return (
    <section className="space-y-4">
      <h1 className="page-title">Por ordenar</h1>
      <p className="text-muted-foreground">Lo que capturas espera aquí hasta que lo organices. Nada de esto se practica todavía.</p>
      {view === 'pending' && <DuplicatesBanner onMerge={setMerging} />}
      {merging && <MergeDialog ids={merging} onClose={() => setMerging(null)} onDone={(id) => (setMerging(null), setSelected(id))} />}
      <Tabs label="Vistas de lo pendiente" tabs={tabs} value={view} onChange={setView} />
      {list.isError && <p role="alert" className="text-destructive">{list.error.message}</p>}
      {list.data?.items.length === 0 &&
        (view === 'pending' ? (
          <EmptyState icon={Inbox} title="Nada por ordenar" action={<Button onClick={openCapture}>Capturar algo</Button>}>
            Cuando oigas una expresión, leas un dato o se te ocurra una idea, guárdalo en dos segundos con ⌘⇧K. Aquí decides después si se convierte en tarjeta.
          </EmptyState>
        ) : (
          <p className="text-muted-foreground">Nada por aquí.</p>
        ))}
      <ul className="space-y-2" aria-label="Capturas">
        {list.data?.items.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => setSelected(c.id)} className="w-full rounded-md border bg-card p-3 text-left hover:bg-muted">
              <span className="block font-medium">{c.title || firstLine(c.content)}</span>
              <span className="block text-xs text-muted-foreground">
                {CAPTURE_KIND_LABELS[c.kind]}
                {c.domainId ? ` · ${domains.find((d) => d.id === c.domainId)?.name ?? c.domainId}` : ''} · {formatDate(c.createdAt)}
                {c.status === 'postponed' && c.postponedUntil ? ` · hasta ${c.postponedUntil}` : ''}
                {c.status === 'merged' ? ' · Fusionada' : ''}
                {c.cardCount > 0 ? ` · ${c.cardCount} tarjeta(s)` : ''}
              </span>
              {(view === 'pending' || view === 'postponed') && c.missing.length > 0 && (
                <span className="mt-1 block text-xs text-warning-foreground">Falta: {c.missing.map((m) => MISSING_LABELS[m]).join(', ')}</span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

const firstLine = (s: string) => {
  const l = s.trim().split('\n')[0] ?? '';
  return l.length > 120 ? `${l.slice(0, 120)}…` : l;
};

function DuplicatesBanner({ onMerge }: { onMerge: (ids: number[]) => void }) {
  const dups = useDuplicates();
  if (!dups.data?.length) return null;
  return (
    <div role="region" aria-label="Posibles duplicados" className="space-y-2 rounded-md border border-warning/40 bg-warning-soft p-3 text-sm">
      <p className="flex items-center gap-1.5 font-medium">
        <Copy aria-hidden className="size-4" /> Posibles duplicados
      </p>
      <ul className="space-y-1">
        {dups.data.map((g) => (
          <li key={g.join('-')} className="flex items-center justify-between gap-2">
            <span>{g.length} capturas parecidas</span>
            <Button size="sm" variant="outline" onClick={() => onMerge(g)}>
              <Layers /> Revisar y fusionar
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MergeItem({ id }: { id: number }) {
  const d = useCaptureDetail(id);
  if (!d.data) return <span>…</span>;
  const c = d.data.capture;
  return (
    <span>
      <span className="font-medium">{c.title || firstLine(c.content)}</span>
      <span className="text-muted-foreground"> · {CAPTURE_KIND_LABELS[c.kind]}{c.url ? ` · ${c.url}` : ''}</span>
    </span>
  );
}

function MergeDialog({ ids, onClose, onDone }: { ids: number[]; onClose: () => void; onDone: (id: number) => void }) {
  const [target, setTarget] = useState(ids[0]!);
  const [included, setIncluded] = useState<number[]>(ids);
  const merge = useMergeCaptures();
  const others = included.filter((i) => i !== target);
  return (
    <div role="dialog" aria-label="Fusionar capturas" className="space-y-3 rounded-md border bg-card p-4 text-sm">
      <p className="font-medium">Elige la captura que se conserva</p>
      <p className="text-xs text-muted-foreground">Las demás pasan a «Fusionada»: su contenido se añade a las notas de la elegida y no se borran.</p>
      <ul className="space-y-1">
        {ids.map((id) => (
          <li key={id} className="flex items-center gap-2">
            <input type="radio" name="merge-target" aria-label={`Conservar ${id}`} checked={target === id} onChange={() => setTarget(id)} />
            <input
              type="checkbox"
              aria-label={`Incluir ${id}`}
              checked={included.includes(id)}
              disabled={target === id}
              onChange={(e) => setIncluded((l) => (e.target.checked ? [...l, id] : l.filter((x) => x !== id)))}
            />
            <MergeItem id={id} />
          </li>
        ))}
      </ul>
      {merge.error && <p role="alert" className="text-destructive">{merge.error.message}</p>}
      <div className="flex gap-2">
        <Button size="sm" disabled={!others.length || merge.isPending} onClick={() => merge.mutate({ targetId: target, otherIds: others }, { onSuccess: () => onDone(target) })}>
          Fusionar {others.length} en la elegida
        </Button>
        <Button size="sm" variant="ghost" onClick={onClose}>
          Cancelar
        </Button>
      </div>
    </div>
  );
}

function CapturePanel({
  id,
  domains,
  onBack,
  onOpenItem,
  onOpenSource,
  onSelect,
}: {
  id: number;
  domains: LearningDomain[];
  onBack: () => void;
  onOpenItem?: (id: number) => void;
  onOpenSource?: (id: number) => void;
  onSelect: (id: number) => void;
}) {
  const detail = useCaptureDetail(id);
  const [converting, setConverting] = useState(false);
  if (detail.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (detail.isError) return <p role="alert" className="text-destructive">{detail.error.message}</p>;
  if (converting) return <ConvertToCard detail={detail.data} domains={domains} onDone={() => setConverting(false)} />;
  return (
    <CaptureEditor
      key={detail.data.capture.updatedAt}
      detail={detail.data}
      domains={domains}
      onBack={onBack}
      onConvert={() => setConverting(true)}
      onOpenItem={onOpenItem}
      onOpenSource={onOpenSource}
      onSelect={onSelect}
    />
  );
}

function CaptureEditor({
  detail,
  domains,
  onBack,
  onConvert,
  onOpenItem,
  onOpenSource,
  onSelect,
}: {
  detail: CaptureDetail;
  domains: LearningDomain[];
  onBack: () => void;
  onConvert: () => void;
  onOpenItem?: (id: number) => void;
  onOpenSource?: (id: number) => void;
  onSelect: (id: number) => void;
}) {
  const c = detail.capture;
  const [draft, setDraft] = useState<CaptureInput>(() => captureToInput(c));
  const [example, setExample] = useState('');
  const [until, setUntil] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const update = useUpdateCapture();
  const postpone = usePostpone();
  const reactivate = useReactivate();
  const archive = useArchiveCapture();
  const del = useDeleteCapture();
  const mkSource = useSourceFromCapture();
  const merged = c.status === 'merged';
  const error = update.error ?? postpone.error ?? archive.error ?? del.error ?? mkSource.error ?? reactivate.error;

  const save = (e: FormEvent) => {
    e.preventDefault();
    update.mutate({ id: c.id, input: { ...draft, examples: draft.examples.map((x) => x.trim()).filter(Boolean) } });
  };

  return (
    <section className="space-y-5">
      <div>
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft /> Por ordenar
        </Button>
        <h1 className="page-title mt-1">{c.title || firstLine(c.content)}</h1>
        <p className="text-sm text-muted-foreground">
          {STATUS_TEXT[c.status]} · {CAPTURE_KIND_LABELS[c.kind]} · capturada el {formatDate(c.createdAt)}
          {c.postponedUntil ? ` · pospuesta hasta ${c.postponedUntil}` : ''}
        </p>
        {merged && c.mergedIntoId != null && (
          <p className="text-sm">
            Fusionada en{' '}
            <button type="button" className="underline" onClick={() => onSelect(c.mergedIntoId!)}>
              otra captura
            </button>
            .
          </p>
        )}
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error.message}</p>}
      {detail.duplicateIds.length > 0 && (
        <p className="text-sm text-warning-foreground">Posible duplicado de {detail.duplicateIds.length} captura(s). Revísalo en Por ordenar.</p>
      )}

      {!merged && (
        <div className="flex flex-wrap gap-2">
          <Button onClick={onConvert}>
            <BookPlus /> Convertir en tarjeta
          </Button>
          {c.sourceId == null ? (
            <Button variant="outline" onClick={() => mkSource.mutate(c.id)} disabled={mkSource.isPending}>
              <Plus /> Crear fuente
            </Button>
          ) : (
            <Button variant="outline" onClick={() => onOpenSource?.(c.sourceId!)}>
              Ver fuente: {c.sourceTitle}
            </Button>
          )}
          {c.status === 'archived' || c.status === 'postponed' ? (
            <Button variant="outline" onClick={() => (c.status === 'archived' ? archive.mutate({ id: c.id, archived: false }) : reactivate.mutate(c.id))}>
              {c.status === 'archived' ? <ArchiveRestore /> : <Undo2 />} {c.status === 'archived' ? 'Restaurar' : 'Volver a pendientes'}
            </Button>
          ) : (
            <Button variant="outline" onClick={() => archive.mutate({ id: c.id, archived: true })}>
              <Archive /> Archivar
            </Button>
          )}
          {c.cardCount > 0 ? (
            <span className="self-center text-xs text-muted-foreground">
              Generó tarjetas: no se puede eliminar, solo archivar (conserva su procedencia).
            </span>
          ) : confirmDelete ? (
            <span className="flex items-center gap-2 text-sm">
              ¿Eliminar definitivamente?
              <Button size="sm" variant="outline" onClick={() => del.mutate(c.id, { onSuccess: onBack })}>
                Sí, eliminar
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
                No
              </Button>
            </span>
          ) : (
            <Button variant="ghost" onClick={() => setConfirmDelete(true)}>
              <Trash2 /> Eliminar
            </Button>
          )}
        </div>
      )}
      {(c.status === 'pending' || c.status === 'postponed') && c.cardCount === 0 && (
        <div className="flex flex-wrap items-end gap-2 rounded-md border p-3">
          <Field label="Posponer hasta (opcional)">
            {(fid) => <Input id={fid} type="date" value={until} onChange={(e) => setUntil(e.target.value)} />}
          </Field>
          <Button variant="outline" onClick={() => postpone.mutate({ id: c.id, until: until || null })}>
            <Clock /> Posponer
          </Button>
        </div>
      )}

      {detail.cards.length > 0 && (
        <div>
          <h2 className="font-semibold">Tarjetas creadas desde esta captura</h2>
          <ul className="mt-1 space-y-1 text-sm">
            {detail.cards.map((k) => (
              <li key={k.itemId}>
                <button type="button" className="underline" onClick={() => onOpenItem?.(k.itemId)}>
                  {k.title}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <form onSubmit={save} className="space-y-4" noValidate>
        <fieldset disabled={merged} className="space-y-4">
          <CaptureFields value={draft} onChange={setDraft} domains={domains} errors={issuesOf(update.error)} expanded />
          <Field label="Notas">
            {(fid) => (
              <textarea id={fid} className="min-h-20 w-full rounded-md border bg-card px-3 py-2 text-sm" value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
            )}
          </Field>
          <div className="space-y-2">
            <p className="text-sm font-medium">Ejemplos</p>
            {draft.examples.length > 0 && (
              <ul className="space-y-1 text-sm">
                {draft.examples.map((x, i) => (
                  <li key={i} className="flex items-center justify-between gap-2 rounded-md border px-2 py-1">
                    <span>{x}</span>
                    <Button variant="ghost" size="icon" aria-label={`Quitar ejemplo ${i + 1}`} onClick={() => setDraft({ ...draft, examples: draft.examples.filter((_, j) => j !== i) })}>
                      <Trash2 />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex gap-2">
              <Input aria-label="Nuevo ejemplo" value={example} onChange={(e) => setExample(e.target.value)} />
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (example.trim()) setDraft({ ...draft, examples: [...draft.examples, example.trim()] });
                  setExample('');
                }}
              >
                <Plus /> Añadir ejemplo
              </Button>
            </div>
          </div>
          <Button type="submit" disabled={update.isPending}>
            Guardar cambios
          </Button>
          {update.isSuccess && <span role="status" className="ml-2 text-sm text-muted-foreground">Guardado</span>}
        </fieldset>
      </form>
    </section>
  );
}

function ConvertToCard({ detail, domains, onDone }: { detail: CaptureDetail; domains: LearningDomain[]; onDone: () => void }) {
  const c = detail.capture;
  const [domainId, setDomainId] = useState(c.domainId ?? detail.suggestedDomainId ?? '');
  const [prepared, setPrepared] = useState<ItemInput | null>(null);
  const [prepError, setPrepError] = useState('');
  const create = useCardFromCapture();

  const prepare = async () => {
    setPrepError('');
    try {
      setPrepared(await prepareCardFromCapture(c.id, domainId || null));
    } catch (e) {
      setPrepError(e instanceof Error ? e.message : 'No se pudo preparar la tarjeta');
    }
  };

  if (!prepared)
    return (
      <section className="space-y-4">
        <h1 className="page-title">Convertir en tarjeta</h1>
        <p className="text-sm text-muted-foreground">
          Se abrirá el editor con los datos de la captura. Revísalos y completa lo que quieras: no se guarda nada hasta que pulses «Crear tarjeta».
        </p>
        <Field label="Dominio de la tarjeta" error={prepError || undefined}>
          {(id) => (
            <Select id={id} value={domainId} onChange={(e) => setDomainId(e.target.value)}>
              <option value="">Elige un dominio…</option>
              {domains.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <div className="flex gap-2">
          <Button disabled={!domainId} onClick={() => void prepare()}>
            Abrir editor
          </Button>
          <Button variant="ghost" onClick={onDone}>
            Cancelar
          </Button>
        </div>
      </section>
    );

  return (
    <section className="space-y-4">
      <h1 className="page-title">Nueva tarjeta desde captura</h1>
      {create.error && <p role="alert" className="text-sm text-destructive">{create.error.message}</p>}
      <CardEditor
        initial={prepared}
        domains={domains}
        errors={issuesOf(create.error)}
        submitting={create.isPending}
        submitLabel="Crear tarjeta"
        onSubmit={(input) => create.mutate({ captureId: c.id, input }, { onSuccess: onDone })}
        onCancel={onDone}
      />
    </section>
  );
}
