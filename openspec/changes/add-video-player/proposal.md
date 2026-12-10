## Why
La Fase 4 guarda vídeos como fuentes (URL, subtipo, marcas) pero solo permite abrirlos en el navegador. Para convertir el visionado en aprendizaje estructurado (Fase 6) hace falta ver el vídeo dentro de la app cuando sea técnicamente posible, capturar marcas en la posición real y organizarlo por capítulos, sin descargar ni copiar el vídeo.

Primer cambio de la Fase 6 (de tres): `add-video-player` → `add-video-transcripts` → `add-active-video-sessions`.

## What Changes
- **Fuente de vídeo ampliada** (`VideoSource`): subtipo nuevo "entrevista"; además de URL web, un vídeo puede ser un **archivo local referenciado por su ruta** (elegido en el diálogo nativo; nunca se copia); duración e idioma opcionales.
- **Reproductor embebido de YouTube** con el iframe oficial `youtube-nocookie.com/embed`, aislado (`sandbox`), con controles propios de YouTube e inicio en una marca (`start`). Sin scripts remotos.
- **Reproductor embebido de vídeo local** con `<video>` HTML5 servido por el protocolo `asset` de Tauri, cuyo ámbito empieza vacío y el backend autoriza en tiempo de ejecución **solo** el archivo que el usuario eligió.
- **Otras plataformas**: se abren en el navegador; la app ofrece un **reloj de visionado** (iniciar, pausar, ajustar) para capturar marcas.
- **Abrir fuera siempre disponible**: navegador del sistema (YouTube en la marca) o app predeterminada del sistema para el archivo local.
- **Controles**: reproducir/pausar, ±10 s, velocidad y saltar a marca (local); saltar a marca recargando el iframe (YouTube); reloj (externo).
- **Captura de marcas** en la posición actual (editable antes de guardar), varias por vídeo, reutilizando `video_timestamp`.
- **Marcadores de capítulo**: marcas de tipo capítulo; la app muestra la lista y el capítulo actual.
- **Metadatos de la fuente** visibles junto al reproductor.
- **CSP**: `frame-src https://www.youtube-nocookie.com` y `media-src 'self' asset: http://asset.localhost`.

Fuera de alcance: transcripciones (cambio 2), sesiones, notas y actividades (cambio 3), descarga de vídeo o audio, API JavaScript de YouTube (`iframe_api`, requeriría scripts remotos), reproductores embebidos de otras plataformas (Vimeo, etc.), miniaturas remotas, Windows/Linux (solo se prueba macOS).

## Capabilities
### New Capabilities
- `video-player`: reproductor embebido (YouTube, local), apertura externa, reloj de visionado, controles, captura de marcas y capítulos.

### Modified Capabilities
- `learning-sources`: "Video sources" admite entrevista y archivo local; "Multiple video timestamps" distingue marcas y capítulos.
- `app-shell`: "Minimal privileges" admite dos excepciones acotadas de CSP y el protocolo `asset` con ámbito dinámico.

## Impact
Migración 0016. `domain/video.rs` (nuevo), `db/sources.rs` y `db/video.rs`, `commands/video.rs`; `lib.rs` (comandos). `tauri.conf.json` (CSP y `assetProtocol`), `Cargo.toml` (feature `protocol-asset` de `tauri`). Frontend: `src/lib/ipc/video.ts`, `src/features/video/` (reproductor), formulario de fuente.

## Sensibilidad
- Datos/esquema: sí — tabla nueva `video_source` y columna `kind` en `video_timestamp`.
- Migraciones: sí — 0016.
- Permisos/capabilities: sí — protocolo `asset` habilitado (feature `protocol-asset`) con ámbito vacío ampliado en tiempo de ejecución solo al archivo elegido; la capability `main` no cambia (sigue `core:default`).
- Seguridad (CSP, updater, secretos, privacidad): sí — CSP con `frame-src` para un único origen (youtube-nocookie) y `media-src` para `asset:`; el iframe se aísla con `sandbox` y `referrerpolicy`; YouTube recibe la petición del vídeo al reproducir (privacidad: solo cuando el usuario pulsa reproducir/abre el reproductor).
