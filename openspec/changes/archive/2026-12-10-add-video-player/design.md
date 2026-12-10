## Context
Primer cambio de la Fase 6. Reutiliza el modelo de la Fase 4: `knowledge_source` (LearningSource, `kind='video'`), `video_timestamp` y el plugin `opener` usado solo desde Rust. Tito eligió (2026-12-10) reproductor embebido para YouTube y para vídeo local, con apertura externa siempre disponible.

## Goals / Non-Goals
- Goals: VideoSource, reproductor embebido (YouTube oficial, local), apertura externa, reloj de visionado, controles, captura de marcas, capítulos, metadatos.
- Non-Goals: transcripciones, sesiones, notas, actividades (cambios 2 y 3); API JS de YouTube; otras plataformas embebidas; descargar contenido.

## Decisions
### Modelo (migración 0016)
| Entidad pedida | Tabla | Por qué |
|---|---|---|
| VideoSource | `knowledge_source` (`kind='video'`) + tabla 1:1 nueva `video_source` | `knowledge_source.media_kind` tiene un CHECK que no admite "entrevista" ni "local" y SQLite no permite cambiar un CHECK sin reconstruir la tabla (referenciada por tarjetas, citas, marcas, adjuntos y propuestas). Una tabla 1:1 evita esa reconstrucción y conserva el historial |
| VideoTimestamp | `video_timestamp` (existente) + columna `kind` ('mark','chapter') | Las marcas de la Fase 4 ya son VideoTimestamp y están enlazadas a tarjetas y propuestas; no se duplica |

`video_source`: `source_id` PK/FK, `video_kind` ('youtube','documentary','lecture','talk','interview','other'), `location` ('web','local'), `local_path` (no vacío solo si `location='local'`), `duration_seconds` NULL, `language` ('' o código), `updated_at`. La migración inserta una fila por cada vídeo existente (`video_kind` = `media_kind` o 'other' si vacío; `location='web'`). `media_kind` se sigue escribiendo para compatibilidad ('interview' → 'other'). Para vídeo local, `knowledge_source.url` queda vacía.

`video_timestamp.kind` con DEFAULT 'mark' (filas existentes = marca); se recrea el trigger `video_timestamp_only_archive` incluyendo `kind`. Capítulo con etiqueta vacía se rechaza en Rust y por CHECK.

### Reglas puras (`domain/video.rs`)
- `youtube_id(url) -> Option<String>`: hosts `youtube.com`, `www.`, `m.`, `youtu.be`; rutas `watch?v=`, `/shorts/`, `/live/`, `/embed/`; id de 11 caracteres `[A-Za-z0-9_-]`. Otro formato → `None` (sin adivinar).
- `embed_url(id, start) -> String`: `https://www.youtube-nocookie.com/embed/<id>?start=<n>&rel=0`. Se construye en Rust y se devuelve en el DTO; el front no compone URLs.
- `chapter_at(chapters, seconds) -> Option<&Chapter>`.
- `validate_local_video_path(path)`: absoluta, extensión mp4/m4v/mov/webm (sin distinguir mayúsculas).
- `clock_position(anchor_seconds, started_at, now, running) -> u32` para el reloj de visionado (la UI guarda el ancla; la fórmula vive en TS espejo trivial, ver Supuestos).

### Reproductor y permisos
- **YouTube**: `<iframe src=embed_url sandbox="allow-scripts allow-same-origin allow-presentation allow-popups" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen">`. `allow-same-origin` se refiere al origen del iframe (youtube-nocookie), necesario para que el reproductor funcione; no da acceso a la app porque es otro origen. Las capabilities de Tauri no incluyen URLs remotas, así que el iframe no tiene IPC. CSP: `frame-src https://www.youtube-nocookie.com`. Sin `iframe_api` (requeriría `script-src` remoto), así que la app no lee la posición de YouTube: la captura usa el reloj de visionado (Supuesto).
- **Riesgo**: YouTube exige identificar al cliente por `Referer` (documentación "Required Minimum Functionality", consultada 2026-12-10). En WKWebView el origen es `tauri://localhost` y puede no enviarse Referer → error 153. Mitigación: botón de navegador siempre visible; verificación manual en macOS (tarea 4.2). Si falla, se documenta y el reproductor de YouTube queda como "experimental".
- **Local**: feature `protocol-asset` de `tauri` (verificada en el código de tauri 2.13.0: `Manager::asset_protocol_scope()`, `Scope::allow_file`). `tauri.conf.json > app > security > assetProtocol = { enable: true, scope: [] }`. El comando `prepare_local_video(source_id)` revalida la ruta guardada, comprueba que existe y es archivo, llama a `allow_file` y devuelve la ruta; el front usa `convertFileSrc` de `@tauri-apps/api/core` (no es un comando IPC; solo construye la URL). CSP: `media-src 'self' asset: http://asset.localhost`. El ámbito no persiste entre arranques (se autoriza de nuevo al abrir).
- **Externo**: `open_source_url` (existente) para web; nuevo `open_local_video(source_id)` con `app.opener().open_path(path, None)` desde Rust; sin permisos `opener:*` en la capability.

### IPC (nuevos)
| Comando | Entrada | Salida | Errores |
|---|---|---|---|
| `get_video_player(source_id)` | id | `VideoPlayerDto` (fuente, `VideoSourceDto`, `youtube_embed_base` o null, marcas y capítulos) | NotFound, Validation (no es vídeo) |
| `pick_local_video()` | — | ruta elegida o null (diálogo nativo desde Rust, filtro de extensiones) | Validation |
| `prepare_local_video(source_id)` | id | ruta autorizada | NotFound, `Validation("missing_file")` |
| `open_local_video(source_id)` | id | () | NotFound, Validation |
| `add_video_timestamp` (existente) | + `kind` | marca | Validation |
`create_source`/`update_source` aceptan `video: { kind, location, url|local_path, duration, language }`. Capability: ninguna nueva (comandos propios).

### UI
Ruta "Ver" desde la ficha de un vídeo: reproductor a la izquierda (iframe, `<video>` o reloj), panel derecho con metadatos, capítulos y marcas; barra "Marcar" (posición actual editable) y "Capítulo". Textos en español.

## Supuestos
- El reloj de visionado vive en estado de UI (no se persiste en este cambio; la sesión del cambio 3 guarda la última posición).
- Velocidades fijas 0,75–2× (convención).
- Sin miniaturas remotas (img-src sigue en 'self' data:).
- Solo se verifica en macOS (WKWebView); Linux reproduce `asset:` vía GStreamer sin respetar el ámbito (documentado en tauri-utils), irrelevante porque no se distribuye en Linux. TODO: si se distribuye en Linux, revisar.

## Risks / Trade-offs
- Error 153 de YouTube en WKWebView → mitigado con apertura externa; puede requerir descartar el iframe tras la prueba manual.
- `asset:` añade superficie: limitado a archivos elegidos y revalidados; sin `fs` en JS.
