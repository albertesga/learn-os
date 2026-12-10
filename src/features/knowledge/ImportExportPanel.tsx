import { FileDown, FileUp } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/field';
import {
  CSV_TEMPLATE,
  DUPLICATE_LABELS,
  IMPORT_FORMAT_LABELS,
  IMPORT_FORMATS,
  MARKDOWN_TEMPLATE,
  type Decision,
  type ImportFormat,
  type ImportPreview,
  type ImportSummary,
} from '@/lib/ipc/import';
import { STATUS_LABELS } from '@/lib/ipc/knowledge';
import type { SearchQuery } from '@/lib/ipc/organization';
import type { LearningDomain } from '@/lib/ipc/profile';
import { formatDate } from './format';
import { useCancelImport, useCommitImport, useExportKnowledge, useImports, usePickImportFile } from './useImport';

interface Props {
  domains: LearningDomain[];
  /** Current search, when the library view was filtered. */
  searchQuery: SearchQuery | null;
  onBack: () => void;
  onOpen: (id: number) => void;
}

export function ImportExportPanel({ domains, searchQuery, onBack, onOpen }: Props) {
  const [format, setFormat] = useState<ImportFormat>('markdown');
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [decisions, setDecisions] = useState<Record<number, Decision>>({});
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const pick = usePickImportFile();
  const commit = useCommitImport();
  const cancel = useCancelImport();
  const exp = useExportKnowledge();
  const imports = useImports();
  const domainName = (id: string) => domains.find((d) => d.id === id)?.name ?? id;

  const choose = () => {
    setSummary(null);
    pick.mutate(format, {
      onSuccess: (p) => {
        setPreview(p);
        setDecisions(p ? Object.fromEntries(p.cards.map((c) => [c.index, c.defaultDecision])) : {});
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
      {
        onSuccess: (s) => {
          setSummary(s);
          setPreview(null);
        },
      },
    );
  };
  const toCreate = preview ? preview.cards.filter((c) => (decisions[c.index] ?? c.defaultDecision) === 'create').length : 0;

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Importar y exportar</h1>
        <Button variant="ghost" onClick={onBack}>
          Volver
        </Button>
      </div>

      {!preview && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3 rounded-lg border bg-card p-4">
            <h2 className="font-semibold">Importar</h2>
            <p className="text-sm text-muted-foreground">
              Nada se guarda hasta que confirmes la vista previa. Se conserva el archivo original y la fuente de cada tarjeta. Máximo 10 MB.
            </p>
            <label className="block text-sm font-medium" htmlFor="import-format">
              Formato
            </label>
            <Select id="import-format" value={format} onChange={(e) => setFormat(e.target.value as ImportFormat)}>
              {IMPORT_FORMATS.map((f) => (
                <option key={f} value={f}>
                  {IMPORT_FORMAT_LABELS[f]}
                </option>
              ))}
            </Select>
            <Button onClick={choose} disabled={pick.isPending}>
              <FileUp /> Elegir archivo…
            </Button>
            {pick.isError && (
              <p role="alert" className="text-sm text-destructive">
                {pick.error.message}
              </p>
            )}
            {format !== 'json' && (
              <details className="text-sm">
                <summary className="cursor-pointer">Plantilla {IMPORT_FORMAT_LABELS[format]}</summary>
                <pre className="mt-2 overflow-x-auto rounded-md bg-muted p-3 text-xs">{format === 'markdown' ? MARKDOWN_TEMPLATE : CSV_TEMPLATE}</pre>
                <p className="mt-1 text-xs text-muted-foreground">
                  {format === 'markdown'
                    ? 'Cada tarjeta empieza con «# Título». Las secciones que no se reconocen se guardan en notas con su encabezado.'
                    : 'La columna title es obligatoria. Las listas se separan con «|» y los campos del tipo van en columnas field:clave.'}
                </p>
              </details>
            )}
          </div>
          <div className="space-y-3 rounded-lg border bg-card p-4">
            <h2 className="font-semibold">Exportar (JSON)</h2>
            <p className="text-sm text-muted-foreground">
              Incluye tarjetas, tipos propios, fuentes, ejemplos, temas, colecciones, versiones, evidencias, aplicaciones e historial de estados.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => exp.mutate(null)} disabled={exp.isPending}>
                <FileDown /> Toda la biblioteca
              </Button>
              {searchQuery && (
                <Button variant="outline" onClick={() => exp.mutate(searchQuery)} disabled={exp.isPending}>
                  <FileDown /> Resultado de la búsqueda
                </Button>
              )}
            </div>
            {exp.data && (
              <p role="status" className="text-sm">
                {exp.data.itemCount} tarjetas exportadas a {exp.data.path}
              </p>
            )}
            {exp.isError && (
              <p role="alert" className="text-sm text-destructive">
                {exp.error.message}
              </p>
            )}
          </div>
        </div>
      )}

      {summary && (
        <div role="status" className="rounded-lg border bg-card p-4 text-sm">
          Importación completada: {summary.created} creadas, {summary.skippedDuplicate} duplicadas omitidas, {summary.skippedUser} omitidas por ti y{' '}
          {summary.errors} con errores.
        </div>
      )}

      {preview && (
        <div className="space-y-4">
          <div>
            <h2 className="font-semibold">Vista previa de «{preview.fileName}»</h2>
            <p className="text-sm text-muted-foreground">
              {preview.cards.length} tarjetas válidas · {preview.errors.length} errores · se crearán {toCreate}
            </p>
          </div>
          {preview.warnings.map((w) => (
            <p key={w} className="text-sm text-muted-foreground">
              {w}
            </p>
          ))}
          {preview.errors.length > 0 && (
            <div className="rounded-md border border-destructive/40 p-3">
              <h3 className="text-sm font-medium">Errores (no se importan)</h3>
              <ul className="mt-1 list-disc pl-5 text-sm">
                {preview.errors.map((e, i) => (
                  <li key={i}>
                    {e.position}: {e.message}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b">
                  <th className="py-2 pr-3">Origen</th>
                  <th className="py-2 pr-3">Título</th>
                  <th className="py-2 pr-3">Dominio · tipo</th>
                  <th className="py-2 pr-3">Estado</th>
                  <th className="py-2 pr-3">Duplicado</th>
                  <th className="py-2">Decisión</th>
                </tr>
              </thead>
              <tbody>
                {preview.cards.map((c) => (
                  <tr key={c.index} className="border-b align-top">
                    <td className="py-2 pr-3 text-muted-foreground">{c.position}</td>
                    <td className="py-2 pr-3">
                      {c.title}
                      {c.warnings.map((w) => (
                        <p key={w} className="text-xs text-amber-700 dark:text-amber-400">
                          {w}
                        </p>
                      ))}
                    </td>
                    <td className="py-2 pr-3">
                      {domainName(c.domainId)} · {c.cardTypeLabel}
                      {c.newCardType && <span className="text-xs text-muted-foreground"> (tipo nuevo)</span>}
                    </td>
                    <td className="py-2 pr-3">{STATUS_LABELS[c.status]}</td>
                    <td className="py-2 pr-3">
                      {c.duplicate ? (
                        <>
                          {DUPLICATE_LABELS[c.duplicate.kind]}
                          {c.duplicate.itemId != null ? (
                            <button type="button" className="ml-1 underline" onClick={() => onOpen(c.duplicate!.itemId!)}>
                              ver
                            </button>
                          ) : (
                            c.duplicate.position && <span className="text-muted-foreground"> ({c.duplicate.position})</span>
                          )}
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-2">
                      <Select
                        aria-label={`Decisión para ${c.title}`}
                        value={decisions[c.index] ?? c.defaultDecision}
                        onChange={(e) => setDecisions((d) => ({ ...d, [c.index]: e.target.value as Decision }))}
                      >
                        <option value="create">Crear</option>
                        <option value="skip">Omitir</option>
                      </Select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {commit.isError && (
            <p role="alert" className="text-sm text-destructive">
              {commit.error.message}
            </p>
          )}
          <div className="flex gap-2">
            <Button onClick={confirm} disabled={commit.isPending}>
              Importar {toCreate} tarjetas
            </Button>
            <Button variant="ghost" onClick={close}>
              Cancelar
            </Button>
          </div>
        </div>
      )}

      {!preview && (imports.data?.length ?? 0) > 0 && (
        <div>
          <h2 className="font-semibold">Importaciones anteriores</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {imports.data!.map((i) => (
              <li key={i.id}>
                {formatDate(i.importedAt)} · {i.fileName} ({i.format}) · {String(i.summary.created ?? 0)} creadas
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
