## Why
La Fase 4 permite pegar una transcripción como adjunto de texto, pero sin estructura: no se puede saber qué se dijo en cada momento, quién lo dijo ni convertir un fragmento concreto en una tarjeta enlazada al minuto exacto. La Fase 6 pide transcripciones segmentadas, sin inventar tramos que falten.

Segundo cambio de la Fase 6 (depende de `add-video-player`).

## What Changes
- **Transcript** = adjunto `source_attachment` de tipo `transcript` (Fase 4, con su origen declarado). No se crea una tabla paralela.
- **TranscriptSegment** (tabla nueva): texto, orden, tiempo de inicio y fin (si los hay), hablante (si lo hay) y sección del vídeo.
- **Entrada**: pegar texto o importar un archivo `.srt`, `.vtt` o `.txt` elegido en el diálogo nativo (leído desde Rust, máx. 2 MB, UTF-8). Análisis determinista de SRT, WebVTT (incluida la etiqueta `<v Hablante>`) y texto con marcas `[h:mm:ss]`/`mm:ss` y prefijo `Hablante:`.
- **Sin inventar**: los tramos sin texto no generan segmentos; las líneas sin marca quedan sin tiempo (no se interpola). La app indica los huecos.
- **Integración oficial**: no se implementa ninguna descarga. El origen "API o integración oficial" sigue siendo solo declarable por el usuario (ver diseño).
- **Sincronía con el reproductor**: resaltar el segmento de la posición actual y saltar al pulsar un segmento con tiempo.
- **Fragmentos → tarjetas**: seleccionar segmentos contiguos crea una cita literal (`source_excerpt`) con tiempo de inicio y fin y referencia a la transcripción, y una propuesta de tarjeta pendiente; la tarjeta solo se crea al aprobarla (flujo de la Fase 4), enlazada a la fuente y a la cita.

Fuera de alcance: descarga de subtítulos de YouTube u otras plataformas, reconocimiento de voz, traducción, edición del texto de una transcripción (es inmutable; se archiva y se importa otra).

## Capabilities
### New Capabilities
- `video-transcripts`: segmentación, importación, sincronía y fragmentos a propuestas de tarjeta.

### Modified Capabilities
- `learning-sources`: "Source excerpts" admite tiempo de inicio y fin y referencia a la transcripción de origen.

## Impact
Migración 0017. `domain/transcript.rs` (parser), `db/transcripts.rs`, `commands/transcripts.rs`; `db/extraction.rs` (propuesta desde cita). Frontend: `src/lib/ipc/transcripts.ts`, panel de transcripción en `src/features/video/`.

## Sensibilidad
- Datos/esquema: sí — tabla `transcript_segment`; columnas nuevas en `source_excerpt`.
- Migraciones: sí — 0017.
- Permisos/capabilities: no — el diálogo y la lectura del archivo se hacen desde Rust (como la importación de la Fase 2); sin permisos `fs` ni `dialog` en JS.
- Seguridad (CSP, updater, secretos, privacidad): no — sin red; límite de tamaño y UTF-8 validados en Rust.
