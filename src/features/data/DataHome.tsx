import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/field';
import {
  CONFIRM_AUDIO, CONFIRM_RESET, CONFIRM_RESTORE, createBackup, deleteAllAudio, exportData, getDataStatus,
  listDataEvents, pickBackup, resetData, restoreBackup, type BackupSummary, type ExportFormat,
} from '@/lib/ipc/data';

const KIND_LABELS: Record<string, string> = {
  export: 'Exportación', backup: 'Copia de seguridad', restore: 'Restauración',
  audio_deleted: 'Audio borrado', data_reset: 'Todos los datos borrados',
};

function Confirm({ phrase, label, danger, onConfirm, disabled }: { phrase: string; label: string; danger?: boolean; onConfirm: () => void; disabled?: boolean }) {
  const [text, setText] = useState('');
  return (
    <div className="mt-2 flex flex-wrap items-end gap-2">
      <label className="text-sm">
        Escribe «{phrase}» para confirmar
        <Input aria-label={`Confirmación ${phrase}`} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <Button variant={danger ? 'accent' : 'default'} disabled={disabled || text.trim() !== phrase} onClick={() => { onConfirm(); setText(''); }}>
        {label}
      </Button>
    </div>
  );
}

/** Data ownership: export, complete backup, validated restore and deletion. Everything stays on this computer. */
export function DataHome() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ['data'] });
  const status = useQuery({ queryKey: ['data', 'status'], queryFn: getDataStatus, staleTime: 0 });
  const events = useQuery({ queryKey: ['data', 'events'], queryFn: listDataEvents, staleTime: 0 });
  const [notice, setNotice] = useState<string | null>(null);
  const [picked, setPicked] = useState<BackupSummary | null>(null);
  const [keepCopy, setKeepCopy] = useState(true);

  const onError = (e: Error) => setNotice(e.message);
  const exp = useMutation({ mutationFn: (f: ExportFormat) => exportData(f), onSuccess: (r) => { setNotice(r ? `Exportado a ${r.fileName}.` : 'Exportación cancelada.'); refresh(); }, onError });
  const backup = useMutation({ mutationFn: createBackup, onSuccess: (r) => { setNotice(r ? `Copia creada: ${r.fileName} (${r.files} archivos).` : 'Copia cancelada.'); refresh(); }, onError });
  const pick = useMutation({ mutationFn: pickBackup, onSuccess: (r) => { setPicked(r); setNotice(r ? null : 'No se eligió ninguna copia.'); }, onError });
  const restore = useMutation({
    mutationFn: restoreBackup,
    onSuccess: (r) => { setPicked(null); setNotice(`Restaurada. Tus datos anteriores se guardaron en ${r.preRestoreFile}.`); qc.invalidateQueries(); },
    onError,
  });
  const reset = useMutation({
    mutationFn: (v: { c: string; keep: boolean }) => resetData(v.c, v.keep),
    onSuccess: (safety) => { setNotice(safety ? `Datos borrados. Copia previa: ${safety}.` : 'Datos borrados.'); qc.invalidateQueries(); },
    onError,
  });
  const audio = useMutation({ mutationFn: deleteAllAudio, onSuccess: (n) => { setNotice(`Audio borrado: ${n} archivos.`); refresh(); }, onError });

  const busy = exp.isPending || backup.isPending || pick.isPending || restore.isPending || reset.isPending || audio.isPending;
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-6">
      <header>
        <h1 className="text-xl font-semibold">Datos y privacidad</h1>
        <p className="text-sm text-muted-foreground">
          Tus registros y grabaciones viven solo en este ordenador. Nada se comparte ni se envía automáticamente; esta pantalla funciona sin conexión.
        </p>
      </header>
      {notice && <p role="status" className="rounded-md border bg-muted px-3 py-2 text-sm">{notice}</p>}

      <Card>
        <CardTitle>Exportar</CardTitle>
        <CardDescription>Todos tus datos con su historial completo (tarjetas, fuentes, relaciones, repasos, sesiones, metas y evaluaciones).</CardDescription>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="outline" disabled={busy} onClick={() => exp.mutate('json')}>JSON</Button>
          <Button variant="outline" disabled={busy} onClick={() => exp.mutate('csv')}>CSV (ZIP)</Button>
          <Button variant="outline" disabled={busy} onClick={() => exp.mutate('markdown')}>Markdown (tarjetas)</Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Los informes se guardan como PDF desde Informes → «Imprimir o guardar como PDF». Las exportaciones son de lectura; para recuperar datos usa una copia de seguridad.</p>
      </Card>

      <Card>
        <CardTitle>Copia de seguridad</CardTitle>
        <CardDescription>Un único archivo con la base de datos y los audios, verificable con sumas SHA-256. Se puede crear con la app abierta.</CardDescription>
        <div className="mt-3"><Button disabled={busy} onClick={() => backup.mutate()}>Crear copia…</Button></div>
        <p className="mt-2 text-xs text-muted-foreground">Las copias no están cifradas: guárdalas en un lugar de confianza.</p>
      </Card>

      <Card>
        <CardTitle>Restaurar</CardTitle>
        <CardDescription>Se comprueba la copia entera antes de tocar nada y se guarda una copia previa de tus datos actuales. La restauración no mezcla: reemplaza.</CardDescription>
        <div className="mt-3"><Button variant="outline" disabled={busy} onClick={() => pick.mutate()}>Elegir copia…</Button></div>
        {picked && (
          <div className="mt-3 text-sm">
            <p>Copia verificada: <strong>{picked.fileName}</strong>, creada el {picked.createdAt.slice(0, 10)} (app {picked.appVersion}, esquema {picked.schemaVersion}), {picked.audioFiles} audios.</p>
            <Confirm phrase={CONFIRM_RESTORE} label="Restaurar" disabled={busy} onConfirm={() => restore.mutate(CONFIRM_RESTORE)} />
          </div>
        )}
      </Card>

      <Card>
        <CardTitle>Audio</CardTitle>
        <CardDescription>
          {status.data ? `${status.data.audioFiles} grabaciones guardadas (${Math.round(status.data.audioBytes / 1024)} KB).` : 'Cargando…'} Se guardan solo en tu equipo y se incluyen en las copias.
        </CardDescription>
        <Confirm phrase={CONFIRM_AUDIO} label="Borrar todo el audio" danger disabled={busy || status.data?.audioFiles === 0} onConfirm={() => audio.mutate(CONFIRM_AUDIO)} />
      </Card>

      <Card>
        <CardTitle>Borrar todos mis datos</CardTitle>
        <CardDescription>Elimina tarjetas, repasos, sesiones, metas, informes y audio de este equipo. No se puede deshacer.</CardDescription>
        <label className="mt-2 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={keepCopy} onChange={(e) => setKeepCopy(e.target.checked)} />
          Guardar antes una copia de seguridad en la carpeta de la app
        </label>
        <Confirm phrase={CONFIRM_RESET} label="Borrar todo" danger disabled={busy} onConfirm={() => reset.mutate({ c: CONFIRM_RESET, keep: keepCopy })} />
      </Card>

      <Card>
        <CardTitle>Registro de operaciones</CardTitle>
        <CardDescription>Solo se anota qué ocurrió y cuándo, nunca el contenido.</CardDescription>
        <ul className="mt-2 divide-y text-sm">
          {(events.data ?? []).map((e) => (
            <li key={e.id} className="flex justify-between py-1.5">
              <span>{KIND_LABELS[e.kind] ?? e.kind}</span>
              <span className="text-muted-foreground">{e.createdAt.slice(0, 16).replace('T', ' ')}</span>
            </li>
          ))}
          {events.data?.length === 0 && <li className="py-1.5 text-muted-foreground">Sin operaciones registradas.</li>}
        </ul>
      </Card>
    </div>
  );
}
