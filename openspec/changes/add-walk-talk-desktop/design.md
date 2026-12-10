## Context
Usa el núcleo TS (planificación y controlador) y el almacenamiento Rust. Investigación en `docs/mobile/walk-and-talk.md`.

## Decisions
### Arquitectura de la pantalla
`useWalkTalkSession` conecta el reductor del núcleo con efectos reales: `speak` → `SpeechSynthesisAdapter` (Web Speech), `startRecording/stopRecording` → `Recorder` (MediaRecorder), eventos → IPC. La UI muestra solo la etapa, el número de prompt y botones de 64 px mínimo; todo lo importante se dice en voz alta. Sonidos de aviso cortos (WebAudio, generados, sin archivos) marcan "empieza a hablar" y "guardado".

### TTS
`speechSynthesis.getVoices()` filtrado por `es-*` y `en-*`; `SpeechSynthesisUtterance` con `lang`, `voice`, `rate` (0,5–1,5). Repetir lento = `rate × 0,75` (convención). Si no hay voces, aviso y modo texto. `TODO(verify)`: voces disponibles en WKWebView de Tauri en macOS.

### Grabación
`navigator.mediaDevices.getUserMedia({ audio: true })` y `MediaRecorder` con el primer MIME admitido de `audio/mp4`, `audio/webm`. Al parar: `invoke('save_recording', bytes, { headers: { 'x-response-id', 'x-mime' } })`. Riesgo: WKWebView puede no mostrar el diálogo de micrófono si el host no gestiona la petición de captura (Apple forums 734363). Mitigación: prueba manual en el Mac de Tito; si falla, plan B documentado = grabar desde Rust con `cpal` (requiere spec nueva).

### Permisos macOS
`src-tauri/Info.plist` con `NSMicrophoneUsageDescription` = "LEARN OS usa el micrófono solo para grabar tus respuestas habladas en tu equipo." Tauri fusiona este Info.plist (`TODO(verify)` en 2.13). `Entitlements.plist` con `com.apple.security.device.audio-input` referenciado en `bundle.macOS.entitlements`.

### Reproducción
`prepare_recording_playback(recording_id)`: Rust resuelve la ruta (nunca del frontend), comprueba que existe y no está borrada, `asset_protocol_scope().allow_file`, devuelve la ruta; el front usa `convertFileSrc`. `media-src` ya admite `asset:`.

### Controles hardware
`navigator.mediaSession.setActionHandler('play'|'pause'|'nexttrack'|'previoustrack')` → RESUME/PAUSE/SKIP/REPEAT, con `metadata` de la sesión. Atajos de teclado siempre.

### Seguridad al caminar (aplica también en escritorio)
Confirmar antes de responder activado por defecto; "Ahora no" siempre visible; pausa inmediata; el repaso final no pide respuestas.

## Supuestos
- Velocidad 0,5–1,5 y "más despacio" ×0,75: convenciones.
- Sin pantalla de bloqueo ni ejecución en segundo plano en escritorio.
