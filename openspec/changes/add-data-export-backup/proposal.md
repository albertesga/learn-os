## Why
Tercer cambio de la Fase 10: el usuario es dueño de sus datos. Necesita exportar en formatos abiertos, hacer una copia completa verificable, restaurarla con garantías y borrar datos (incluido el audio) bajo su control.

## What Changes
- **Exportación**: JSON (`learn-os.export` v1, amplía `learn-os.knowledge`), CSV (un archivo por entidad), Markdown (legible: tarjetas, informes) y PDF (impresión del informe/ficha desde la UI).
- **Copia completa**: archivo `.learnosbackup` (ZIP) con `manifest.json` (versión de app/esquema, fecha, lista de archivos con SHA-256), instantánea consistente de SQLite y carpeta de audio.
- **Restauración**: valida manifiesto y hashes, versión de esquema ≤ la de la app, `PRAGMA integrity_check`; restaura a una BD nueva, hace una copia previa automática de los datos actuales y solo entonces intercambia. Nunca fusiona sobre datos existentes ni los sobrescribe sin copia previa.
- **Privacidad**: audio exportable y borrable (archivo y, si procede, fila con `deleted_at`), procedencia de transcripciones visible, permisos de grabación explícitos, almacenamiento local por defecto, borrado de datos por alcance (audio, dominio, todo) con confirmación, sin compartir automático, sin credenciales en exportaciones.
- Comandos IPC; diálogos nativos (patrón existente) para elegir rutas; sin plugin `fs` en la webview.

Fuera de alcance: sincronización (solo investigación en cambio 4), cifrado de copias (decisión abierta), transcripción automática.

## Capabilities
### New Capabilities
- `data-backup-restore`, `data-privacy`

## Sensibilidad
- Datos/esquema: sí — copia, restauración y borrado de datos; posible tabla `backup_log` (append-only).
- Migraciones: sí — migración de `backup_log`/`privacy_event` (número tras Fases 9 y 7).
- Permisos/capabilities: sí — escritura de archivos elegidos en diálogo; se mantiene sin permisos de `fs` en la webview; posible comprobación con tauri-security-auditor.
- Seguridad (CSP, updater, secretos, privacidad): sí — privacidad de voz y borrado de datos.
