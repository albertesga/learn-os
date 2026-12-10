## Context
Primer cambio de la Fase 4 (de tres). Amplía `knowledge_source` / `knowledge_item_source` (Fase 2) en lugar de crear tablas paralelas, para que las tarjetas existentes conserven su historial de procedencia y no haga falta copiar datos.

## Goals / Non-Goals
- Goals: fuentes como entidad de primer nivel; citas literales; varias marcas por vídeo; adjuntos de texto con origen; enlaces fuente→tarjeta con cita/marca; abrir en navegador.
- Non-Goals: captura rápida, bandeja, propuestas de tarjetas, adjuntos binarios, red.

## Decisions
### Modelo (migración 0011)
| Entidad pedida | Tabla | Notas |
|---|---|---|
| LearningSource | `knowledge_source` (existente) + columnas | `media_kind` ('' o youtube/documentary/lecture/talk/other; solo con `kind='video'`), `summary`, `main_concepts_json`, `personal_notes`, `updated_at`. `kind` no cambia (CHECK existente) |
| SourceExcerpt | `source_excerpt` | `source_id`, `text` (no vacío), `chapter`, `page`, `notes`, `created_at`, `archived_at`; trigger: solo `archived_at` puede cambiar; sin DELETE |
| VideoTimestamp | `video_timestamp` | `source_id`, `seconds` ≥ 0, `label`, `notes`, `created_at`, `archived_at`; mismas reglas |
| SourceAttachment | `source_attachment` | `source_id`, `kind` (transcript/notes/outline/other), `title`, `body` (texto), `origin` (user_provided/lawful_source/official_api), `origin_url`, `created_at`, `archived_at`; CHECK: lawful_source ⇒ origin_url no vacía; mismas reglas |
| SourceLink | `knowledge_item_source` (existente) + `excerpt_id`, `timestamp_id` | FK nullable; se recrea `knowledge_item_source_only_removal` para incluir las columnas nuevas. Rust valida que la cita/marca pertenezca a la misma fuente |
| CaptureRecord | — | cambio `add-quick-capture-inbox` |

`ALTER TABLE … ADD COLUMN` no reescribe filas: las citas y fuentes previas quedan intactas (test con base de la Fase 3 poblada).

### Reglas puras (`domain/source.rs`)
- `parse_timestamp("1:02:03"|"12:30"|"45") -> u32`; minutos/segundos < 60 con más de un componente; formato `format_timestamp`.
- `validate_web_url`: solo `http`/`https`, host no vacío, sin espacios ni caracteres de control.
- `video_url_at(url, seconds) -> Option<String>`: YouTube (`youtube.com/watch`, `youtu.be/…`, `youtube.com/shorts|live`, `m.`/`www.`) añade o sustituye `t=<n>s`; otras plataformas → `None` (la UI abre la URL base y muestra el minuto). No se adivinan formatos de otras plataformas.
- Validación de `SourceInput` (tipo, subtipo solo para vídeo, conceptos sin vacíos ni duplicados normalizados).

### Abrir en navegador
`tauri-plugin-opener` 2.7.3 (última estable en crates.io, verificada el 2026-12-10). Se registra en el builder y se usa desde el comando `open_source_url` con la API Rust del plugin (`app.opener().open_url(url, None::<&str>)`, verificado en el código fuente del crate 2.7.3; se registra con `open_js_links_on_click(false)` para no inyectar JS en la webview). La URL se revalida en Rust. No se añaden permisos `opener:*` a la capability: JS no puede abrir URLs arbitrarias.

### IPC
| Comando | Entrada | Salida | Errores |
|---|---|---|---|
| `list_learning_sources` | `{ query?, kind?, includeArchived, limit, offset }` | `SourceSummary[]` (con nº de tarjetas, marcas, citas) | db |
| `get_learning_source` | `{ id }` | `SourceDetail` (citas, marcas, adjuntos, tarjetas enlazadas) | not_found, db |
| `create_learning_source` / `update_learning_source` | `SourceInput` / `{ id, input }` | `SourceDetail` | validation, not_found, db |
| `set_source_archived` | `{ id, archived }` | `SourceDetail` | not_found, db |
| `add_source_excerpt` / `add_video_timestamp` / `add_source_attachment` | `{ sourceId, … }` | `SourceDetail` | validation, not_found, db |
| `set_source_part_archived` | `{ part: excerpt\|timestamp\|attachment, id, archived }` | `SourceDetail` | not_found, db |
| `link_source_to_item` | `{ sourceId, itemId, excerptId?, timestampId?, page?, notes? }` | `SourceDetail` | validation, not_found, db |
| `open_source_url` | `{ sourceId, timestampId? }` | `{ seekHint?: string }` | validation, not_found, internal (fallo del navegador) |
`link_source_to_item` guarda una nueva versión de la tarjeta que añade la cita (misma ruta que el editor), de modo que el enlace queda también en el historial de versiones. Los datos de la cita o marca (texto, página, segundos) se copian en la referencia para que la tarjeta los siga mostrando aunque se archiven. El editor de tarjeta existente sigue funcionando y gana selector opcional de cita/marca.

### UI
Sección nueva **Fuentes** en la navegación. Lista con filtro por tipo, ficha con pestañas Datos / Citas / Marcas (vídeo) / Adjuntos / Tarjetas. En marcas: botón "Abrir en el navegador". Texto fijo en adjuntos: "LEARN OS no descarga transcripciones. Pega una transcripción propia o de una fuente lícita."

## Supuestos
- "SourceLink" = enlace fuente↔tarjeta (pedido: "a source can be linked to many cards"), implementado sobre la cita existente. Si Tito quería decir "enlaces externos de una fuente", se puede añadir como lista de URLs.
- Solo adjuntos de texto: los binarios requieren permisos de sistema de archivos (cambio sensible aparte).
- Ninguna integración oficial de transcripciones en esta fase; el origen `official_api` existe para el futuro y para textos que el usuario copie de una API oficial.
- Solo YouTube tiene salto a marca por URL; otras plataformas se tratan sin marca para no fingir soporte.

## Risks / Trade-offs
- [Abrir URLs externas] → solo http/https validado en Rust; sin permisos JS; no se carga nada en la webview.
- [Recrear un trigger] → en la misma migración; test de que sigue impidiendo modificar datos de una cita.

## Migration Plan
0011 aditiva sobre 0010. Rollback = no publicar la build.
