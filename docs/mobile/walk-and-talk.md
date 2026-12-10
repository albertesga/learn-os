# Walk & Talk — Investigación de plataforma (Fase 7)

Fecha: 2026-12-10. Fuentes oficiales salvo donde se indica. Lo no verificado va marcado `TODO(verify)` y se comprueba en dispositivo real.

## Resumen

- **Tauri 2 no ofrece hoy una base fiable para audio en segundo plano en móvil.** No hay plugin oficial de audio, grabación, TTS, reconocimiento de voz, sesión multimedia ni ejecución en segundo plano. La lógica de la app vive en el WebView, y en iOS el proceso web de WKWebView se suspende al bloquear la pantalla aunque la app tenga el modo `audio`. Para que Walk & Talk funcione con el móvil bloqueado habría que escribir en Swift y Kotlin todo el bucle de la sesión (leer, escuchar, grabar, avanzar): es decir, la app móvil entera fuera de Tauri.
- **Expo / React Native sí cubre lo necesario con módulos mantenidos**: `expo-audio` (reproducción y grabación en segundo plano, controles de pantalla de bloqueo, modos de interrupción), `expo-speech` (TTS nativo con voz, idioma y velocidad) y `expo-speech-recognition` (reconocimiento nativo con opción solo en el dispositivo). El JS corre en el proceso de la app, no en un WebView.
- **Recomendación:** escritorio Tauri (macOS) para preparar, revisar y evaluar; **compañero móvil Expo** para caminar. Lógica Walk & Talk compartida en un paquete TypeScript puro. Sincronización local por archivo (exportar/importar paquete), sin servidor.

## 1. Tauri 2 móvil

