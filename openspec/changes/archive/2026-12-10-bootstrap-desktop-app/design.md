## Context
Repo sin código de app (ver proposal.md). Reglas en `CLAUDE.md` y skill `tauri-desktop-engineering`.

## Goals / Non-Goals
- Goals: esqueleto mínimo pero completo (front, Rust, BD, IPC, calidad) para construir la Fase 1.
- Non-Goals: pantallas de producto, export/backup, updater, móvil.

## Decisions
- **Versiones** (verificadas con `npm view` / `cargo search` el 2026-12-10): `@tauri-apps/cli` y `@tauri-apps/api` 2.13.0; React 19.3; Vite 8.4; Tailwind 4.3; Zod 4.6; TanStack Query 5.108; Lucide React 1.89; Vitest 5.1; crate `tauri` 2.x (no 3.0-alpha). TypeScript: la última estable compatible con typescript-eslint en el momento de instalar (TS 7 si ya lo soporta; si no, 5.x). Se fijan en el lockfile.
- **SQLite desde Rust con `rusqlite` (feature `bundled`) + `rusqlite_migration`** en vez de `tauri-plugin-sql`: el plugin expone SQL al frontend y exigiría permisos `sql:*`, contrario a CLAUDE.md. `rusqlite_migration` usa `user_version` y aplica cada migración en transacción. Alternativa sqlx: async, pero más pesada y con macros que requieren BD en compilación.
- **Conexión**: `DbState` (un `Mutex<Option<Connection>>`) gestionado con `app.manage`, abierto en `setup` en `app_data_dir()/learn-os.db`, `PRAGMA foreign_keys=ON`, `journal_mode=WAL`. Si la BD no abre o una migración falla, la app arranca igualmente y cada comando devuelve el error (`kind: db`), que la UI muestra. Un lock envenenado se recupera (todas las escrituras son transaccionales).
- **Errores internos**: los errores de SQLite/serde llegan al front con un mensaje genérico; el detalle va a stderr.
- **Migraciones** en `src-tauri/migrations/NNNN_name.sql`, incluidas con `include_str!`. La 0001 solo crea una tabla `app_meta` (clave/valor) para verificar el mecanismo.
- **Capability** `capabilities/main.json`: `windows: ["main"]`, permisos `core:default`, y listada explícitamente en `app.security.capabilities` para que no se active ningún otro archivo. Comandos propios de la app se registran vía `generate_handler!` (no requieren ACL propia mientras no se definan permisos de app).
- **CSP (producción)**: `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src ipc: http://ipc.localhost; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'`. Sin `unsafe-eval` ni `unsafe-inline` (el build de Vite no genera scripts ni estilos inline). Zod se configura `jitless` para no intentar `new Function`.
- **CSP (desarrollo, `devCsp`)**: añade `'unsafe-inline'` en `script-src` y `style-src` y `ws://localhost:1420/1421`, porque Vite inyecta el preámbulo de React Refresh y estilos inline en dev. No llega a las builds.
- **shadcn/ui**: componentes copiados en `src/components/ui/` (no es dependencia en runtime).

## Supuestos
- Rust stable y pnpm disponibles en las máquinas del usuario (ya cubierto por `scripts/setup.sh`).
- El identificador de la app será `com.learnos.app`.

## Risks / Trade-offs
- [CSP demasiado estricta rompe dev server de Vite] → probar `pnpm tauri dev` y ajustar solo `devCsp` si hace falta.
- [WebKitGTK no disponible en el contenedor de desarrollo] → tests de Rust y front sin webview; la app se prueba en macOS del usuario y en la CI.

## Migration Plan
Primera versión: no hay datos previos. Rollback = no publicar la build.
