## Context
Tercer cambio de la Fase 2, sobre `add-knowledge-cards` y `add-knowledge-organization-search`.

## Goals / Non-Goals
- Goals: importar MD/CSV/JSON con vista previa, duplicados deterministas, conservar originales, exportar JSON con historial.
- Non-Goals: backup de BD, sincronización, formatos de terceros (Anki, Notion), exportar MD/CSV.

## Decisions
### Migración 0007
| Tabla | Notas |
|---|---|
| `knowledge_import` | `id`, `format` (markdown/csv/json), `file_name`, `raw_content`, `imported_at`, `summary_json`; inmutable, sin borrado |
| `knowledge_import_record` | `import_id`, `position` (línea/fila/índice), `raw_text`, `outcome` (created/skipped_duplicate/skipped_user/error), `item_id` NULL, `message`; inmutable |
`knowledge_item_version.change_kind = 'import'` y su `payload_json` incluye `importRecordId`.

### Flujo
1. `pick_import_file { format }` abre el diálogo nativo desde Rust (`app.dialog().file().blocking_pick_file()`, `tauri-plugin-dialog`), comprueba tamaño ≤ 10 MB con `metadata` antes de leer, lee UTF-8 y parsea. Devuelve `ImportPreview { previewId, fileName, cards[], errors[], warnings[] }`. El contenido queda en memoria (estado gestionado) bajo `previewId`, con caducidad al confirmar/cancelar o 30 min.
2. `commit_import { previewId, decisions: {index: create|skip}[] }` escribe todo en una transacción (tarjetas, fuentes, evidencias, índice FTS, registros de importación).
3. `cancel_import { previewId }`.
4. `export_knowledge { filters? }` abre el diálogo de guardar desde Rust y escribe el JSON en la ruta elegida.
5. `check_duplicates { title, domainId, cardTypeId, excludeId? }` para el editor.

### Parsers (Rust puro, `domain/knowledge_import.rs`)
- Markdown: parser propio línea a línea (encabezados `#`/`##`, líneas `clave: valor` tras el título, listas `-`/`*`). Alias de secciones en español e inglés (Definición/Definition, Ejemplos/Examples…). No se ejecuta ni renderiza HTML.
- CSV: crate `csv` 1.x (última estable 1.4.0 a dic-2026), cabecera obligatoria, detección `,`/`;` por la cabecera.
- JSON: `serde` con `format: "learn-os.knowledge"`, `version: 1`.
- Dominio y tipo se resuelven por id/clave o etiqueta normalizada; si no existen → error de fila (no se crean dominios implícitamente).

### Duplicados
`normalize(title)` = minúsculas, sin diacríticos (misma función que la Fase 1 usa para nombres), espacios colapsados, sin puntuación final. Exacto = igual normalizado + dominio + tipo; posible = igual normalizado, otro dominio/tipo.

### Permisos y seguridad
- Se registra `tauri_plugin_dialog::init()` (crate `tauri-plugin-dialog` 2.x; última estable 2.9.0 a dic-2026). La capability `main` **no** cambia: los diálogos se abren desde Rust, sin exponer `dialog:*` ni `fs:*` a la webview. Verificado en la guía de capabilities de Tauri 2 (v2.tauri.app/security/capabilities): las capabilities limitan solo al frontend; el código Rust no pasa por la ACL.
- Las rutas nunca vienen de la webview. Escritura atómica (archivo temporal + rename) en la ruta elegida.
- Revisión con `tauri-security-auditor` antes de archivar.

### IPC
| Comando | Entrada | Salida | Errores |
|---|---|---|---|
| `pick_import_file` | `{ format }` | `ImportPreview` o `null` si se cancela | validation (tamaño, codificación, formato), db |
| `commit_import` | `{ previewId, decisions[] }` | `ImportSummary` | validation, not_found (preview caducada), db |
| `cancel_import` | `{ previewId }` | — | — |
| `list_imports` / `get_import_record` | … | `ImportMeta[]` / `ImportRecord` | db |
| `export_knowledge` | `{ filters? }` | `{ path, itemCount }` o `null` | internal (E/S), db |
| `check_duplicates` | `{ title, domainId, cardTypeId, excludeId? }` | `DuplicateMatch[]` | db |

### UI
Pantalla "Importar / Exportar" en la Biblioteca: elegir formato → vista previa con tabla (estado, título, dominio/tipo, duplicado, decisión) → confirmar. Plantillas de ejemplo de Markdown y CSV visibles en la propia pantalla. Aviso de duplicado en el editor de tarjetas.

## Supuestos
- Las relaciones entre tarjetas de un JSON se restauran por `uid` tras crear todas las tarjetas, sin generar una versión nueva (la versión 1 no las incluye).
- Si el archivo no indica tipo, se usa el tipo genérico «Nota». Las secciones o columnas que coinciden con un campo del tipo (por clave, etiqueta o inicio de etiqueta) se guardan en ese campo.
- 10 MB por archivo es suficiente para bibliotecas personales.
- Las versiones antiguas incluidas en un JSON exportado se importan como parte del registro original (`raw_text`), no como versiones nuevas; evidencias y aplicaciones vigentes (no corregidas) sí se reconstruyen con sus fechas. El historial de estados original no se reescribe: queda en el registro original y la tarjeta importada empieza su propio historial (Capturado → estado respaldado, motivo «Importada de…»).
- No se crean dominios automáticamente al importar.

## Risks / Trade-offs
- [Formato Markdown propio] → documentado con plantilla; secciones desconocidas no se pierden.
- [Diálogo bloqueante] → se ejecuta en comando `async` fuera del hilo principal.

## Migration Plan
0007 aditiva. Rollback = no publicar la build.
