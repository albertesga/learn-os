## Context
Primer cambio de la Fase 2 (de tres). Se apoya en `learning_domain` y `domain_option` de la Fase 1. Requisitos en `specs/knowledge-cards/spec.md`. Fuentes de ciencia del aprendizaje: solo IDs del registro `learning-science/references/sources.md`.

## Goals / Non-Goals
- Goals: modelo de tarjeta general + tipos extensibles por datos, versionado inmutable, estados con evidencia, editor y ficha.
- Non-Goals: búsqueda FTS5, temas, colecciones (cambio 2); importación/exportación y duplicados (cambio 3); programador de repasos (fase posterior).

## Decisions
### Modelo de datos (migración 0004)
| Entidad pedida | Tabla | Notas |
|---|---|---|
| KnowledgeDomain | `learning_domain` (existente) | se reutiliza; subcategoría = `domain_option` existente |
| (tipos) | `knowledge_card_type` | `id`, `domain_id` NULL (= todos los dominios), `key`, `label`, `fields_json`, `is_builtin`, `created_at`, `archived_at`; único por ámbito y etiqueta normalizada |
| KnowledgeItem | `knowledge_item` | `id` INTEGER, `uid` TEXT único (`lower(hex(randomblob(16)))`, estable para export), `domain_id`, `card_type_id`, `subcategory_option_id`, `title`, `short_definition`, `explanation`, `own_explanation`, `context`, `notes`, `related_concepts_json`, `type_fields_json`, `personal_example`, `real_world_application`, `writing_application`, `speaking_application`, `related_skills_json`, `status`, `difficulty`, `confidence`, `review_state`, `next_review_at`, `is_favorite`, `last_opened_at`, `current_version`, `created_at`, `updated_at`, `archived_at` |
| KnowledgeItemVersion | `knowledge_item_version` | `item_id`, `version_no`, `change_kind` (create/edit/restore/import), `payload_json` (instantánea completa), `created_at`; UNIQUE(item, version) |
| KnowledgeTag | `knowledge_tag` + `knowledge_item_tag` | nombre único sin mayúsculas/acentos |
| KnowledgeSource | `knowledge_source` + `knowledge_item_source` | fuente reutilizable (`kind`, `title`, `author`, `url`, `publisher`, `published_on`, `reliability_notes`, `archived_at`) y cita (`page`, `timestamp_seconds`, `excerpt`, `captured_at`, `notes`, `removed_at`) |
| KnowledgeExample | `knowledge_example` | `kind` (example/counterexample/sentence/own), `text`, `translation`, `archived_at` |
| KnowledgeQuestion | `knowledge_question` | `kind` (question/practice_task), `prompt`, `answer`, `archived_at` |
| KnowledgeApplication | `knowledge_application` | `kind`, `description`, `occurred_on`, `corrects_id`, `created_at`; inmutable |
| (evidencia) | `knowledge_evidence` | `kind` (practice/retrieval), `outcome` (success/partial/fail, solo retrieval), `notes`, `occurred_at`, `origin` (manual; `review` en la fase de repasos), `corrects_id`; inmutable |
| KnowledgeStatusHistory | `knowledge_status_history` | `from_status`, `to_status`, `reason`, `evidence_json`, `created_at`; inmutable |
| (relaciones) | `knowledge_relation` | par ordenado (`low_id` < `high_id`) para que sea bidireccional, `created_at`, `removed_at` |
| KnowledgeTopic, KnowledgeCollection | — | cambio `add-knowledge-organization-search` |

Triggers `BEFORE DELETE` con `RAISE(ABORT)` en `knowledge_item`, versiones, fuentes, citas, evidencias, aplicaciones e historial de estados; `BEFORE UPDATE` también en versiones, evidencias, aplicaciones e historial. `is_favorite` y `last_opened_at` se crean aquí (columnas triviales) pero su UI llega en el cambio 2. `review_state` vale `new` por defecto; el programador de repasos de una fase futura lo gestionará. `next_review_at` se puede fijar a mano en esta fase; "último repaso" se deriva del último `retrieval`.

### Tipos de tarjeta (migración 0005)
`fields_json` = lista de `{ key, label, kind, options?, archived? }`, `kind ∈ text | long_text | list | url | historical_date | rating | choice`. Los valores van en `knowledge_item.type_fields_json` como objeto `{ key: valor }`, validado en Rust contra el tipo (claves desconocidas rechazadas, salvo campos retirados que se conservan). Ninguna tabla ni columna se llama como un dominio.
Se siembran los tipos y campos del enunciado (ver spec). Mapeo de campos del enunciado a campos generales: Contexto → `context`; Ejemplo/Frases de ejemplo → `knowledge_example`; Definición (retórica) → `short_definition`; Fuentes (historia) → referencias; Ejemplo propio (inglés) → `knowledge_example` kind `own`. Registro (inglés) es `choice`: muy formal, formal, neutro, informal, coloquial, vulgar. Valoración personal (humor) es `rating` + texto.

