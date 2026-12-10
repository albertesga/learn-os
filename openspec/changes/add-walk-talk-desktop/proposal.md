## Why
Tercer cambio de la Fase 7: la experiencia Walk & Talk en el Mac. Sirve para practicar por voz sin mirar la pantalla (con auriculares o en casa), preparar y revisar sesiones, escuchar grabaciones, corregir transcripciones y evaluar. El paseo real con el móvil bloqueado llega con el compañero móvil.

## What Changes
- **Pantalla Walk & Talk**: elegir dominio, plantilla, duración (10/20/30/45/60), nivel de referencia y tema (Inglés) y empezar. Durante la sesión: controles grandes (Pausa, Repetir, Más despacio, Siguiente, Ahora no, Terminar), texto mínimo, estado hablado.
- **Voz (TTS)**: síntesis del sistema mediante Web Speech (`speechSynthesis`) del WebView, sin nube; selección de voz por idioma (español e inglés), velocidad, pausas y repetir frase/palabra a velocidad reducida.
- **Grabación**: micrófono con `getUserMedia` + `MediaRecorder`; el audio se envía a Rust y se guarda localmente. Grabar sin transcribir es lo normal en escritorio.
- **Transcripción**: adaptador "manual" (el usuario escribe o corrige) y "ninguna"; etiqueta visible "Transcripción manual" / "Sin transcripción". Sin reconocimiento automático en escritorio en esta fase.
- **Controles**: teclado (Espacio pausa, R repetir, L más despacio, N siguiente, X ahora no) y teclas multimedia/auriculares mediante Media Session API cuando el WebView las entregue (`TODO(verify)` en macOS).
- **Revisión**: tras la sesión, lista de prompts con audio, transcripción editable con versiones, evaluación (Inglés por dimensiones con referencia CEFR opcional; Retórica rúbrica; Humor rúbrica + reflexión + portafolio) e historial de intentos.
- **Ajustes de audio**: voces, velocidad, pausa para pensar, confirmar antes de responder (activado), escuchar automáticamente (desactivado), conservar audio, sonidos de aviso.
- **Permisos macOS**: `NSMicrophoneUsageDescription` en `src-tauri/Info.plist` y entitlement `com.apple.security.device.audio-input` para builds firmadas con hardened runtime.
- **Reproducir grabaciones** con el protocolo `asset` ya existente: el backend autoriza solo el archivo de la grabación pedida (sin CSP nueva).
- **Documentación**: `docs/desktop/walk-and-talk.md` (escritorio) separado de `docs/mobile/walk-and-talk.md` (investigación y plan móvil).

Fuera de alcance: app móvil y sincronización, reconocimiento automático en escritorio (Whisper local o Speech de macOS: adaptador previsto, no incluido), pantalla de bloqueo en escritorio.

## Capabilities
### New Capabilities
- `walk-talk-audio`: experiencia de audio Walk & Talk en escritorio (sesión, TTS, grabación, transcripción manual, revisión, ajustes).

### Modified Capabilities
- `app-shell`: "Minimal privileges" admite grabaciones propias en el ámbito dinámico de `asset` y el permiso de micrófono de macOS.

## Impact
`src/features/walk-talk/**`, `src/lib/audio/{tts,recorder,mediaSession}.ts`, rutas; `src-tauri/Info.plist`, `src-tauri/Entitlements.plist`, `tauri.conf.json` (`bundle.macOS.entitlements`); comando `prepare_recording_playback`; docs.

## Sensibilidad
- Datos/esquema: no — usa el esquema de `add-walk-talk-storage`.
- Migraciones: no.
- Permisos/capabilities: sí — permiso de micrófono de macOS (Info.plist y entitlement); capability `main` sin cambios.
- Seguridad (CSP, updater, secretos, privacidad): sí — captura de voz; ámbito `asset` ampliado a grabaciones propias; CSP sin cambios.
