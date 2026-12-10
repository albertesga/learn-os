# Tauri 2 — buenas prácticas (investigado dic-2026)

Fuentes oficiales (consultadas el 2026-12-10):
- Calling Rust from the frontend: https://v2.tauri.app/develop/calling-rust/
- State management: https://v2.tauri.app/develop/state-management/
- Capabilities: https://v2.tauri.app/security/capabilities/
- Permissions: https://v2.tauri.app/security/permissions/
- SQL plugin: https://v2.tauri.app/plugin/sql/
- WebDriver testing: https://v2.tauri.app/develop/tests/webdriver/
- WebdriverIO Tauri service (macOS incluido): https://webdriver.io/docs/desktop-testing/tauri/platform-support
- Releases: https://v2.tauri.app/release/ (Tauri 2.13 anunciado 2026-12-07; `@tauri-apps/cli` y `@tauri-apps/api` 2.13.0 en npm)
- Revisión externa de malas configuraciones: Snyk, "Tauri Footguns: 5 Common Security Misconfigurations" https://snyk.io/articles/5-common-security-misconfigurations/

## Comandos (calling-rust)
- `#[tauri::command]` + un único `.invoke_handler(tauri::generate_handler![...])`: "you cannot call invoke_handler multiple times. Only the last call will be used."
- Nombres de comando únicos aunque estén en módulos distintos. En `lib.rs` no `pub`; en módulos sí.
- Argumentos en camelCase desde JS (o `rename_all = "snake_case"`).
- Tipos de argumentos `Deserialize`, retornos `Serialize`, **errores incluidos**.
- "Asynchronous commands are preferred in Tauri to perform heavy work." Argumentos prestados (`&str`, `State<'_, T>`) en async → devolver `Result` o usar tipos owned.
- Errores: enum con `thiserror` + `Serialize` manual etiquetado (`kind`, `message`).
- Datos grandes: `tauri::ipc::Response` en lugar de JSON.
- Streaming: "The Tauri channel is the recommended mechanism for streaming data".
- Para tests con mock runtime: funciones genéricas sobre `R: Runtime`.

## Estado
- Registrar en `setup` con `app.manage(...)`; acceder con `State<'_, T>` o `app.state::<T>()`.
- No hace falta `Arc`: "Tauri will do this for you".
- `std::sync::Mutex` es válido y preferido en async salvo que el lock cruce `.await`.
- Tipo incorrecto compila pero falla en runtime ("state not managed for field …"): usar alias de tipo.

## Capabilities y permisos
- Un archivo por capability en `src-tauri/capabilities/` (JSON/TOML) con `identifier`, `windows`, `permissions`, opcional `platforms`, `remote`.
- Límites de seguridad por **etiqueta** de ventana, no por título.
- Capabilities sobre la misma ventana se **fusionan**: revisa combinaciones.
- Todas las capabilities del directorio se activan por defecto salvo que `tauri.conf.json` las liste explícitamente (entonces solo esas). LEARN OS: listarlas explícitamente.
- `remote` con moderación: en Linux y Android no se distingue un iframe embebido de la ventana.
- Las capabilities no protegen frente a código Rust inseguro ni scopes demasiado amplios.
- `$schema` → `../gen/schemas/desktop-schema.json` para autocompletado (fuente fiable de nombres de permisos).

## SQL plugin (si se usa)
- sqlx; SQLite/MySQL/PostgreSQL por feature de Cargo. Requiere Rust ≥ 1.94 (según la doc a dic-2026).
- `Migration { version, description, sql, kind }`, registradas con `add_migrations`; se ejecutan en transacción.
- `sql:default` = load/select/close; escribir requiere `sql:allow-execute` (sensible).
- Decisión LEARN OS: preferimos acceso a SQLite **desde Rust** (comandos propios) para no exponer SQL arbitrario a la webview; si se usa el plugin desde JS, justificarlo en una spec REVIEW.

## Tests
- `tauri-driver` directo: solo Windows y Linux ("macOS has no WKWebView driver tool available").
- macOS: WebdriverIO + `@wdio/tauri-service` (Windows, Linux y macOS) con mocking de comandos.
- Modo navegador: front contra Vite interceptando `invoke()` para tests rápidos.

## Plugins oficiales previstos (activar solo cuando una spec los necesite)
`store` (preferencias), `fs` + `dialog` (import/export con scope), `log`, `window-state`, `single-instance`, `updater` (firmado), `notification` (recordatorios). Cada uno añade permisos → spec REVIEW.

## Empaquetado
- Firma de código y notarización en macOS, firma en Windows; claves del updater fuera del repo (secretos de CI).
- Pipeline de GitHub con `tauri-apps/tauri-action` (ver doc "distribute/pipelines/github").
