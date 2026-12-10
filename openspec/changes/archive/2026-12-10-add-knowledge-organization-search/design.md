## Context
Segundo cambio de la Fase 2, sobre `add-knowledge-cards` (que ya crea `knowledge_tag`, `is_favorite` y `last_opened_at`).

## Goals / Non-Goals
- Goals: organización flexible (multi-tema, multi-colección), búsqueda FTS5 con filtros.
- Non-Goals: búsqueda semántica, vistas guardadas, importación.

## Decisions
### Migración 0006
| Entidad | Tabla | Notas |
|---|---|---|
| KnowledgeTopic | `knowledge_topic` | `id`, `domain_id` NULL, `parent_id` NULL, `name`, `created_at`, `archived_at`; único (`parent`, nombre normalizado) |
| (asignación) | `knowledge_item_topic` | (`item_id`, `topic_id`) |
| KnowledgeCollection | `knowledge_collection` | `id`, `parent_id` NULL, `name`, `description`, `created_at`, `archived_at` |
| (pertenencia) | `knowledge_collection_item` | (`collection_id`, `item_id`), `sort_order`, `added_at` |
| (índice) | `knowledge_fts` | FTS5 `title, body, tags`, `tokenize='unicode61 remove_diacritics 2'`, `rowid = knowledge_item.id` |
Los temas y colecciones forman parte de la instantánea de versión de la tarjeta cuando se asignan desde el editor. Ciclos en temas/colecciones se detectan con CTE recursiva antes de mover.

### Índice FTS5
FTS5 viene compilado en `rusqlite` con `bundled` (`libsqlite3-sys` activa `SQLITE_ENABLE_FTS5`; comprobado en su `build.rs`). Índice normal (no contentless) mantenido desde Rust: al guardar una tarjeta se borra e inserta su fila en la misma transacción. `body` concatena los campos de texto, valores de `type_fields_json`, ejemplos, preguntas y fragmentos activos. Tras migrar, si `app_meta.fts_version` falta o difiere, `rebuild_index` reconstruye todo.
Consulta: el texto del usuario se divide en palabras, cada una se escapa entre comillas dobles y se añade `*` (prefijo); se unen con AND implícito. Ranking `bm25()` (título con más peso) y `snippet()` para el fragmento.

### IPC
| Comando | Entrada | Salida | Errores |
|---|---|---|---|
| `search_knowledge` | `{ text?, filters, sort, limit, offset }` | `{ total, items: SearchHit[] }` | validation, db |
| `list_topics` / `create_topic` / `update_topic` (renombrar, mover, archivar) | … | `Topic[]` / `Topic` | validation (duplicado, ciclo), db |
| `list_collections` / `create_collection` / `update_collection` | … | `Collection[]` / `Collection` | validation, db |
| `set_collection_items` | `{ collectionId, itemIds[] }` (orden) | `Collection` | validation, db |
| `set_item_collections` / `set_item_topics` | `{ itemId, ids[] }` | `ItemDetail` | validation, db |
| `list_tags` / `rename_tag` / `merge_tags` | … | `Tag[]` | validation, db |
| `set_item_favorite` | `{ itemId, favorite }` | `ItemSummary` | db |
| `list_recent_items` | `{ limit }` | `ItemSummary[]` | db |
`get_knowledge_item` actualiza `last_opened_at`. Sin permisos de capability nuevos.

### UI
Biblioteca con barra de búsqueda (debounce 200 ms), panel lateral de filtros, árbol de temas y colecciones, pestañas Todas / Recientes / Favoritas; resultados con fragmento resaltado (el resaltado se marca con delimitadores y se renderiza como texto, sin HTML).

## Supuestos
- "Recientes" = 20 últimas tarjetas abiertas o editadas.
- Renombrar/fusionar etiquetas no crea versiones de tarjetas (las versiones guardan el nombre vigente al guardarlas).
- La fecha "hoy" para repasos vencidos se calcula en UTC en Rust con la fecha local enviada por la UI.

## Risks / Trade-offs
- [Índice desincronizado si falla una escritura] → misma transacción y reconstrucción completa disponible.
- [FTS5 no hace stemming en español] → prefijo + sin acentos cubre la mayoría de casos; stemming queda fuera.

## Migration Plan
0006 aditiva; construye el índice con las tarjetas existentes. Rollback = no publicar la build.
