## Why
La Fase 4 permite capturar material de casi cualquier sitio. Antes de capturar hace falta un sistema de referencias que conserve la procedencia: un libro, artículo o vídeo debe poder registrarse una vez, con sus citas literales, sus marcas de tiempo y sus transcripciones aportadas por el usuario, y conectarse con muchas tarjetas. La Fase 2 ya tiene fuentes reutilizables (`knowledge_source`) y citas (`knowledge_item_source`); este cambio las amplía sin perder el historial de las tarjetas existentes.

## What Changes
- **LearningSource**: la fuente existente gana subtipo de vídeo (YouTube, documental, conferencia/clase, charla), canal/plataforma, resumen con palabras del usuario, conceptos principales, notas personales y `updated_at`. Se puede crear y editar desde una sección nueva **Fuentes**, sin pasar por una tarjeta.
- **SourceExcerpt**: cita literal aportada por el usuario con capítulo, página y nota. Inmutable; se archiva, no se borra.
- **VideoTimestamp**: varias marcas de tiempo por vídeo (segundos, etiqueta, nota personal). Inmutables; se archivan.
- **SourceAttachment**: adjunto de **texto** (transcripción, apuntes, índice) con origen declarado: aportado por el usuario, fuente lícita accesible (con URL) o API/integración oficial. No hay descarga automática de transcripciones ni de vídeo.
- **SourceLink**: el enlace fuente→tarjeta es la cita existente (`knowledge_item_source`), ampliada para apuntar opcionalmente a una cita literal o a una marca de tiempo. Las citas existentes se conservan intactas.
- **Abrir en el navegador**: el vídeo (en la marca de tiempo cuando la plataforma lo admite por URL, p. ej. YouTube `t=`) o el artículo se abre en el navegador del sistema. No se incrusta ningún reproductor ni se carga contenido remoto en la webview.
- Ficha de fuente: datos, citas, marcas, adjuntos y tarjetas enlazadas (muchas tarjetas por fuente).

Fuera de alcance: captura rápida y bandeja (`add-quick-capture-inbox`), propuestas de tarjetas desde una fuente (`add-knowledge-extraction`), adjuntos binarios (PDF, imágenes, audio), obtención automática de transcripciones o metadatos por red, reproductor incrustado.

## Capabilities
### New Capabilities
- `learning-sources`: fuentes de aprendizaje con citas, marcas de vídeo, adjuntos de texto y enlaces a tarjetas.

### Modified Capabilities
(ninguna; `knowledge-cards` mantiene su requisito de procedencia, que este cambio amplía sin alterarlo)

## Impact
Migración 0011, `src-tauri/src/domain/source.rs`, `src-tauri/src/db/sources.rs`, `src-tauri/src/commands/sources.rs`, dependencia `tauri-plugin-opener` (2.7.x, usada solo desde Rust), `src/lib/ipc/sources.ts`, `src/features/sources/` y la ficha de tarjeta (procedencia con cita/marca).

## Sensibilidad
- Datos/esquema: sí — nuevas tablas (`source_excerpt`, `video_timestamp`, `source_attachment`) y columnas nuevas en `knowledge_source` y `knowledge_item_source`.
- Migraciones: sí — 0011 (ALTER TABLE ADD COLUMN, tablas nuevas, recreación del trigger de inmutabilidad de citas para incluir las columnas nuevas).
- Permisos/capabilities: no — `tauri-plugin-opener` se registra y se llama solo desde un comando Rust propio; la capability `main` sigue en `core:default`, sin permisos `opener:*` para JS.
- Seguridad (CSP, updater, secretos, privacidad): sí — abrir URLs externas en el navegador del sistema; Rust solo acepta `http`/`https` y nunca descarga contenido. CSP sin cambios.
