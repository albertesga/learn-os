## Why
El repositorio solo contiene el entorno de Claude Code; no existe aplicación. La Fase 1 (onboarding) necesita una app Tauri 2 ejecutable con persistencia local en SQLite, migraciones versionadas y una capa IPC tipada sobre la que construir.

## What Changes
- Esqueleto de app de escritorio Tauri 2 + React + TypeScript (strict) + Vite + Tailwind CSS + shadcn/ui + Lucide.
- Estado y datos en el front: Zustand (UI local), TanStack Query (datos del backend), Zod (validación de formularios e IPC).
- Backend Rust: `AppError` serializable `{kind, message}`, módulos `commands/`, `domain/`, `db/`.
- Base de datos SQLite local en el directorio de datos de la app, abierta solo desde Rust, con migraciones versionadas aplicadas al arrancar dentro de transacción.
- Comando IPC de diagnóstico `app_info` (versión de app y versión de esquema) y su wrapper tipado en `src/lib/ipc/`.
- Capability mínima para la ventana `main` y CSP estricta.
- Scripts `lint`, `typecheck`, `test` para que `scripts/verify.sh` y la CI los ejecuten.

Fuera de alcance: exportación/backup (fase posterior), updater y firma, app móvil, cualquier integración de IA.

## Capabilities
### New Capabilities
- `app-shell`: arranque de la app de escritorio, ventana principal, capa IPC tipada y manejo de errores.
- `local-storage`: base de datos local, ubicación, migraciones versionadas y preservación de datos.

### Modified Capabilities
(ninguna)

## Impact
Crea `package.json`, `src/`, `src-tauri/`. Nuevas dependencias npm y crates (versiones verificadas en `design.md`). La CI empezará a ejecutar el job `app` al existir `src-tauri/Cargo.toml`.

## Sensibilidad
- Datos/esquema: sí — crea la base de datos SQLite local y la tabla de control de migraciones.
- Migraciones: sí — introduce el mecanismo de migraciones versionadas.
- Permisos/capabilities: sí — crea la capability `main` (solo `core:default`).
- Seguridad (CSP, updater, secretos, privacidad): sí — define la CSP de la webview en `tauri.conf.json`.
