## Context
Fase 3: `practice_attempt` inmutable con `method_key`, `outcome`, `feedback_json` (criterios de rúbrica), `repeats_attempt_id`. Métodos orales y de producción con rúbricas (`assessment_method.criteria_json`). Fase 7 (pendiente) crea `practice_attempt` desde Walk & Talk.

## Decisions
### Por qué no FSRS
FSRS modela la probabilidad de recordar un ítem tras un intervalo [FSRS]. Para fluidez oral, construcción de argumentos o generación de humor el registro de evidencia no tiene estudios verificados que respalden esas probabilidades; para repetición de tareas solo hay metadatos [ABDI-TABARI-2025] (`TODO(verify)`). Por eso la programación es una regla de frecuencia ajustada por rendimiento, presentada como convención.

### Esquema (migración 0023)
| Tabla | Columnas clave | Mutabilidad |
|---|---|---|
| `practice_skill` | `key`, `label`, `domains_json`, `method_keys_json`, `sort_order` | Semilla, sin borrado |
| `skill_practice_plan` | `id`, `skill_key`, `domain_id`, `goal`, `frequency_per_week` 1–7, `difficulty` 1–5, `assessment_key`, `target_repetitions` NULL, `reference_attempt_id` NULL, `status` active/paused/completed, `created_at`, `updated_at` | Editable; `skill_plan_history` inmutable |
| `skill_practice_log` | `id`, `plan_id` NULL, `prompt_id` NULL, `practice_attempt_id`, `outcome`, `rubric_ratio`, `difficulty`, `occurred_at`, `next_due_at`, `ladder_step` NULL, `reason_json`, `created_at` | Inmutable |
| `skill_settings` (id=1) | `max_per_day` 3, `fail_factor` 0.5, `partial_factor` 0.75, `ladder_json` [1,3,7,14,30], `suggest_after` 2, `suggest_ratio` 0.8 | Editable |
Semilla de métodos por habilidad: Speaking (en_speaking, en_pronunciation, rh_one_minute), Storytelling (hu_storytelling, en_speaking), Argumentos (rh_build_argument, rh_counterargument, rh_steelman, rh_defend_opposite), Fuentes (hi_source_analysis, hi_corroboration, hi_contextualization), Humor (hu_punchlines, hu_exaggeration, hu_incongruity, hu_misdirection, hu_contrast, hu_rule_of_three, hu_callback, hu_improv), Narraciones repetidas (en_task_repetition, hu_storytelling).

### Dominio puro
`domain/skill_schedule.rs`: `next_plan_due(plan, last: Option<Perf>, now, settings) -> (due, Reason)`, `next_prompt_due(step, outcome, now, ladder)`, `difficulty_suggestion(last_n)`, `pick_today(pending, max) -> (today, deferred)`.

### Enlace con intentos
Al registrar un `practice_attempt` (Fase 3, Focus, futuro Walk & Talk), `db/practice.rs` busca planes activos del dominio cuyo skill incluye el método y escribe `skill_practice_log`. Para preguntas de producción, la práctica se lanza desde la pregunta y el intento lleva `prompt_id` en `exercise_json`.

### IPC
| Comando | Entrada | Salida |
|---|---|---|
| `list_practice_skills` | — | `PracticeSkill[]` |
| `list_skill_plans` / `create_skill_plan` / `update_skill_plan` / `set_skill_plan_status` | plan | `SkillPlan` |
| `get_skill_queue` | `domain_id?` | pendientes de hoy, aplazados, sugerencias |
| `get_skill_plan_history` | `plan_id` | `SkillPracticeLog[]` |
| `get_skill_settings` / `update_skill_settings` | ajustes | ajustes |
Errores: `Validation`, `NotFound`. Sin permisos nuevos.

## Supuestos
- Todos los factores, la escalera y los límites son convenciones configurables.
- Un intento cuenta para todos los planes activos que incluyan su método en ese dominio.
- Sin evaluación automática; la rúbrica la marca el usuario.
