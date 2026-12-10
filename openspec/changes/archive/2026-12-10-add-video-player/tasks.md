## 1. Datos y reglas
- [x] 1.1 Migración 0016 (`video_source`, backfill de vídeos existentes, `video_timestamp.kind`, trigger recreado); tests: base de la Fase 5 poblada migra sin pérdida, vídeo Fase 4 queda `location='web'`, UPDATE de `kind` falla, capítulo sin etiqueta falla.
- [x] 1.2 `domain/video.rs`: `youtube_id`, `embed_url`, `chapter_at`, `validate_local_video_path`; tests por escenario.

## 2. Backend e IPC
- [x] 2.1 `db/sources.rs` y `db/video.rs`: guardar/leer `video_source` (web o local, entrevista, duración, idioma), marcas con tipo, `VideoPlayerDto`; tests.
- [x] 2.2 Comandos `get_video_player`, `pick_local_video`, `prepare_local_video` (allow_file), `open_local_video`; `Cargo.toml` feature `protocol-asset`; `tauri.conf.json` CSP + `assetProtocol`; tests Rust (ruta inexistente, extensión no admitida).
- [x] 2.3 Wrappers `src/lib/ipc/video.ts` y ampliación de `sources.ts` con Zod; tests Vitest con IPC mockeado.

## 3. UI
- [x] 3.1 Formulario de fuente: subtipo entrevista, ubicación web/local (diálogo), duración e idioma; tests de componente.
- [x] 3.2 Pantalla de reproductor: iframe YouTube, `<video>` local con controles, reloj de visionado, abrir fuera, metadatos; tests de componente (iframe con sandbox y `start`, −10 s, reloj).
- [x] 3.3 Captura de marcas y capítulos con capítulo actual y salto; tests de componente.

## 4. Verificación
- [x] 4.1 `scripts/verify.sh` en verde, `spec-verifier` y `tauri-security-auditor` (CSP, asset protocol).
- [x] 4.2 Prueba manual en macOS documentada en el PR (iframe YouTube y vídeo local) — pendiente: la hace Tito tras el merge (ver PR).
