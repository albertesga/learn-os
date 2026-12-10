## Context
Segundo cambio de la Fase 4. Se apoya en las fuentes de `add-learning-sources` y en el editor de tarjetas de la Fase 2.

## Goals / Non-Goals
- Goals: captura en segundos, bandeja separada, organización, conversión revisada por el usuario, duplicados y fusión.
- Non-Goals: atajo global del SO, captura desde otras apps, propuestas automáticas de tarjetas.

## Decisions
### Modelo (migración 0012)
| Entidad | Tabla | Notas |
|---|---|---|
| CaptureRecord | `capture_record` | `id`, `uid`, `kind` (text/vocabulary/idea/historical_event/quote/rhetorical_technique/humor_observation/question/url/book_reference/video_reference/personal_experience), `content` (no vacío), `title`, `domain_id` NULL, `source_id` NULL (FK `knowledge_source`), `source_note` (fuente en texto libre), `url`, `timestamp_seconds`, `notes`, `examples_json`, `status` (pending/postponed/processed/archived/merged), `postponed_until`, `merged_into_id`, `created_at`, `updated_at` |
| (procedencia) | `capture_card` | `capture_id`, `item_id`, `created_at`; inmutable, sin DELETE |
Trigger: `DELETE` de `capture_record` falla si existe `capture_card` para ella o si otras capturas están fusionadas en ella. "Pendiente" efectivo = `pending` o `postponed` con `postponed_until` ≤ ahora (se calcula al listar; no hay tareas en segundo plano).

### Reglas puras (`domain/capture.rs`)
- Validación de `CaptureInput` (contenido no vacío tras trim, tipo, URL con `validate_web_url`, marca con `parse_timestamp`, ejemplos no vacíos).
- `normalize_text` (minúsculas, sin acentos, espacios colapsados; se reutiliza la normalización de etiquetas), `normalize_url` (minúsculas en esquema/host, sin `/` final, sin `www.`), `duplicate_groups(captures) -> Vec<Vec<id>>` por unión de claves.
- `merge(target, others) -> CaptureInput` determinista.
- `suggested_card_type(kind, domain) -> card_type key`: vocabulario→english/word, acontecimiento→history/event, técnica retórica→rhetoric/technique, observación de humor→humor/observation, idea→idea, experiencia personal→observation, resto→note (o el primer tipo genérico si el dominio no tiene el sugerido). Convención de producto.
- `missing_fields(capture) -> [domain, source, title]`.

### Conversión
`prepare_card_from_capture` devuelve un `ItemInput` prefijado (sin guardar): título = título o primera línea del contenido (máx. 120 caracteres), dominio, tipo sugerido, `notes` = contenido + notas, ejemplos = `examples_json`, cita a la fuente (con marca si hay). Pregunta → además `knowledge_question` con el contenido como enunciado. La UI abre el editor existente con ese input; al guardar llama a `create_knowledge_item_from_capture { captureId, input }`, que crea la tarjeta (misma ruta y versión `create` que hoy) + `capture_card` + estado `processed` en una transacción.

### IPC
| Comando | Entrada | Salida | Errores |
|---|---|---|---|
| `create_capture` | `CaptureInput` | `Capture` | validation, db |
| `update_capture` | `{ id, input }` | `Capture` | validation, not_found, db |
| `list_captures` | `{ view: pending\|postponed\|processed\|archived, limit, offset }` | `CapturePage { items, counts }` | db |
| `get_capture` | `{ id }` | `CaptureDetail` (tarjetas generadas, duplicados) | not_found, db |
| `postpone_capture` / `reactivate_capture` | `{ id, until? }` / `{ id }` | `Capture` | validation, not_found, db |
| `set_capture_archived` | `{ id, archived }` | `Capture` | not_found, db |
| `delete_capture` | `{ id }` | `()` | validation (tiene tarjetas), not_found, db |
| `create_source_from_capture` | `{ id }` | `CaptureDetail` | validation, not_found, db |
| `list_capture_duplicates` | `{}` | `number[][]` | db |
| `merge_captures` | `{ targetId, otherIds }` | `CaptureDetail` | validation, not_found, db |
| `prepare_card_from_capture` | `{ id, domainId?, cardTypeId? }` | `ItemInput` | not_found, db |
| `create_knowledge_item_from_capture` | `{ captureId, input }` | `ItemDetail` | validation, not_found, db |
`get_knowledge_item` añade `capturedFrom?: { captureId, createdAt }`.

### UI
- `QuickCaptureDialog` en `AppShell`: botón "Capturar" en la cabecera y atajo de ventana. Foco en contenido; chips de tipo; campos opcionales plegados ("Más": título, dominio, fuente existente o texto, URL, marca). ⌘↵ guarda, Esc cierra; aviso "Guardado en la bandeja".
- Sección **Bandeja** con contador y pestañas Pendientes / Pospuestas / Procesadas / Archivadas; aviso de duplicados; panel de captura con acciones.

## Supuestos
- Atajo ⌘⇧K solo con la ventana enfocada; un atajo global necesitaría `global-shortcut` (permiso nuevo, cambio aparte).
- Eliminar es borrado real para capturas sin tarjetas (lo pide el enunciado); con tarjetas solo se archiva (principio de historia del conocimiento).
- Las ediciones de una captura sobrescriben la captura (es material sin estructurar, no conocimiento); la tarjeta resultante sí tiene versiones.
- Las capturas de tipo libro/vídeo crean la fuente solo cuando el usuario lo pide.
- Solo se posponen capturas pendientes sin tarjetas; una procesada no vuelve a la bandeja. Una captura fusionada no se elimina (es historial de la elegida). Una archivada puede convertirse en tarjeta y sigue archivada.
- La fusión no copia la marca de tiempo a una captura que no es de vídeo; como máximo 50 capturas por fusión.

## Risks / Trade-offs
- [Duplicados por igualdad normalizada no detectan paráfrasis] → deliberado: determinista y sin falsos positivos raros.

## Migration Plan
0012 aditiva sobre 0011. Rollback = no publicar la build.
