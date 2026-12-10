## Context
Fase 2: `knowledge_item.next_review_at` manual, `review_state` sin uso real, evidencia en `knowledge_evidence` y estados con `StatusRules`. Fase 5: la cola de Focus lee `next_review_at <= now`. Cambio 1 (`add-retrieval-prompts`) crea `retrieval_prompt` con programador `fsrs|skill|none`.

## Investigación FSRS (2026-12-10)
| Opción | Estado | Licencia | Encaje |
|---|---|---|---|
| **`fsrs` (fsrs-rs) 7.0.0** — crates.io, 10-nov-2026, repo `open-spaced-repetition/fsrs-rs` | Mantenida (versiones 6.2→7.0 en 2026), usada por Anki; FSRS-6 y FSRS-7; programador + optimizador | BSD-3-Clause | Rust, que es donde vive la lógica de dominio (CLAUDE.md). Sin red. Dependencias puras Rust (ndarray, rayon, rand, serde…; ya no usa `burn`). Compila con el toolchain del proyecto (probado en contenedor: FSRS-6 con 21 parámetros) |
| `rs-fsrs` 1.2.1 | Última versión oct-2024; solo FSRS-5 (según awesome-fsrs) | no estándar en crates.io | Más ligera pero desactualizada |
| `ts-fsrs` | Mantenida, FSRS v3–v7 | MIT | TypeScript: obligaría a programar en el frontend, contra la regla "el frontend no programa repasos" |
| Reimplementar | — | — | Sin justificación: la librería oficial cubre lo necesario y está probada |
Fuentes: crates.io API (`fsrs`, `rs-fsrs`), README y código de `fsrs` 7.0.0, lista oficial github.com/open-spaced-repetition/awesome-fsrs.

**Decisión**: `fsrs = "=7.0.0"` fijado, con `FSRS6_DEFAULT_PARAMETERS`. FSRS-7 acaba de publicarse (nov-2026) y Anki aún no lo integra; FSRS-6 es la versión en producción más usada. El registro guarda `algorithm` y `params_json`, así que cambiar a FSRS-7 o a parámetros optimizados más adelante es un ajuste, no un cambio de esquema. FSRS es documentación técnica, no evidencia de eficacia [FSRS]; el principio de espaciar y recuperar sí tiene evidencia [CEPEDA-2006], [ROEDIGER-KARPICKE-2006], [DUNLOSKY-2013].

## Decisions
### Esquema (migración 0022)
| Tabla | Columnas clave | Mutabilidad |
|---|---|---|
| `review_settings` (id=1) | `max_reviews_per_day` 100, `max_minutes_per_day` 30, `new_per_day` 10, `windows_json` [], `desired_retention` 0.90, `max_interval_days` 365, `relearn_minutes` 10, `domain_priority_json` {}, `algorithm` 'fsrs-6', `params_json`, `updated_at` | Fila única editable |
| `review_schedule` | `prompt_id` PK, `phase` (new/learning/review/relearning/suspended), `stability`, `difficulty`, `stability_fast`, `due_at`, `last_reviewed_at`, `reps`, `lapses`, `introduced_on`, `updated_at` | Caché reconstruible desde `review_log` + `review_deferral` |
| `review_log` | `id`, `prompt_id`, `item_id`, `knowledge_state`, `attempt_no`, `rating` 1–4, `outcome`, `reviewed_at`, `shown_at`, `duration_seconds`, `elapsed_days` (real), `due_before`, `state_before_json`, `state_after_json`, `next_due_at`, `perceived_difficulty`, `feedback`, `answer_text`, `origin` (review/focus), `focus_session_id`, `algorithm`, `params_json`, `desired_retention`, `voids_id`, `created_at` | Inmutable (triggers) |
| `review_deferral` | `id`, `prompt_id`, `kind` (manual/auto_limit/manual_date), `from_due`, `to_due`, `reason`, `created_at` | Inmutable |
| `consolidation_policy` | `card_type_key` NULL (= genérica), `domain_id`, `required_states_json`, `min_interval_days` 21, `long_interval_days` 7, `needs_application`, `updated_at` | Editable; cambios en `consolidation_policy_history` inmutable |
| `knowledge_item.review_priority` | 0/1/2 (baja/normal/alta), defecto 1 | Columna nueva |
Las auto-aplazadas por límite no se escriben (se recalculan cada día); solo se registran las pospuestas por el usuario y "repasar en esta fecha".

