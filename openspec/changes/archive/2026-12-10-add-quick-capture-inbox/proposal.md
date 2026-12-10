## Why
Lo interesante aparece en cualquier momento (una palabra en una serie, una cita, una idea en una charla). Si guardarlo exige rellenar una tarjeta completa, se pierde. La Fase 4 necesita una captura de mínima fricción y una bandeja donde lo capturado espera, separado del conocimiento ya estructurado, hasta que el usuario lo organice.

## What Changes
- **Captura rápida** accesible desde toda la app (botón fijo en la cabecera y atajo ⌘⇧K): tipo (texto, vocabulario, idea, acontecimiento histórico, cita, técnica retórica, observación de humor, pregunta, URL, referencia de libro, referencia de vídeo, experiencia personal), contenido obligatorio, título, dominio y fuente opcionales (fuente existente o texto libre), URL y marca de tiempo opcionales. Guardar con ⌘↵.
- **CaptureRecord** persistido en SQLite.
- **Bandeja de aprendizaje** (sección propia, separada de la Biblioteca) con contador: revisar, editar, categorizar (tipo, dominio), añadir fuente (existente o nueva a partir de la URL/marca de la captura), añadir ejemplos, convertir en tarjeta (una o varias), detectar y fusionar duplicados, archivar, eliminar y posponer.
- Las tarjetas creadas desde una captura guardan el vínculo con ella (procedencia).

Fuera de alcance: propuestas de varias tarjetas desde una fuente (`add-knowledge-extraction`), atajo global del sistema (fuera de la app), captura desde otras apps o extensión de navegador, IA.

## Capabilities
### New Capabilities
- `learning-capture`: captura rápida, registro de capturas y bandeja de aprendizaje.

### Modified Capabilities
(ninguna)

## Impact
Depende de `add-learning-sources`. Migración 0012, `src-tauri/src/domain/capture.rs`, `src-tauri/src/db/capture.rs`, `src-tauri/src/commands/capture.rs`, `src/lib/ipc/capture.ts`, `src/features/capture/`, `AppShell` (botón y sección Bandeja) y el editor de tarjeta (prefijado desde captura).

## Sensibilidad
- Datos/esquema: sí — tablas `capture_record` y `capture_card` con contenido personal.
- Migraciones: sí — 0012.
- Permisos/capabilities: no — solo comandos propios; el atajo es de la ventana (sin plugin de atajos globales).
- Seguridad (CSP, updater, secretos, privacidad): no — datos locales; las URLs capturadas se guardan como texto.
