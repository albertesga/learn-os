## 1. Datos y reglas
- [x] 1.1 Migración 0011 (columnas nuevas, `source_excerpt`, `video_timestamp`, `source_attachment`, `excerpt_id`/`timestamp_id`, triggers); tests: migra una base poblada de la Fase 3 sin alterar fuentes ni citas (incl. retiradas); UPDATE de texto de cita/marca/adjunto y DELETE fallan.
- [x] 1.2 `domain/source.rs`: `parse_timestamp`, `format_timestamp`, `validate_web_url`, `video_url_at`, validación de `SourceInput`; tests por escenario.

## 2. Repositorio e IPC
- [x] 2.1 `db/sources.rs`: CRUD de fuentes, citas, marcas, adjuntos, archivar, enlaces a tarjetas con validación de pertenencia; tests (incl. persistencia reabriendo la BD y fuente con varias tarjetas).
- [x] 2.2 Comandos IPC + `tauri-plugin-opener` desde Rust (`open_source_url`) + wrappers `src/lib/ipc/sources.ts` con Zod; tests Rust y Vitest con IPC mockeado.

## 3. UI
- [x] 3.1 Sección Fuentes: lista, creación/edición (libro, artículo, vídeo con subtipo), ficha con citas, marcas (abrir en navegador, aviso de minuto) y adjuntos con origen; tests de componente.
- [x] 3.2 Ficha y editor de tarjeta: mostrar y elegir cita/marca enlazada; tests de componente.

## 4. Verificación
- [x] 4.1 `scripts/verify.sh` en verde, `spec-verifier` y `tauri-security-auditor` (plugin opener).
