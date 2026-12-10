---
name: tauri-desktop-engineering
description: Ingeniería de escritorio con Tauri 2 + Rust para LEARN OS. Úsala al crear o modificar comandos #[tauri::command], estado gestionado, errores IPC, capabilities/permisos, CSP, plugins oficiales (sql, store, fs, dialog, updater, log, window-state, single-instance), migraciones SQLite desde Rust, ventanas, empaquetado/firma, CI de builds o tests (cargo test, mocks de IPC, WebdriverIO). También ante errores tipo "state not managed", "not allowed by ACL", comandos que "no hacen nada" o dudas Tauri 1 vs 2.
---

# Tauri 2 desktop engineering

Referencia detallada y enlaces: `references/tauri2-best-practices.md`. Ejemplos de código: `references/examples.md`.
Versión de referencia: Tauri **2.13** (dic-2026). Antes de usar una API que no esté ya en el repo, verifica en https://v2.tauri.app (no confíes en memoria).

## Reglas núcleo
1. **Un solo `invoke_handler`** con un único `tauri::generate_handler![...]`; comandos en `src-tauri/src/commands/<dominio>.rs` (`pub`), registrados como `commands::workouts::log_set`.
2. **Comandos finos y `async`**: validan, delegan en `domain/`/`db/` y devuelven `Result<T, AppError>`. Si un comando async recibe `State<'_, T>` debe devolver `Result`.
3. **Errores**: `AppError` con `thiserror` + `Serialize` manual en forma `{ kind, message }`; el front lo tipa como unión discriminada. Nada de `unwrap()`/`expect()` en rutas IPC.
4. **Estado**: `app.manage(...)` en `setup`; alias de tipo (`type DbState = …`) para evitar el pánico "state not managed"; no envuelvas en `Arc` (Tauri ya lo hace). `std::sync::Mutex` salvo que el lock cruce un `.await`.
5. **IPC eficiente**: camelCase en argumentos JS; datos grandes con `tauri::ipc::Response`; progreso/streams con `tauri::ipc::Channel`, no eventos.
6. **Frontend**: solo `src/lib/ipc/*` llama a `invoke` (de `@tauri-apps/api/core`). Un wrapper tipado por comando.
7. **Seguridad**: capability por ventana (`windows: ["main"]`), permisos mínimos, sin `remote.urls`, CSP estricta, scopes `fs` en `$APPDATA`. Los plugins bloquean comandos peligrosos por defecto: añade solo el permiso exacto (p. ej. `sql:allow-execute`) y justifícalo en la spec.
8. **Datos**: SQLite accedido desde Rust; migraciones versionadas, idempotentes, en transacción; nunca editar una migración ya publicada, crear una nueva.
9. **Tests**: lógica en `domain/` con `cargo test` puro; comandos genéricos sobre `R: Runtime` si necesitan `AppHandle` para poder probarse con el mock runtime; front con mocks de IPC (`@tauri-apps/api/mocks`); E2E con WebdriverIO + `@wdio/tauri-service` (`tauri-driver` directo no soporta macOS).

## Checklist antes de terminar una tarea Tauri
- [ ] `cargo fmt`, `cargo clippy -D warnings`, `cargo test` en verde.
- [ ] Comando nuevo registrado en `generate_handler!` **y** permitido en la capability correspondiente (si es comando de app con ACL propia).
- [ ] Wrapper tipado en `src/lib/ipc/` + test con IPC mockeado.
- [ ] Ningún permiso, scope o cambio de CSP sin reflejo en la spec (es categoría sensible → gate REVIEW).

## Anti-alucinación
- No uses APIs de Tauri 1: `allowlist`, `@tauri-apps/api/tauri`, `tauri::Window` como tipo de webview en v2 donde corresponde `WebviewWindow`, `invoke` desde `@tauri-apps/api` raíz.
- No inventes nombres de permisos: obtenlos de `src-tauri/gen/schemas/*-schema.json` o de la página del plugin.
- No inventes versiones de crates/paquetes: consulta `cargo search`/`npm view` o la doc.
- Si un comando "no hace nada", primero revisa capabilities/ACL y la consola de la webview antes de cambiar código.

## Compatibilidad con otras skills
Implementa lo que definen `training-programming`, `fitness-assessments` y `performance-analytics` en `src-tauri/src/domain/` como funciones puras con los tests de ejemplo que esas skills proponen. El flujo de cambio lo gobierna `spec-autopilot`.
