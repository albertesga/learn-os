## Formatos
- **JSON `learn-os.export` v1**: tarjetas, fuentes, relaciones, repasos (log inmutable), preguntas, sesiones (Focus, vídeo, audio si existe), metas, evaluaciones y autoevaluaciones, aplicaciones, referencias de vídeo (URL y marcas, nunca el vídeo), metadatos de audio (ruta relativa, hash, duración, procedencia de transcripción). Importable (reutiliza las reglas de integridad de estado ya especificadas en `knowledge-import-export`).
- **CSV**: RFC 4180, UTF-8, un archivo por entidad, listas con `|`, fechas ISO-8601 UTC.
- **Markdown**: tarjetas e informes legibles; no es formato de restauración.
- **PDF**: impresión del informe desde la webview. `WebviewWindow::print()` solo está soportado en macOS con wry (docs.rs tauri 2.11.1) — suficiente porque la app es solo macOS; el usuario elige "Guardar como PDF" en el diálogo del sistema. Alternativa: crate de PDF en Rust (p. ej. `printpdf`, `TODO(verify)` versión y licencia). **Decisión abierta para Tito.**
- **Copia `.learnosbackup`**: ZIP con `manifest.json`, `db.sqlite` (API de copia en línea de rusqlite / `VACUUM INTO`, consistente con la app abierta; `TODO(verify)` API en rusqlite 0.43), `audio/…`. Requiere crate `zip` (`TODO(verify)` versión). Sin compresión de audio ya comprimido.

## Restauración (validada con pruebas)
1. Leer manifiesto; rechazar formato/versión desconocida o esquema más nuevo que la app.
2. Verificar SHA-256 de cada archivo; rechazar si falta o difiere alguno.
3. Extraer a directorio temporal; abrir `db.sqlite`; `integrity_check`; aplicar migraciones pendientes en la copia.
4. Copia previa automática de los datos actuales.
5. Intercambio atómico (renombrado) y reapertura. Si algo falla antes del paso 5, no cambia nada.
Pruebas: ida y vuelta (cuenta de filas y hashes por tabla), archivo corrupto, esquema futuro, audio ausente, interrupción simulada, históricos intactos.

## Privacidad
- Grabación solo con permiso explícito y revocable por sesión (el micrófono lo gestiona Fase 7; aquí se registra el consentimiento como evento).
- Audio local por defecto en `$APPDATA/audio`; exportable por sesión o completo; borrable por grabación, sesión o todo. Borrar elimina el archivo y conserva la fila con `deleted_at` (consistente con Fase 7); el borrado total de datos requiere escribir una confirmación y ofrece copia previa.
- Cada transcripción lleva procedencia (manual, importada, automática local con motor y versión) y se muestra.
- Credenciales: el núcleo no guarda ninguna. Los adaptadores futuros usarían el llavero del SO (`TODO(verify)` crate) y las exportaciones las excluyen.
- Nada se comparte automáticamente: sin telemetría ni red.
- Conflicto histórico vs borrado: el historial es append-only salvo borrado **explícito del usuario**, que se registra en `privacy_event` (sin contenido borrado).

## IPC
`export_run(format, scope, dest_via_dialog)`, `backup_create`, `backup_inspect(file)`, `backup_restore(file)`, `privacy_delete(scope, confirmation)`, `audio_export/audio_delete` (si existe Fase 7). Rutas siempre vía diálogo nativo; tamaños/limitados; errores tipados.

## Supuestos
- Sin cifrado de copias en esta fase (se informa al usuario; propuesta de futuro).
- Orden de migraciones: se renumeran tras Fases 9 y 7.

## Implementación (notas y desviaciones)
- Dependencias nuevas: `zip` 9.9 (solo `deflate`), `sha2` 0.11 y la característica `backup` de `rusqlite` (resueltas en el registro de crates en la implementación). Migración `0030_data_events.sql` (`data_event`, append-only; sustituye a `backup_log`/`privacy_event`).
- La restauración reemplaza la base de datos en un único paso de la API de copia de SQLite desde una copia ya verificada y migrada; el audio anterior se conserva en `audio.replaced-<fecha>` (y dentro de la copia previa automática).
- El borrado total sustituye la BD por una BD vacía migrada (los triggers append-only impiden borrar fila a fila). No hay borrado por dominio.
- `learn-os.export` es solo de lectura (no se reimporta); para recuperar datos se usa la copia. La importación de tarjetas sigue usando `learn-os.knowledge`.
- Permisos de grabación, procedencia de transcripciones y borrado de audio por grabación/sesión quedan para la gestión de audio de la Fase 7 (aún no está en main); aquí solo se incluyen en la copia y se pueden borrar todos juntos.
- Capabilities sin cambios: los diálogos se abren desde Rust. No se ha ejecutado el subagente `tauri-security-auditor` (no solicitado).
- Las copias no están cifradas (decisión de Tito: «decide tú»; se avisa en la UI).
