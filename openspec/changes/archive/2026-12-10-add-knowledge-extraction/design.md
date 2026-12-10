## Context
Tercer cambio de la Fase 4. Usa las fuentes, citas y marcas de `add-learning-sources` y el editor de tarjetas de la Fase 2.

## Decisions
### Modelo (migración 0013)
`extraction_candidate`: `id`, `source_id`, `origin_kind` (concept/excerpt/timestamp/manual), `origin_key` (concepto normalizado, id de cita o de marca; manual = uid), `excerpt_id` NULL, `timestamp_id` NULL, `title`, `body`, `status` (pending/approved/rejected), `item_id` NULL, `created_at`, `decided_at`. UNIQUE(`source_id`, `origin_kind`, `origin_key`) para la idempotencia. Sin DELETE (trigger); `approved` es final.

### Reglas puras (`domain/extraction.rs`)
`candidates_from_source(source, excerpts, timestamps) -> Vec<CandidateDraft>`: concepto → título = concepto, cuerpo vacío; cita → título = primeras 8 palabras de la cita + "…", cuerpo = cita literal; marca con etiqueta → título = etiqueta, cuerpo = nota. Sin texto inventado: test de que todo texto de salida es subcadena de la entrada (salvo "…"). `missing_inputs(...)` para el aviso de fuente vacía.

### Aprobación
`prepare_card_from_candidate { candidateId, domainId, cardTypeId }` (el usuario elige ambos antes de abrir el editor) → `ItemInput` (título, cuerpo en notas o, si es cita, como ejemplo `sentence`, cita a la fuente con `excerpt_id`/`timestamp_id`). `approve_candidate { candidateId, input }` exige que la tarjeta conserve la referencia a la fuente, crea la tarjeta (ruta existente) y marca `approved` en una transacción. `set_candidate_rejected` descarta o recupera.

### IPC
| Comando | Entrada | Salida | Errores |
|---|---|---|---|
| `generate_candidates` | `{ sourceId }` | `{ created: number, missing: string[], candidates: Candidate[] }` | not_found, db |
| `list_candidates` | `{ sourceId }` | `Candidate[]` | db |
| `add_manual_candidate` | `{ sourceId, title, excerptId?, timestampId? }` | `Candidate` | validation, not_found, db |
| `prepare_card_from_candidate` | `{ candidateId, domainId, cardTypeId }` | `ItemInput` | validation, conflict, not_found, db |
| `approve_candidate` | `{ candidateId, input }` | `ItemDetail` | validation, conflict (ya aprobada), not_found, db |
| `set_candidate_rejected` | `{ candidateId, rejected }` | `Candidate` | validation, not_found, db |

### UI
Pestaña "Extraer tarjetas" en la ficha de fuente: botón "Proponer tarjetas", lista Pendientes / Aprobadas / Descartadas, cada una con origen y acciones Aprobar (abre editor) / Descartar; formulario de propuesta manual.

## Supuestos
- No se analizan transcripciones automáticamente (extraer palabras o frases sería una heurística que podría "inventar" estructura); el usuario convierte fragmentos en citas o marcas y de ahí salen propuestas.
- Las propuestas no sugieren dominio ni tipo: el usuario elige (evita clasificar sin base).

## Risks / Trade-offs
- [Más pasos que una IA] → aceptado por el principio de independencia de IA; las propuestas ahorran tecleo y conservan procedencia.

## Migration Plan
0013 aditiva sobre 0012. Rollback = no publicar la build.