| Aspecto | Hallazgo | Fuente |
|---|---|---|
| Plugins oficiales | 30 plugins; ninguno de audio, grabación, TTS, STT, media session ni segundo plano | [v2.tauri.app/plugin](https://v2.tauri.app/plugin/) |
| Plugins móviles propios | Swift (iOS) y Kotlin (Android), comandos `@Command`/`@objc`, permisos propios. La guía no trata segundo plano ni audio | [Mobile Plugin Development](https://v2.tauri.app/develop/plugins/develop-mobile/) |
| Audio en segundo plano | Solo plugins de terceros: `tauri-plugin-native-audio` (reproducción AVPlayer/ExoPlayer, sin grabación) y `tauri-plugin-media-session` | [native-audio](https://docs.rs/crate/tauri-plugin-native-audio/1.0.5/source/README.MD), [media-session](https://docs.rs/crate/tauri-plugin-media-session/0.2.3/source/README.md) |
| WKWebView en segundo plano (iOS) | Con `UIBackgroundModes: audio` y sesión `.playback`, el audio del WebView se detiene al pasar a segundo plano; el log muestra que el proceso WebKit no obtiene la aserción necesaria. Sin respuesta oficial | [Apple Developer Forums 781787](https://developer.apple.com/forums/thread/781787) |

Conclusión: en Tauri móvil el temporizador de la sesión, el paso entre preguntas y la grabación dependen de JS en un WebView suspendible. No es fiable para una sesión de 30–60 min con pantalla bloqueada.

## 2. Expo / React Native (SDK 58)

### Audio en segundo plano, grabación, interrupciones y pantalla de bloqueo — `expo-audio`
Fuente: [docs.expo.dev/versions/latest/sdk/audio](https://docs.expo.dev/versions/latest/sdk/audio.md)
- Plugin `enableBackgroundPlayback` (por defecto `true`): añade el modo `audio` en iOS y el servicio en primer plano en Android. En tiempo de ejecución `shouldPlayInBackground: true` e `interruptionMode: 'doNotMix'`.
- **Android**: sin controles de pantalla de bloqueo, el audio en segundo plano se corta a los ~3 min (limitación del SO). Hay que llamar a `setActiveForLockScreen`.
- Plugin `enableBackgroundRecording` (por defecto `false`) + `allowsBackgroundRecording: true`. Android muestra una notificación persistente "Recording audio" con botón de parar. Aviso de consumo de batería.
- Pantalla de bloqueo: `setActiveForLockScreen(active, metadata, options)` con título/artista y botones siguiente/anterior/avance/retroceso. Requiere `doNotMix`.
- Interrupciones: `interruptionMode` = `doNotMix | doNotMixPersistent | duckOthers | mixWithOthers`.
- Grabación: `useAudioRecorder`, presets `.m4a` AAC; `directory: 'document'` evita que el sistema la borre.
- Permisos: `microphonePermission` (texto de `NSMicrophoneUsageDescription`) y `recordAudioAndroid` (`RECORD_AUDIO`).
- `expo-media-session` (propiedad del foco de audio y controles remotos) es nuevo y aún no está en un SDK publicado; `expo-audio` todavía no lo usa ([docs](https://docs.expo.dev/versions/unversioned/sdk/media-session/)).

### Texto a voz — `expo-speech`
Fuente: [docs.expo.dev/versions/latest/sdk/speech](https://docs.expo.dev/versions/latest/sdk/speech.md)
- `speak(text, { language, pitch, rate, voice, volume, useApplicationAudioSession })`, `getAvailableVoicesAsync()` (identificador, idioma, nombre, calidad). Voces del sistema, sin nube.
- `pause`/`resume` solo iOS y web; en Android se para y se repite la frase.
- En iOS físico no suena con el modo silencio activado.
- La página no documenta TTS con la pantalla bloqueada → `TODO(verify)` en dispositivo (con sesión de audio activa debería seguir).

### Reconocimiento de voz — `expo-speech-recognition` (comunidad, jamsch)
Fuente: [github.com/jamsch/expo-speech-recognition](https://github.com/jamsch/expo-speech-recognition)
- Usa `SFSpeechRecognizer` (iOS 17+) y `SpeechRecognizer` (Android). Necesita development build (no Expo Go).
- `requiresOnDeviceRecognition` (por defecto `false`): impide enviar audio por red **si el dispositivo lo soporta**. Android necesita el modelo del idioma descargado (`androidTriggerOfflineModelDownload`); en Android 13+ muchas veces no hay ninguno instalado.
- `recordingOptions: { persist: true }` guarda el audio mientras reconoce (Android 13+ e iOS).
- iOS ≤17 corta tras ~3 s de silencio; iOS 18+ y Android siguen hasta resultado final.
- Android: `createOnDeviceSpeechRecognizer` e `isOnDeviceRecognitionAvailable` existen desde API 31 ([diff API 31](https://developer.android.com/sdk/api_diff/31/changes/android.speech.SpeechRecognizer)).
- iOS 26 / macOS 26 añaden `SpeechAnalyzer` + `SpeechTranscriber`, que requieren instalar recursos con `AssetInventory` ([docs](https://developer.apple.com/documentation/speech/speechanalyzer.md)). Útil más adelante; ningún módulo Expo lo envuelve que hayamos verificado.

**Regla de producto:** la app solo muestra "Transcripción local" cuando el motor confirma reconocimiento en el dispositivo; si no, muestra "Transcripción externa (servicio del sistema operativo)" y está desactivada por defecto. Grabar sin transcribir es siempre posible.

### Transcripción local tipo Whisper
- En Rust existe `whisper-rs` (bindings de whisper.cpp) y envoltorios como `transcribe-rs` ([docs.rs](https://docs.rs/whisper-rs/)). Requiere un modelo GGML que el usuario aporta o descarga (cientos de MB según tamaño, `TODO(verify)` cifras), y compilar C++ en CI. Propuesta: dejar el adaptador preparado y no incluirlo en esta fase.

## 3. Escritorio macOS (Tauri actual)

- **TTS**: Web Speech `speechSynthesis` está implementado en WebKit sobre el sintetizador del sistema ([MDN](https://developer.mozilla.org/docs/Web/API/Web_Speech_API)). Voces locales. `TODO(verify)` en WKWebView de Tauri.
- **Grabación**: `getUserMedia` + `MediaRecorder` en WKWebView requiere `NSMicrophoneUsageDescription` en `src-tauri/Info.plist` ([tauri#2338](https://github.com/tauri-apps/tauri/issues/2338)); hay casos en que el WebView no muestra el diálogo si el host no responde a la petición de captura ([Apple forums 734363](https://developer.apple.com/forums/thread/734363)) → `TODO(verify)` en el Mac de Tito. Alternativa robusta: grabar desde Rust (p. ej. `cpal`), más trabajo.
- **Reconocimiento**: `SpeechRecognition` de Web Speech no es fiable en WKWebView; no se usará. En escritorio la transcripción es manual (editable) en esta fase.
- **Controles hardware**: Media Session API en WebKit (play/pausa de auriculares) `TODO(verify)`; atajos de teclado siempre.

## 4. Seguridad al caminar
- Todo por audio; botones grandes; pausa inmediata (botón, auricular, pantalla de bloqueo).
- Modo "solo escuchar": la sesión puede pasar a reproducir material sin pedir respuestas.
- Antes de cada pregunta que pide hablar, una pausa configurable y la opción de saltarla con un toque o con "siguiente".

## 5. Recomendación

| Opción | Fiabilidad móvil | Coste | Veredicto |
|---|---|---|---|
| Solo escritorio Tauri | No hay paseo | Bajo | Insuficiente para el objetivo |
| Tauri móvil | Baja (WebView suspendido; todo nativo a mano) | Alto | No |
| **Compañero Expo + escritorio Tauri** | Alta (módulos mantenidos para cada pieza) | Medio | **Sí** |

- Monorepo: `packages/walk-talk-core` (TS puro: plantillas, asignación de minutos, guiones de prompts por dominio/motor, rúbricas, máquina de estados de la sesión) usado por escritorio y móvil, con tests Vitest. Rust sigue siendo la fuente de verdad del almacenamiento en escritorio y valida lo que importa.
- Móvil: SQLite local (`expo-sqlite`) y audio en `document`. Paquete de exportación desde escritorio (tarjetas y prompts) e importación de resultados y audios de vuelta. Sin servidor ni cuenta.
- Pruebas: la lógica se prueba en CI; el comportamiento en segundo plano **solo se puede probar en un dispositivo real** y no desde el contenedor. Tito lo prueba con una development build (iOS: Xcode + Apple ID; distribución estable requiere Apple Developer Program).

## 6. ¿PWA en lugar de app nativa? (pregunta de Tito, 2026-12-10)
Una PWA evita Xcode, pero en iOS es poco fiable con la pantalla bloqueada. Informes (no probados aquí):
- Audio de PWA instalada cortado en segundo plano; arreglo en iOS 15.4 con casos residuales: [WebKit 198277](https://bugs.webkit.org/show_bug.cgi?id=198277).
- Controles de pantalla de bloqueo que dejan de responder tras ~30 s en pausa: [foro Apple 762582](https://developer.apple.com/forums/thread/762582).
- `MediaRecorder` intermitente tras reabrir la PWA: [foro Apple 797987](https://developer.apple.com/forums/thread/797987).
Válida solo para uso con la app abierta y la pantalla encendida. `TODO(verify)` en dispositivo.