### Dominio puro
- `domain/review.rs`: envoltorio de `fsrs::FSRS` (`schedule(prev, rating, now, settings) -> ScheduledState`): elapsed fraccional con `next_states_with_elapsed_days`, intervalo redondeado a días enteros ≥1 para Difícil/Bien/Fácil (vencimiento al inicio del día local), Otra vez → `now + relearn_minutes`; tope `max_interval_days`. `replay(logs, deferrals)` para reconstruir y anular (`voids_id`). Sin fuzz: determinismo.
- `domain/review_queue.rs`: `build_queue(candidates, settings, today_stats, now) -> Queue { items, deferred: Vec<(prompt, reason)>, new_paused, catch_up_days }`.
- `domain/consolidation.rs`: amplía `StatusRules` con la política por tipo y calcula hitos por estado de conocimiento (aciertos, intervalo más largo acertado). "Recuperado tras un intervalo largo" = acierto con `elapsed_days ≥ long_interval_days`.
- Mapeo a evidencia: Otra vez→fail, Difícil→partial, Bien/Fácil→success (decisión conservadora: Difícil no cuenta como acierto para consolidar).

### Políticas por defecto (convenciones)
- Genérica: como Fase 2 (2 días; 3 días en ≥21 días + aplicación), sin estados exigidos.
- Inglés palabra/expresión/idiom/phrasal/colocación: significado, forma y uso en contexto; aplicación exigida.
- Historia acontecimiento/persona/concepto: recuerdo de significado (+ cronología si tiene fecha); aplicación no exigida.
- Retórica técnica/falacia y Humor técnica: significado; aplicación exigida.

### Integración
- `next_review_at` = mín(`due_at`) de preguntas FSRS activas, mantenido en la misma transacción. El editor de tarjeta, al fijar fecha, llama a `set_card_review_date` (evento `manual_date`).
- `knowledge_item.review_state` se deriva: new / learning / review / suspended.
- Focus: `db/focus.rs` sustituye la consulta por `review_queue(domain)`; la etapa de recuperación con origen cola muestra preguntas y llama a `record_review` con `origin = focus`.

### IPC
| Comando | Entrada | Salida |
|---|---|---|
| `get_review_queue` | `domain_id?` | `ReviewQueue` (items, aplazados con motivo, nuevas pausadas, días para ponerse al día, ventana) |
| `record_review` | `prompt_id`, `rating`, `shown_at`, `answer_text?`, `feedback?`, `perceived_difficulty?`, `origin`, `focus_session_id?` | `ReviewResult` (próximo repaso, intervalos) |
| `preview_review_intervals` | `prompt_id` | intervalos de las 4 valoraciones |
| `void_review` | `review_id`, `rating_corregido?` | `ReviewResult` |
| `postpone_reviews` | ámbito (pregunta/tarjeta/hoy), días o fecha | resumen |
| `set_card_review_date` | `item_id`, fecha | `()` |
| `get_prompt_history` | `prompt_id` | `ReviewLog[]` + estado |
| `get_review_settings` / `update_review_settings` | ajustes | ajustes |
| `get_consolidation_policies` / `update_consolidation_policy` | política | política |
Errores: `Validation`, `NotFound` (AppError existente). Sin permisos nuevos.

## Risks / Trade-offs
- Dependencia nueva con `rayon`/`ndarray`: mayor tiempo de compilación (~18 s en limpio en el contenedor); aceptable.
- Conflicto de numeración con la Fase 7 (0021/0022): la rama que se mergee segunda renumera.
- Cambiar la semántica de `next_review_at` afecta a búsqueda y exportación: se mantiene la columna (calculada), así que siguen funcionando.

## Supuestos
- Todos los valores por defecto (100 repasos, 30 min, 10 nuevas, retención 0,90, 365 días, 10 min, 20 s) son convenciones configurables; 0,90 es el valor del ejemplo oficial de fsrs-rs, no una recomendación científica.
- Difícil = parcial para la evidencia de estado.
- Sin optimizador de parámetros en esta fase.
- El día de repaso empieza a las 00:00 locales.
