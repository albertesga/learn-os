## Context
El núcleo TS (`add-walk-talk-core`) planifica y controla la sesión. Rust es la fuente de verdad de lo guardado y revalida: duración permitida, plantilla y modos del catálogo, tarjetas existentes del dominio, regla de rúbrica.

## Decisions
### Esquema
| Entidad | Tabla | Notas |
|---|---|---|
| AudioSessionTemplate | `audio_session_template` (`key`, `label`, `description`, `stages_json` [{stage, weight}], `sort_order`) | Datos, sin borrado (trigger) |
| (modos) | `walk_talk_mode` (`key`, `domain_id`, `label`, `stages_json`, `method_key` FK, `card_types_json`, `min_cards`, `script_json`, `think_seconds`, `answer_seconds`, `listen_only`, `sort_order`) | 25 modos sembrados |
| AudioSettings | `audio_settings` (id=1; `rate`, `voice_es`, `voice_en`, `think_seconds`, `auto_listen` 0, `confirm_before_answer` 1, `keep_audio` 1, `recognition_engine` 'none', `earcons` 1, `updated_at`) | Fila única |
| AudioSession | `audio_session` (`id`, `domain_id`, `template_key`, `minutes` ∈ {10,20,30,45,60}, `level` NULL/A1–C2, `topic_id` NULL, `seed`, `plan_json`, `device` 'desktop'/'mobile', `status`, `created_at`, `ended_at`) + `audio_session_event` append-only (start, pause, resume, auto_pause, listen_only_on/off, stop) | Plan congelado al empezar |
| AudioPrompt | `audio_prompt` (`id`, `session_id`, `ordinal`, `stage`, `mode_key`, `method_key`, `item_ids_json`, `spoken_json`, `model_text`) | Inmutable |
| AudioResponse | `audio_response` (`id`, `prompt_id`, `attempt_no`, `started_at`, `duration_seconds`, `status` answered/skipped/not_now, `repeats_response_id`, `notes`, `practice_attempt_id`) | Append-only salvo notas |
| AudioRecording | `audio_recording` (`id`, `response_id`, `rel_path`, `mime`, `bytes`, `duration_seconds`, `sha256`, `created_at`, `deleted_at`) | Archivo en `$APPDATA/audio` |
| SpeechTranscript | `speech_transcript` (`id`, `response_id`, `version`, `text`, `engine`, `locality` local/external/manual, `language`, `created_at`) | Editar = nueva versión |
| SpeechAssessment | `speech_assessment` (`id`, `response_id`, `assessment_key`, `criteria_json`, `dimensions_json`, `cefr_reference_json`, `feedback`, `reflection`, `portfolio`, `outcome`, `created_at`) | Una por respuesta; reevaluar crea otra |
Triggers: sin borrado en catálogo, sesiones, prompts, respuestas, transcripciones y evaluaciones; `audio_recording` solo permite fijar `deleted_at`.

### Archivos
`save_recording(response_id, mime, bytes)`: cuerpo crudo por IPC (`tauri::ipc::Request` con `InvokeBody::Raw`), máx. 50 MB (convención), MIME en lista blanca; Rust crea `audio/<session_id>/` bajo `app_data_dir()` y escribe `<response_id>-<n>.<ext>`. Lectura con `tauri::ipc::Response` (bytes) para reproducir con `blob:`; o protocolo `asset` con `allow_file` como el vídeo local (se decide en el cambio 3; ambas sin rutas del frontend).

### Motores
`assess_response` valida criterios contra `assessment_method.criteria_json` (Retórica/Humor) o las cinco dimensiones (Inglés), calcula `outcome` con `exercise::rubric_outcome` y crea `practice_attempt` (`exercise_json` = prompt, `answer_json` = {transcript_id, recording_id, notes}). Repetición: `repeats_response_id` → `repeats_attempt_id`.

### IPC
| Comando | Entrada | Salida |
|---|---|---|
| `get_walk_talk_catalog` | — | plantillas, modos, métodos/rúbricas |
| `get_walk_talk_cards(domain_id, topic_id?)` | — | `CardSnapshot[]` |
| `get_audio_settings` / `update_audio_settings` | ajustes | ajustes |
| `create_audio_session` | plan del núcleo + parámetros | sesión (revalidada) |
| `record_audio_session_event` | id, tipo | timeline |
| `record_audio_response` | prompt, estado, duración, repite | respuesta |
| `save_recording` (raw) / `read_recording` / `delete_recording` | id | recording / bytes / () |
| `add_transcript` | respuesta, texto, engine, locality | versión |
| `assess_response` | criterios/dimensiones, feedback, reflexión | evaluación + intento |
| `get_audio_session` / `list_audio_sessions` / `get_prompt_history(mode, item)` | — | DTOs |
Errores: `Validation`, `NotFound`, `Io` (AppError existente).

## Supuestos
- Límite 50 MB por grabación y m4a/mp4, webm, wav: convención.
- Una respuesta puede tener varias grabaciones (repetir intento) y varias transcripciones versionadas.
- Sin cifrado del audio en reposo (igual que la BD actual); se documenta.