### Fecha histórica
`{ start: {year, month?, day?}, end?: {…}, precision: day|month|year|decade|century, certainty: certain|approximate|uncertain|disputed, display?: string, notes?: string }`. Año con signo y sin año 0 (−490 = 490 a.C.; 0 rechazado). Se valida mes/día y `end ≥ start`. Se deriva `sort_key` (año·10000+mes·100+día) para ordenar cronologías.

### Estados (domain/knowledge_status.rs)
Función pura `evaluate(item_summary, evidence[], applications[], rules) -> per-status { allowed, missing[] }`. Las reglas viven en una estructura `StatusRules` con valores por defecto: consolidando = 2 días distintos con recuperación acertada; consolidado = 3 días distintos, ≥ 21 días entre la primera y la última, última acertada, ≥ 1 aplicación. "Días" en UTC. Subir exige `allowed`; bajar exige motivo. La regla de retroceso automático se aplica al registrar evidencia, en la misma transacción. El requisito de aplicación, el orden de los estados y el retroceso solo ante fallo son decisiones de producto, no derivadas de las fuentes citadas.

### Versionado y concurrencia
`update_knowledge_item` recibe `expected_version`; si no coincide → `AppError::Conflict` (nuevo `kind: "conflict"`). Guardar = actualizar filas actuales + insertar versión con la instantánea, en una transacción. Restaurar = cargar instantánea y guardarla como edición `restore`.

### IPC
| Comando | Entrada | Salida | Errores |
|---|---|---|---|
| `list_card_types` | `{ domainId? }` | `CardType[]` | db |
| `create_card_type` / `update_card_type` | `{ domainId?, label, fields[] }` / `{ id, label?, fields[] }` | `CardType` | validation, db |
| `list_knowledge_items` | `{ domainId?, includeArchived, limit, offset }` | `ItemSummary[]` | db |
| `get_knowledge_item` | `{ id }` | `ItemDetail` (con evidencias, aplicaciones, `statusOptions`) | not_found, db |
| `create_knowledge_item` | `ItemInput` | `ItemDetail` | validation, db |
| `update_knowledge_item` | `{ id, expectedVersion, input }` | `ItemDetail` | validation, conflict, not_found, db |
| `set_item_archived` | `{ id, archived }` | `ItemDetail` | not_found, db |
| `list_item_versions` / `get_item_version` / `restore_item_version` | `{ id }` / `{ id, versionNo }` / `{ id, versionNo, expectedVersion }` | `VersionMeta[]` / `ItemSnapshot` / `ItemDetail` | not_found, conflict, db |
| `list_sources` | `{ query?, limit }` | `Source[]` | db |
| `record_evidence` | `{ itemId, kind, outcome?, notes, occurredAt, correctsId? }` | `ItemDetail` | validation, db |
| `record_application` | `{ itemId, kind, description, occurredOn, correctsId? }` | `ItemDetail` | validation, db |
| `change_item_status` | `{ itemId, to, reason? }` | `ItemDetail` | validation (con `missing[]`), db |
| `list_status_history` | `{ itemId }` | `StatusChange[]` | db |
Fuentes, citas, ejemplos, preguntas, etiquetas y relaciones viajan dentro de `ItemInput` (se crean/retiran al guardar). Sin permisos de capability nuevos.

### UI (`src/features/knowledge/`)
Navegación mínima en `AppShell` (Biblioteca / Perfil) con estado local, sin router nuevo. Editor por secciones plegables; los campos del tipo se renderizan desde `fields_json` (componente por `kind`, incluido editor de fecha histórica). Ficha con pestañas Contenido / Procedencia / Evidencia y aplicaciones / Historial (versiones + estados). Selector de estado que muestra la evidencia que falta. Zod espeja las reglas; Rust revalida.

## Supuestos
- Audio (inglés) = referencia en texto (URL o nota). Grabar/reproducir audio requiere cambios de CSP y almacenamiento de ficheros; se deja para la fase de práctica hablada.
- Umbrales de Consolidando/Consolidado son convenciones del producto, editables en una fase posterior; la base científica es solo el principio de recuperación y espaciado [ROEDIGER-KARPICKE-2006], [CEPEDA-2006], [DUNLOSKY-2013], que no fija estos números.
- "Practicado" no exige acierto; "Recuperado" sí.
- Un único usuario local.

## Risks / Trade-offs
- [Campos en JSON no son indexables por SQL] → la búsqueda FTS (cambio 2) indexa su texto; filtros por campos específicos quedan fuera.
- [Instantánea completa por guardado ocupa espacio] → pocos KB por versión; se acepta.
- [Retirar campos de tipos deja valores huérfanos] → se muestran como "campo retirado"; nunca se borran.

## Migration Plan
0004 y 0005 aditivas sobre 0003. No hay datos de conocimiento previos. Rollback = no publicar la build.
