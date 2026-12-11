## Context
`learning_goal` (Fase 1) es nivel actual/objetivo por dominio y subdestreza (CEFR); se conserva como perfil. Las metas de la Fase 9 son otra cosa: objetivos concretos medibles. Tabla nueva `study_goal` para no mezclar semánticas ni romper el perfil.

## Decisiones
- **Tablas** (migración 0024, STRICT, fechas ISO-8601 UTC; fechas límite como fecha local `YYYY-MM-DD`):
  - `study_goal(id, domain_id, title, start_level, target_value, unit, deadline_on, priority 1-3, status, measure_kind, measure_json, started_on, created_at, updated_at)`; `measure_kind` con CHECK de los 4 métodos; trigger sin DELETE.
  - `study_goal_milestone(id, goal_id, title, target_value NULL, done_at NULL, sort_order)`.
  - `study_goal_card(goal_id, item_id)`, `study_goal_skill(goal_id, skill_key)`.
  - `study_goal_check(id, goal_id, occurred_on, note, rubric_ratio NULL, voids_id NULL)`: inmutable, corrección = fila nueva.
  - `study_goal_history(id, goal_id, snapshot_json, created_at)`: inmutable.
- **Medición** en `domain/goals.rs` (pura): recibe contadores ya consultados y devuelve `{current, target, explanation}`. Las consultas viven en `db/goals.rs`:
  - `cards_created`: `knowledge_item.created_at >= started_on`, filtro por `card_type_key`/tema (`measure_json`), no archivadas.
  - `cards_status`: estado de tarjeta ≥ mínimo según el orden captured < … < consolidated; ámbito = vinculadas o filtro.
  - `practice_successes`: `practice_attempt.outcome='success'` desde `started_on`, filtro por método o por métodos de la habilidad vinculada.
  - `manual_checks`: checks no anulados.
- **Ritmo necesario** = (objetivo − actual) / semanas restantes; solo informativo.
- Plantillas: constante en Rust (datos de ejemplo), no en BD.
- Sin ámbito global: la API no expone ningún agregado entre metas.

## Comandos IPC (Result<T, AppError>)
`list_goals(filter)`, `get_goal(id)`, `save_goal(input)` (crea/edita + historial), `set_goal_status(id, status)`, `set_milestone_done(id, done)`, `link_goal_cards(id, ids)`, `link_goal_skills(id, keys)`, `add_goal_check(input)`, `void_goal_check(id)`, `goal_history(id)`, `goal_templates(domain_id)`. Errores: `validation`, `not_found`. Sin permisos de capability nuevos.

## Supuestos
- Prioridad 1–3 y orden de estados de tarjeta son convenciones del producto (no hay fuente científica; no se afirma eficacia).
- `started_on` por defecto = fecha de creación, editable.
- Las metas lograda/abandonada dejan de contar para el plan diario.

## Riesgos
Medición desde tablas con volumen: índices ya existen por dominio/fecha; consultas por meta bajo demanda.
