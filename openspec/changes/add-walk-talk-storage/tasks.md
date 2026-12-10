## 1. Datos
- [ ] 1.1 Migración 0021 (plantillas y 25 modos) con validación Rust contra `practice_method`; tests de catálogo y triggers.
- [ ] 1.2 Migración 0022 (ajustes, sesión, eventos, prompts, respuestas, grabaciones, transcripciones, evaluaciones) con triggers append-only; tests de migración sobre BD de la Fase 6.
- [ ] 1.3 `domain/audio_session.rs`: validar plan (minutos, plantilla, modos, tarjetas), timeline de eventos, reglas de evaluación (dimensiones, rúbrica, `rubric_outcome`); tests.

## 2. Backend e IPC
- [ ] 2.1 `db/audio_sessions.rs` y comandos de catálogo, tarjetas, ajustes, sesión, eventos y respuestas; tests.
- [ ] 2.2 Archivos de audio: `save_recording` (raw, lista blanca, límite), `read_recording`, `delete_recording`; tests con `tempfile`.
- [ ] 2.3 Transcripciones versionadas y `assess_response` → `practice_attempt`; minutos en plan diario de Focus; tests.
- [ ] 2.4 Wrappers `src/lib/ipc/audio.ts` con Zod; tests Vitest con IPC mockeado.

## 3. Verificación
- [ ] 3.1 `scripts/verify.sh`, `spec-verifier` y `tauri-security-auditor` (escritura de archivos).
