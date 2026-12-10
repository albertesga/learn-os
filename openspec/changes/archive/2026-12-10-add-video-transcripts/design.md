## Context
Segundo cambio de la Fase 6. La Fase 4 ya tiene `source_attachment` (kind `transcript`, origen declarado, inmutable), `source_excerpt` (citas inmutables) y `extraction_candidate` (propuestas con aprobación). Este cambio añade estructura sin duplicar esas tablas.

## Decisions
### Modelo (migración 0017)
| Entidad pedida | Tabla | Por qué |
|---|---|---|
| Transcript | `source_attachment` con `kind='transcript'` (existente) | Ya guarda texto íntegro, origen y URL de origen, inmutable |
| TranscriptSegment | `transcript_segment` (nueva) | `attachment_id` FK, `ordinal`, `start_seconds`/`end_seconds` NULL, `speaker`, `section`, `text` no vacío; UNIQUE(attachment_id, ordinal); sin UPDATE ni DELETE (triggers) |
| Fragmento seleccionado | `source_excerpt` + columnas `start_seconds`, `end_seconds`, `attachment_id` (NULL) | Las citas ya se enlazan a tarjetas (`knowledge_item_source.excerpt_id`) y a propuestas (`origin_kind='excerpt'`); se recrea el trigger de inmutabilidad con las columnas nuevas |

Las transcripciones pegadas en la Fase 4 no tienen segmentos: se segmentan al abrirlas por primera vez en el reproductor (misma función determinista; texto intacto). Crear segmentos para un adjunto que ya los tiene es no-op.

### Parser (`domain/transcript.rs`, puro)
- Detecta formato: `WEBVTT` en la primera línea → VTT; bloques `n\nhh:mm:ss,mmm --> hh:mm:ss,mmm` → SRT; si no, texto.
- Tiempos en segundos enteros (se trunca la fracción; precisión suficiente para marcas). Etiquetas HTML de SRT/VTT (`<i>`, `<b>`, `<c>`) se eliminan del texto del segmento; el texto original íntegro queda en el adjunto.
- Texto: marca opcional al inicio; hablante = prefijo `Nombre:` de ≤ 40 caracteres sin dígitos iniciales; líneas vacías se ignoran; `# Título` fija sección.
- `gaps(segments, threshold=30)` para la vista (umbral = convención configurable en código).
- Errores: archivo vacío, sin segmentos, tiempo fin < inicio → Validation con línea.

### Importación
Comando `pick_transcript_file()` abre el diálogo desde Rust (`tauri-plugin-dialog`, ya usado), filtro srt/vtt/txt, lee con `std::fs` comprobando tamaño ≤ 2 MB antes de leer y UTF-8 (BOM eliminado). Devuelve `{file_name, text}` para previsualizar; `add_transcript` guarda. Sin permisos JS.

### Integración oficial
No se implementa. La API de datos de YouTube (`captions.download`) requiere OAuth y, en general, ser propietario del vídeo, y la descarga de subtítulos ajenos no está permitida por sus términos: se deja fuera. El usuario puede declarar el origen "API o integración oficial" si obtuvo el texto así. `TODO(verify)` si en el futuro se plantea una integración: revisar términos vigentes.

### Fragmentos
`create_excerpt_from_segments(attachment_id, from_ordinal, to_ordinal)`: valida contigüidad y pertenencia, une textos con espacio (texto exacto de los segmentos), `start` = inicio del primero, `end` = fin del último (o inicio del último si no hay fin), `chapter` = sección del primero; crea `source_excerpt` y una `extraction_candidate` `origin_kind='excerpt'`, `origin_key='excerpt:<id>'`, título = primeros 80 caracteres del texto. Aprobación: flujo existente (`ExtractionPanel`).

### IPC (nuevos)
| Comando | Entrada | Salida | Errores |
|---|---|---|---|
| `pick_transcript_file()` | — | `{file_name, text}` o null | Validation (tamaño, UTF-8, extensión) |
| `add_transcript(source_id, input)` | texto, título, origen, URL | `TranscriptDto` con segmentos | Validation, NotFound |
| `get_transcripts(source_id)` | id | `TranscriptDto[]` (segmenta perezosamente los de la Fase 4) | NotFound |
| `create_excerpt_from_segments(...)` | ids/ordinales | `{excerpt, candidate}` | Validation (no contiguos, otra fuente) |

## Supuestos
- Tiempos a segundo entero.
- Umbral de hueco 30 s (convención).
- Un vídeo puede tener varias transcripciones (p. ej., idiomas); el reproductor muestra la última activa con selector.

## Risks / Trade-offs
- SRT/VTT mal formados: se rechaza con número de línea, sin guardar parcialmente.
