import { ChevronDown, ChevronRight, Download, Sparkles } from 'lucide-react';
import { Fragment, useState } from 'react';
import { Button } from '@/components/ui/button';
import { DUPLICATE_LABELS, type Decision, type ImportPreview, type ImportSummary } from '@/lib/ipc/import';
import { STATUS_LABELS, type KnowledgeStatus } from '@/lib/ipc/knowledge';
import type { DomainPath, ModuleStatus, StarterSelection } from '@/lib/ipc/starterPack';
import { useCancelStarter, useCommitStarter, useModuleCards, usePreviewStarter, useStarterPath } from './useStarter';

interface Props {
  /** Domain to open first (e.g. from the daily plan). */
  initialDomainId?: string;
}

export function StarterPathHome({ initialDomainId }: Props) {
  const path = useStarterPath();
  const [domainId, setDomainId] = useState<string | null>(initialDomainId ?? null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [decisions, setDecisions] = useState<Record<number, Decision>>({});
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const previewM = usePreviewStarter();
  const commit = useCommitStarter();
  const cancel = useCancelStarter();

  if (path.isPending) return <p className="text-muted-foreground">Cargando…</p>;
  if (path.isError) return <p role="alert" className="text-destructive">{path.error.message}</p>;
  const domains = path.data.domains;
  const current = domains.find((d) => d.domainId === domainId) ?? domains[0];

  const ask = (s: StarterSelection) => {
    setSummary(null);
    previewM.mutate(s, {
      onSuccess: (p) => {
        setPreview(p);
        setDecisions(Object.fromEntries(p.cards.map((c) => [c.index, c.defaultDecision])));
      },
    });
  };
  const close = () => {
    if (preview) cancel.mutate(preview.previewId);
    setPreview(null);
  };
  const confirm = () => {
    if (!preview) return;
    commit.mutate(
      { previewId: preview.previewId, decisions: preview.cards.map((c) => ({ index: c.index, decision: decisions[c.index] ?? c.defaultDecision })) },
      { onSuccess: (s) => { setSummary(s); setPreview(null); } },
    );
  };

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Importar con detalle</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Temas ordenados por dominio para saber por dónde empezar. Las tarjetas entran sin evidencia: no cuentan como aprendidas hasta que las
            recuperes o practiques. Los niveles son orientativos, no un diagnóstico.
          </p>
        </div>
        {!preview && (
          <Button variant="outline" onClick={() => ask({})} disabled={previewM.isPending}>
            <Download /> Importar todo
          </Button>
        )}
      </header>

      {previewM.isError && <p role="alert" className="text-sm text-destructive">{previewM.error.message}</p>}
      {summary && (
        <div role="status" className="rounded-lg border bg-card p-4 text-sm">
          Importación completada: {summary.created} tarjetas creadas y {summary.skippedDuplicate} que ya tenías enlazadas a la ruta.
        </div>
      )}

      {preview ? (
        <PreviewTable
          preview={preview}
          decisions={decisions}
          onDecide={(i, d) => setDecisions({ ...decisions, [i]: d })}
          onCancel={close}
          onConfirm={confirm}
          busy={commit.isPending}
          error={commit.isError ? commit.error.message : null}
        />
      ) : (
        <>
          <nav className="flex flex-wrap gap-2" aria-label="Dominios">
            {domains.map((d) => (
              <Button
                key={d.domainId}
                size="sm"
                variant={d.domainId === current?.domainId ? 'default' : 'outline'}
                aria-pressed={d.domainId === current?.domainId}
                onClick={() => setDomainId(d.domainId)}
              >
                {d.name}
              </Button>
            ))}
          </nav>
          {current && <DomainView path={current} onImport={ask} busy={previewM.isPending} />}
        </>
      )}
    </section>
  );
}

function DomainView({ path, onImport, busy }: { path: DomainPath; onImport: (s: StarterSelection) => void; busy: boolean }) {
  const next = path.next;
  return (
    <div className="space-y-4">
      {next ? (
        <div className="rounded-lg border border-primary/40 bg-primary/5 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Sparkles className="size-4" aria-hidden /> Empieza por aquí: {next.title}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{next.reason}</p>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Has recorrido todo {path.name}: ya tienes todos los temas y has practicado cada uno.</p>
      )}
      <div className="flex justify-end">
        <Button size="sm" variant="outline" onClick={() => onImport({ domainId: path.domainId })} disabled={busy}>
          Importar todo {path.name}
        </Button>
      </div>
      <ol className="space-y-2">
        {path.modules.map((m, i) => (
          <Fragment key={m.key}>
            {m.era && m.era !== path.modules[i - 1]?.era && (
              <li className="pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground" aria-hidden>
                {m.era}
              </li>
            )}
            <ModuleRow domainId={path.domainId} module={m} recommended={next?.key === m.key} onImport={onImport} busy={busy} />
          </Fragment>
        ))}
      </ol>
    </div>
  );
}

