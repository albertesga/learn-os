## Context
Cierre de la Fase 6. Reutiliza `extraction_candidate` y su aprobación (Fase 4), práctica por tarjeta (Fase 3) y el plan diario (Fase 5).

## Decisions
### Modelo (migración 0020)
- `video_follow_up`: `id`, `session_id`, `due_on` (fecha local `YYYY-MM-DD`), `done_at` NULL, `answers_json`, `created_at`; sin DELETE; `done_at` solo se fija una vez.
- `video_note.verified_at` (una sola vez) ya existe desde 0019; 0020 no lo toca.
- `extraction_candidate` gana también `video_session_id` (NULL) para listar las propuestas de una sesión y contar sus tarjetas creadas.
- Los conceptos confirmados generan su propuesta en el momento de confirmar (con el texto confirmado, posiblemente editado); `generate_video_candidates` cubre preguntas, listas de actividades y marcas, y es idempotente.
- `video_session` cerrada: sin cambios (los seguimientos van en su tabla).
- Propuestas: `extraction_candidate` con `origin_kind='manual'` (o `timestamp`/`excerpt` si vienen de marca o cita) y `origin_key` estable: `vnote:<id>`, `vact:<id>:<field>:<n>`, `vconcept:<session>:<normalizado>`, `timestamp:<id>` (el mismo que usa la Fase 4, así no se duplican con la extracción de la fuente). La unicidad `(source_id, origin_kind, origin_key)` ya garantiza la idempotencia. Se añade `suggested_domain_id` y `suggested_type_key` (columnas nuevas NULL en `extraction_candidate`) para prefijar el editor.

### Tipos sugeridos (convención)
| Origen | Tipo |
|---|---|
| Vocabulario | english/word |
| Expresiones | english/expression |
| Personas | history/person (si existe; si no, note) |
| Acontecimientos / línea temporal | history/event |
| Concepto | concepto del dominio si existe; si no, note |
| Pregunta / marca | note |
Se resuelve en Rust contra `knowledge_card_type`; si la clave no existe, `note`.

### Plan diario
`db/focus.rs` suma `video_session` activo en segundos por dominio en la semana (misma función `active_seconds`).

### IPC
| Comando | Entrada | Salida |
|---|---|---|
| `get_video_consolidation(session_id)` | id | conceptos propuestos, preguntas, notas, propuestas, verificación, seguimientos |
| `confirm_video_concepts(session_id, concepts)` | | fuente actualizada |
| `generate_video_candidates(session_id)` | | propuestas |
| `verify_video_note(note_id)` | | nota |
| `schedule_video_follow_up(session_id, due_on)` / `complete_video_follow_up(id, answers)` | | seguimiento |
| `list_video_follow_ups(due_until)` / `list_video_sessions(source_id?)` | | listas |
Capability: ninguna nueva.

## Supuestos
- Fechas de seguimiento como fecha local (como "próximo repaso" de la Fase 2).
- Opciones 1/3/7 días: convención, no derivadas de [CEPEDA-2006].
