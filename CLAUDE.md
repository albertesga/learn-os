# LEARN OS — Guía para Claude Code

LEARN OS es una aplicación de escritorio (macOS, Windows, Linux) de entrenamiento y fitness construida con **Tauri 2**.
Este archivo fija convenciones, arquitectura y reglas. Si algo aquí entra en conflicto con una skill, manda este archivo; si entra en conflicto con lo que pide el usuario en la conversación, manda el usuario.

> Estado: **entorno preparado, aplicación sin empezar.** No hay código de app todavía. El primer cambio de código debe pasar por el flujo spec (ver abajo).

## Idioma y estilo
- Conversación, specs y documentación: **español**. Código, identificadores, commits y nombres de archivos: **inglés**.
- Respuestas concisas y directas. Si no está claro cómo proceder, **pregunta** antes de asumir algo que cambie el alcance.

## Stack (decidido)
| Capa | Tecnología |
|---|---|
| Shell de escritorio | Tauri 2 (2.13.x a dic-2026), Rust stable |
| Frontend | React + TypeScript (strict) + Vite, Tailwind CSS |
| Estado UI | TanStack Query para datos del backend; Zustand solo para estado de UI local |
| Persistencia | SQLite local, acceso **solo desde Rust** (sqlx o rusqlite) con migraciones versionadas |
| Gráficas | Librería de charts React (elegir en la spec correspondiente) |
| Tests | Vitest + Testing Library (front), `cargo test` (Rust), WebdriverIO + `@wdio/tauri-service` (E2E, soporta macOS) |
| Paquetes | pnpm (JS), cargo (Rust) |
| Specs | OpenSpec 2.x (`openspec/`) con flujo automático `spec-autopilot` |

## Arquitectura
```
learn-os/
├─ src/                      # Frontend React
│  ├─ app/                   # rutas, layout, providers
│  ├─ features/<feature>/    # UI + hooks por dominio (workouts, exercises, programs, assessments, analytics)
│  ├─ lib/ipc/               # ÚNICO punto que llama a invoke(); wrappers tipados por comando
│  └─ lib/domain/            # tipos y cálculos puros compartidos (sin efectos)
├─ src-tauri/
│  ├─ src/lib.rs             # builder: plugins, state, generate_handler! (un solo invoke_handler)
│  ├─ src/commands/          # #[tauri::command] finos: validan entrada y delegan
│  ├─ src/domain/            # lógica de negocio pura (fórmulas, programación, analítica) + tests
│  ├─ src/db/                # repositorios + migraciones SQL versionadas
│  ├─ src/error.rs           # AppError (thiserror) serializable {kind, message}
│  ├─ capabilities/          # un archivo por capability, mínimo privilegio
│  └─ tauri.conf.json
├─ openspec/                 # specs vivas (specs/) y cambios (changes/)
└─ .claude/                  # skills, hooks, agentes, settings del proyecto
```
Reglas de arquitectura:
1. **Local-first y offline.** Sin backend remoto ni telemetría salvo spec aprobada.
2. **La lógica de dominio vive en Rust (`domain/`) y es pura y testeable.** El frontend no recalcula métricas de entrenamiento por su cuenta; las muestra.
3. **El frontend nunca habla con SQLite ni con el sistema de archivos directamente.** Todo pasa por comandos IPC tipados en `src/lib/ipc/`.
4. Comandos: `async`, devuelven `Result<T, AppError>`, entradas validadas, nunca `unwrap()`/`expect()` en rutas alcanzables desde IPC.
5. Datos grandes: `tauri::ipc::Response`; flujos/progreso: `tauri::ipc::Channel`, no eventos.
6. Unidades: almacenar en SI (kg, m, s). Conversión a lb/millas solo en la capa de presentación.
7. Fechas: UTC en la BD (ISO-8601), zona local solo en UI.

