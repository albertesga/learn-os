## 1. Datos y reglas
- [ ] 1.1 Migración 0018 (catálogo `video_activity_type`, 8 genéricas + 20 de dominio) y validación del catálogo en Rust; tests: claves de rúbrica/método existen, campos válidos.
- [ ] 1.2 Migración 0019 (`video_session`, eventos, `video_note`, `video_learning_activity`, `video_timestamp.session_id`, triggers); tests de inmutabilidad y migración de base poblada.
- [ ] 1.3 `domain/video_session.rs`: `due_pause`, `active_seconds`, `recall_window`, validación de respuestas; tests por escenario.

## 2. Backend e IPC
- [ ] 2.1 `db/video_sessions.rs` y comandos (inicio, eventos, modo de pausa, notas, actividades con revelado, predicción, fin); tests Rust.
- [ ] 2.2 Wrappers `src/lib/ipc/videoSessions.ts` con Zod; tests Vitest.

## 3. UI
- [ ] 3.1 Inicio de sesión y vista de sesión (reproductor + notas + panel de actividades + avisos de pausa + continuo); sección "Vídeo" en el shell; tests de componente.
- [ ] 3.2 Formularios de actividad por campos, "Pausa y recuerda" con revelado posterior, predicción con comprobación y rúbricas; tests de componente.

## 4. Verificación
- [ ] 4.1 `scripts/verify.sh`, `spec-verifier` y `learning-evidence-reviewer`; añadir SZPUNAR-2013 al registro de fuentes.