function ModuleRow({
  domainId,
  module: m,
  recommended,
  onImport,
  busy,
}: {
  domainId: string;
  module: ModuleStatus;
  recommended: boolean;
  onImport: (s: StarterSelection) => void;
  busy: boolean;
}) {
  const [open, setOpen] = useState(false);
  const cards = useModuleCards(domainId, open ? m.key : null);
  const counts = Object.entries(m.statusCounts);
  return (
    <li className={`rounded-lg border bg-card p-4 ${recommended ? 'ring-2 ring-primary' : ''}`} aria-current={recommended ? 'step' : undefined}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="font-medium">
            {m.order}. {m.title}
          </p>
          <p className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            {m.level && <span>Nivel orientativo {m.level}</span>}
            {m.base && <span>Tema de base</span>}
            {m.belowLevel && <span>Repaso opcional (por debajo de tu nivel declarado)</span>}
            <span>{m.cardCount} tarjetas</span>
          </p>
          {m.description && <p className="text-sm text-muted-foreground">{m.description}</p>}
          {m.affinity.length > 0 && (
            <p className="text-xs">Afín a tu perfil: {m.affinity.map((a) => `${a.label} (${a.importance})`).join(', ')}</p>
          )}
          {m.imported && (
            <p className="text-xs text-muted-foreground">
              {m.pendingNew > 0 ? `${m.pendingNew} sin empezar · ` : ''}
              {counts.map(([k, n]) => `${STATUS_LABELS[k as KnowledgeStatus] ?? k}: ${n}`).join(' · ')}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="ghost" onClick={() => setOpen(!open)} aria-expanded={open}>
            {open ? <ChevronDown /> : <ChevronRight />} Ver tarjetas
          </Button>
          <Button size="sm" variant={m.imported ? 'outline' : 'default'} onClick={() => onImport({ domainId, moduleKeys: [m.key] })} disabled={busy}>
            {m.imported ? 'Revisar importación' : 'Importar'}
          </Button>
        </div>
      </div>
      {open && (
        <ul className="mt-3 space-y-1 border-t pt-3 text-sm">
          {cards.isPending && <li className="text-muted-foreground">Cargando…</li>}
          {cards.data?.map((c) => (
            <li key={c.uid}>
              <span className="font-medium">{c.title}</span>
              {c.definition && <span className="text-muted-foreground"> · {c.definition}</span>}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

function PreviewTable({
  preview,
  decisions,
  onDecide,
  onCancel,
  onConfirm,
  busy,
  error,
}: {
  preview: ImportPreview;
  decisions: Record<number, Decision>;
  onDecide: (i: number, d: Decision) => void;
  onCancel: () => void;
  onConfirm: () => void;
  busy: boolean;
  error: string | null;
}) {
  const toCreate = preview.cards.filter((c) => (decisions[c.index] ?? c.defaultDecision) === 'create').length;
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-semibold">Vista previa</h2>
        <p className="text-sm text-muted-foreground">
          {preview.cards.length} tarjetas · se crearán {toCreate} · las que ya tienes se enlazan a la ruta sin duplicarse
        </p>
      </div>
      {preview.warnings.length > 0 && (
        <ul className="list-disc rounded-md border p-3 pl-8 text-sm text-muted-foreground" aria-label="Avisos">
          {preview.warnings.map((w, i) => (
            <li key={i}>{w}</li>
          ))}
        </ul>
      )}
      {preview.errors.length > 0 && (
        <ul className="list-disc rounded-md border border-destructive/40 p-3 pl-8 text-sm">
          {preview.errors.map((e, i) => (
            <li key={i}>{e.position}: {e.message}</li>
          ))}
        </ul>
      )}
      <div className="max-h-[50vh] overflow-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="py-2 pr-3">Título</th>
              <th className="py-2 pr-3">Tipo</th>
              <th className="py-2 pr-3">Duplicado</th>
              <th className="py-2">Decisión</th>
            </tr>
          </thead>
          <tbody>
            {preview.cards.map((c) => {
              const d = decisions[c.index] ?? c.defaultDecision;
              return (
                <tr key={c.index} className="border-b align-top">
                  <td className="py-2 pr-3">
                    {c.title}
                    {c.warnings.map((w, i) => (
                      <p key={i} className="text-xs text-muted-foreground">{w}</p>
                    ))}
                  </td>
                  <td className="py-2 pr-3 text-muted-foreground">{c.cardTypeLabel}</td>
                  <td className="py-2 pr-3">{c.duplicate ? `${DUPLICATE_LABELS[c.duplicate.kind]}: ${c.duplicate.title}` : '—'}</td>
                  <td className="py-2">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={d === 'create'} onChange={(e) => onDecide(c.index, e.target.checked ? 'create' : 'skip')} />
                      Crear
                    </label>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Button onClick={onConfirm} disabled={busy}>Importar {toCreate} tarjetas</Button>
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
      </div>
    </div>
  );
}