## Seguridad (Tauri 2)
- Capabilities de **mínimo privilegio**, ligadas a etiquetas de ventana concretas (nunca `"windows": ["*"]` sin justificar).
- Nada de `remote.urls` ni carga de contenido remoto en la webview.
- CSP estricta en `tauri.conf.json`; no `unsafe-eval`.
- Scopes de `fs` limitados a `$APPDATA`; no exponer `shell:allow-execute`.
- Updater con firma; claves fuera del repo (`.env`, keychain, secretos de CI).
- Cualquier cambio en capabilities, CSP, permisos, migraciones o esquema de datos es **sensible** → la spec requiere OK humano.

## Flujo de trabajo: specs automáticas (sin `/propose` ni `/apply`)
La skill **`spec-autopilot`** se activa sola ante cualquier petición de funcionalidad, cambio de comportamiento o refactor relevante:
1. Clasifica: *trivial* (typo, copy, formato, docs) → se hace directamente, sin spec.
2. Si no es trivial, crea el cambio OpenSpec (`proposal.md`, specs delta, `design.md`, `tasks.md`) y ejecuta `node scripts/spec-gate.mjs <change>`.
3. **Gate** (decisión del usuario):
   - `auto` → implementa, valida y archiva sin pararse.
   - `review` (más de **8 tareas**, o toca **datos, migraciones, permisos o seguridad**) → muestra la spec y **espera el OK**. El usuario aprueba escribiendo `apruebo <change>` (o `ok spec`); un hook registra la aprobación. Claude no puede aprobarse a sí mismo.
4. Al terminar: `scripts/verify.sh`, `openspec validate --strict`, revisión con subagentes, `openspec archive`.

Los hooks de `.claude/settings.json` hacen cumplir esto (bloquean edición de código con un cambio sensible sin aprobar y archivos sensibles sin spec).

## Skills del proyecto (`.claude/skills/`)
| Skill | Úsala para |
|---|---|
| `spec-autopilot` | Orquestar cualquier cambio no trivial con OpenSpec |
| `tauri-desktop-engineering` | Rust/Tauri: comandos, estado, capabilities, plugins, empaquetado, tests |
| `fitness-science` | Principios de entrenamiento basados en evidencia y política de citas |
| `exercise-library` | Modelo de datos y contenido del catálogo de ejercicios |
| `training-programming` | Generar/ajustar programas, progresión, periodización, RPE/RIR |
| `fitness-assessments` | Tests de condición física, fórmulas de estimación, cribado PAR-Q+ |
| `performance-analytics` | Métricas de carga, e1RM, tendencias, PRs, visualización |
Plugins oficiales habilitados: `frontend-design`, `feature-dev`, `pr-review-toolkit`, `plugin-dev` (marketplace `claude-plugins-official`).

## Reglas anti-alucinación (globales)
- **Nunca inventes** referencias, DOIs, autores, versiones de crates/paquetes, APIs de Tauri ni valores numéricos de fórmulas. Si no lo puedes verificar, dilo y márcalo `TODO(verify)`.
- Contenido científico: solo fuentes de `.claude/skills/fitness-science/references/sources.md` o fuentes nuevas verificadas (y entonces añádelas a ese archivo con enlace).
- APIs de Tauri: consulta la documentación v2 actual (v2.tauri.app) antes de usar una API que no esté ya en el código; no uses APIs de Tauri 1 (`allowlist`, `@tauri-apps/api/tauri`).
- LEARN OS **no da consejo médico**: no diagnostica, no prescribe a personas con patologías; deriva a un profesional cuando el cribado lo indique.

## Comandos
```bash
pnpm install            # dependencias front
pnpm tauri dev          # app en desarrollo
pnpm test               # vitest
cargo test --manifest-path src-tauri/Cargo.toml
scripts/verify.sh       # puerta de calidad completa (se salta lo que aún no exista)
openspec list           # cambios activos
openspec validate --all --strict
```

## Definición de hecho
- Tests nuevos para la lógica de dominio (Rust) y para componentes con lógica.
- `scripts/verify.sh` en verde.
- Escenarios de la spec cubiertos y cambio archivado.
- Commits pequeños en Conventional Commits (`feat:`, `fix:`, `chore:`…); nunca `--no-verify` ni force-push a `main`.
