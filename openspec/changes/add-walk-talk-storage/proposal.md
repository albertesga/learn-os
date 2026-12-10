## Why
Walk & Talk necesita guardar sesiones de audio, prompts, respuestas, grabaciones, transcripciones y evaluaciones con su historial, en local y sin servidor, y conectar los resultados con los motores de la Fase 3 (intentos de práctica y evidencia por capacidad). Segundo cambio de la Fase 7.

## What Changes
- **Migración 0021 (catálogo)**: `audio_session_template` (AudioSessionTemplate) y `walk_talk_mode` sembrados como datos y validados en Rust contra `practice_method`.
- **Migración 0022 (sesiones)**: `audio_settings` (AudioSettings, fila única), `audio_session` (AudioSession) con eventos append-only, `audio_prompt` (AudioPrompt), `audio_response` (AudioResponse), `audio_recording` (AudioRecording), `speech_transcript` (SpeechTranscript, versiones append-only) y `speech_assessment` (SpeechAssessment).
- **Archivos de audio** en `$APPDATA/audio/<sesión>/<respuesta>.<ext>` escritos solo por Rust (tipos admitidos m4a/mp4, webm, wav; límite de tamaño). La BD guarda ruta relativa, tipo, bytes, duración y hash.
- **Borrar una grabación** elimina el archivo y conserva la fila con `deleted_at` (el historial no se sobrescribe; el audio es dato personal y el usuario puede quitarlo).
- **Integración con motores**: al evaluar una respuesta se registra un `practice_attempt` del método del modo (dimensión, resultado por rúbrica, duración, repetición), así el progreso por capacidad lo cuenta sin lógica nueva.
- **Tiempo**: los minutos de sesiones de audio completadas cuentan en el plan diario de Focus, como el vídeo.
- **Comandos IPC** para catálogo, ajustes, crear/guardar sesión planificada, eventos, respuestas, subir/leer/borrar audio, transcripciones y evaluaciones, historial de intentos por prompt.

Fuera de alcance: UI, TTS y micrófono (cambio 3), app móvil y paquete de sincronización (cambio móvil), transcripción automática en escritorio.

## Capabilities
### New Capabilities
- `walk-talk-sessions`: almacenamiento e historial de Walk & Talk.

### Modified Capabilities
(ninguna; `focus-sessions` ya suma minutos de otras sesiones vía consulta, se amplía en design)

## Impact
`src-tauri/migrations/0021_walk_talk_catalog.sql`, `0022_audio_sessions.sql`; `domain/audio_session.rs`, `db/audio_sessions.rs`, `commands/audio_sessions.rs`, `lib.rs`; `src/lib/ipc/audio.ts`.

## Sensibilidad
- Datos/esquema: sí — 9 tablas nuevas; audio de voz del usuario en disco.
- Migraciones: sí — 0021 y 0022.
- Permisos/capabilities: no — comandos propios; sin plugin `fs` en el frontend.
- Seguridad (CSP, updater, secretos, privacidad): sí — privacidad del audio: solo local, ruta construida en Rust (sin rutas del frontend), límite de tamaño, borrado por el usuario.
