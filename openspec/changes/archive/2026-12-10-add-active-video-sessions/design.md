## Context
Tercer cambio de la Fase 6. Reutiliza: reproductor y reloj (`add-video-player`), segmentos (`add-video-transcripts`), patrón de eventos append-only y "abierta/cerrada" de `focus_session` (Fase 5), rúbricas `assessment_method` y métodos `practice_method` de la Fase 3.

## Decisions
### Modelo
| Entidad pedida | Tabla | Notas |
|---|---|---|
| VideoSession | `video_session` | `source_id`, `domain_id`, `objective`, `pause_interval_minutes` NULL=continuo (CHECK 2–60), `activity_keys_json`, `status` active/paused/completed, `position_seconds`, `reflection`, `follow_up_on` (cambio 4), `started_at`, `ended_at`; índice único de una abierta; cerrada = inmutable (trigger, salvo lo que el cambio 4 permita) |
| (eventos) | `video_session_event` | start/pause/resume/auto_pause/complete; append-only |
| VideoTimestamp | `video_timestamp` + `session_id` NULL | trigger de inmutabilidad recreado |
| VideoNote | `video_note` | `source_id`, `session_id` NULL, `seconds` NULL, `kind` note/question/concept/verify, `body`, `verified_at` NULL (solo se fija una vez; la columna y su trigger están en 0019, el uso en el cambio 4), `archived_at`; inmutable salvo esas dos |
| VideoLearningActivity | `video_learning_activity` | `session_id`, `type_key`, `seconds`, `window_start_seconds` NULL, `response_json` (campos y elementos), `self_check_json`, `outcome` NULL (predicción, una vez), `created_at`; append-only salvo `outcome` NULL→valor |
| (catálogo) | `video_activity_type` | `key`, `domain_id` NULL (genérica), `label`, `instructions`, `fields_json` (`{key,label,kind: text|long_text|items}`), `assessment_key` NULL → `assessment_method`, `retrieval_first` (0/1), `sort_order` (no hay `method_key`: las actividades de vídeo no se vinculan a métodos de práctica); validado en Rust al arrancar (como el registro de la Fase 3) |

### Mapa de actividades por dominio → Fase 3
| Actividad | Rúbrica / método |
|---|---|
| Comprensión oral | `en_listening_rubric` |
| Observación de pronunciación | `en_pronunciation_rubric` (inteligibilidad, no acento nativo [COE-PHONOLOGY]) |
| Resumen oral | `en_oral_rubric` (texto o "lo dije en voz alta"; sin grabación) |
| Vocabulario / Expresiones | sin rúbrica; campo `items` (alimenta propuestas en el cambio 4) |
| Causas y consecuencias | `hi_causal_rubric` |
| Verificación de fuentes | `hi_corroboration_rubric` |
| Interpretaciones alternativas | `hi_context_rubric` `TODO(verify)` si encaja mejor `hi_source_rubric` |
| Línea temporal / Personas y acontecimientos | `items` |
| Tesis y pruebas | `rh_toulmin_rubric` |
| Técnicas persuasivas | `rh_analysis_rubric` |
| Reconstruir discurso | `rh_map_rubric` |
| Contraargumentos | `rh_counter_rubric` |
| Preparación y remate / Técnicas / Callbacks | `hu_structure_rubric` |
| Timing | `hu_delivery_rubric` |
| Versiones alternativas | `hu_ideation_rubric` |
Genéricas: explicar → `ge_explanation_rubric`; conectar → `ge_explanation_rubric`; resto sin rúbrica (autoevaluación de recuerdo para "pausa y recuerda").

### Reglas puras (`domain/video_session.rs`)
- `due_pause(position, interval, last_pause_at) -> bool`: `position - last_pause_at >= interval*60`; continuo → nunca.
- `active_seconds(events, now)` (misma semántica que Focus).
- `recall_window(last_pause_position, position)`; filtra notas, marcas y segmentos con `start` en el intervalo (segmentos sin tiempo excluidos).
- Validación de respuestas contra `fields_json`.

### Evidencia
[ROEDIGER-KARPICKE-2006] y [DUNLOSKY-2013] respaldan intentar recordar antes de consultar. [ZHANG-2025] (solo metadatos) y [SZPUNAR-2013] (Szpunar, K. K., Khan, N. Y., & Schacter, D. L. (2013). *Interpolated memory tests reduce mind wandering and improve learning of online lectures.* PNAS. https://doi.org/10.1073/pnas.1221764110 — metadatos verificados en Semantic Scholar el 2026-12-10; resultados `TODO(verify)`) se citan solo como contexto, sin cifras. El intervalo de 10 min es convención del producto, no un valor de la literatura. Se añadirá SZPUNAR-2013 al registro de fuentes como "solo metadatos".

### IPC
| Comando | Entrada | Salida | Errores |
|---|---|---|---|
| `list_video_activity_types(domain_id)` | dominio | tipos | — |
| `start_video_session(input)` | fuente, dominio, objetivo, intervalo, actividades | `VideoSessionDto` | Validation, Conflict (ya hay una abierta) |
| `get_open_video_session()` / `get_video_session(id)` | — / id | DTO con notas, actividades, tiempo | NotFound |
| `video_session_event(id, kind, position)` | | DTO | Validation (transición inválida) |
| `set_video_pause_mode(id, interval)` | | DTO | Validation |
| `add_video_note` / `archive_video_note` | | nota | Validation |
| `record_video_activity(input)` | tipo, minuto, ventana, respuesta, autoevaluación | actividad + `RecallReveal` si procede | Validation |
| `set_prediction_outcome(id, outcome)` | | actividad | Validation (ya fijado) |
| `finish_video_session(id)` | | DTO | Validation |
Capability: ninguna nueva.

## Supuestos
- Intervalo por defecto 10 min (convención), recordando el último.
- Al pausar el vídeo local o recibir un aviso, el reproductor registra `auto_pause` solo si el usuario no estaba ya en pausa.
- Las actividades no generan evidencia de capacidad (coherente con Focus).
- El resumen oral no graba audio.

## Evidencia
[ROEDIGER-KARPICKE-2006] y [DUNLOSKY-2013] respaldan recuperar antes de consultar; su aplicación al vídeo con autoevaluación es por analogía y no está probada. [ZHANG-2025] y [SZPUNAR-2013] son solo metadatos `TODO(verify)`: no respaldan cifras ni conclusiones.
