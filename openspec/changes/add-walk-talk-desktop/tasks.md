## 1. Audio
- [ ] 1.1 `src/lib/audio/tts.ts` (adaptador Web Speech: voces por idioma, velocidad, repetir lento) y `mediaSession.ts`; tests con `speechSynthesis` simulado.
- [ ] 1.2 `src/lib/audio/recorder.ts` (MediaRecorder, MIME, envío raw) + `Info.plist`, `Entitlements.plist`, `bundle.macOS.entitlements`; comando `prepare_recording_playback`; tests.

## 2. UI
- [ ] 2.1 Configurar sesión (dominio, plantilla, duración, nivel, tema) y ajustes de audio; tests de componente.
- [ ] 2.2 Sesión en curso con controles grandes, atajos y "Ahora no", conectada al controlador; tests (pausa, repetir, confirmación antes de grabar).
- [ ] 2.3 Revisión: audio, transcripción manual con versiones y etiqueta de origen, evaluación por dominio, historial; tests.

## 3. Docs y verificación
- [ ] 3.1 `docs/desktop/walk-and-talk.md` y `docs/mobile/walk-and-talk.md`; línea en CLAUDE.md sobre la excepción del núcleo TS.
- [ ] 3.2 `scripts/verify.sh`, `spec-verifier`, `tauri-security-auditor`; prueba manual en macOS (micrófono, voces, auriculares) documentada en el PR.
