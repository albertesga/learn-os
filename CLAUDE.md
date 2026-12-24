# LEARN OS — Guía para Claude Code

LEARN OS es un sistema operativo personal de aprendizaje y consolidación de conocimiento: una aplicación de escritorio (macOS, Windows, Linux) construida con **Tauri 2**. Ayuda a una persona a capturar conocimiento (libros, vídeos, conversaciones, experiencias), organizarlo en conceptos conectados, aprenderlo (estudio focalizado, audiovisual, práctica hablada), recuperarlo de memoria, consolidarlo, aplicarlo y seguir su progreso durante años. No es una app genérica de notas, flashcards ni cursos.

Dominios iniciales: **Inglés, Historia, Retórica y Humor**; el usuario puede añadir dominios sin cambiar la arquitectura.
Este archivo fija convenciones, arquitectura y reglas. Si algo aquí entra en conflicto con una skill, manda este archivo; si entra en conflicto con lo que pide el usuario en la conversación, manda el usuario.

> Interfaz: cinco secciones (Hoy, Aprender, Practicar, Biblioteca, Progreso) y una sesión guiada (Conoce, Reconoce, Recuerda, Usa) como camino principal; el resto de herramientas sigue dentro de su sección. Ver `openspec/specs/{app-shell,guided-session,exercise-formats,visual-design}`.
> Estado: **Fase 10 (analíticas, informes, copias de seguridad e integraciones)** implementada (adaptadores solo como contratos; sincronización solo investigada en `docs/architecture/local-first-sync.md`); Fase 9 (calendario, grafo y metas) implementada; Fase 8 (motor de repaso y consolidación) completada; Fases 1 (onboarding y perfil), 2 (biblioteca y tarjetas), 3 (metodologías y cuatro motores), 4 (captura rápida y bandeja), 5 (sesiones Focus) y 6 (sesiones de vídeo) completadas. El producto se construye por fases; no empieces una fase sin que la anterior esté implementada y probada.

## Principios permanentes del producto
1. **El conocimiento es el activo principal**; la cantidad de contenido consumido no es la medida del éxito.
2. **Aprender y consolidar son distintos**: ver un documental no significa haberlo aprendido.
3. **La recuperación activa es fundamental**: intentar recordar antes de consultar la respuesta.
4. **El conocimiento tiene historia**: cada ítem conserva origen, fecha, fuentes, ejemplos, repasos y aplicaciones. El historial no se sobrescribe.
5. **Sin puntuación global arbitraria**: indicadores independientes por dominio y capacidad.

## Independencia de IA
La app funciona **por completo sin OpenAI, Anthropic ni ningún LLM**. Almacenamiento, programación de repasos, generación de tarjetas desde datos estructurados, progreso, analítica, planificación de sesiones, relaciones y evaluaciones usan algoritmos deterministas, BD local, plantillas, repetición espaciada, reglas y rúbricas. Una integración de IA futura sería opcional, desactivada por defecto y nunca sobrescribiría conocimiento ni historial.

## Idioma y estilo
- Conversación, specs y documentación: **español**. Código, identificadores, commits y nombres de archivos: **inglés**.
- Respuestas concisas y directas. Si no está claro cómo proceder, **pregunta** antes de asumir algo que cambie el alcance.

## Stack (decidido)
| Capa | Tecnología |
|---|---|
| Shell de escritorio | Tauri 2 (2.13.x a dic-2026), Rust stable |
| Frontend | React + TypeScript (strict) + Vite, Tailwind CSS, shadcn/ui, Lucide |
| Validación | Zod (front), reglas en Rust (fuente de verdad) |
| Estado UI | TanStack Query para datos del backend; Zustand solo si hace falta estado de UI compartido (aún no se usa) |
| Persistencia | SQLite local, acceso **solo desde Rust** (sqlx o rusqlite) con migraciones versionadas |
| Gráficas | Recharts |
| Móvil (futuro) | Por decidir: evaluar Tauri 2 mobile vs. Expo/React Native; audio nativo; lógica de dominio TS compartida |
| Tests | Vitest + Testing Library (front), `cargo test` (Rust), WebdriverIO + `@wdio/tauri-service` (E2E, soporta macOS) |
| Paquetes | pnpm (JS), cargo (Rust) |
| Specs | OpenSpec 2.x (`openspec/`) con flujo automático `spec-autopilot` |

## Arquitectura
```
learn-os/
├─ src/                      # Frontend React
│  ├─ app/                   # rutas, layout, providers
│  ├─ features/<feature>/    # UI + hooks por dominio (onboarding, knowledge, methods, practice, …)
│  ├─ lib/ipc/               # ÚNICO punto que llama a invoke(); wrappers tipados por comando
│  └─ lib/domain/            # tipos y cálculos puros compartidos (sin efectos)
├─ src-tauri/
│  ├─ src/lib.rs             # builder: plugins, state, generate_handler! (un solo invoke_handler)
│  ├─ src/commands/          # #[tauri::command] finos: validan entrada y delegan
│  ├─ src/domain/            # lógica de negocio pura (reglas, repasos, planificación, analítica) + tests
│  ├─ src/db/                # repositorios + migraciones SQL versionadas
│  ├─ src/error.rs           # AppError (thiserror) serializable {kind, message}
│  ├─ capabilities/          # un archivo por capability, mínimo privilegio
│  └─ tauri.conf.json
├─ openspec/                 # specs vivas (specs/) y cambios (changes/)
└─ .claude/                  # skills, hooks, agentes, settings del proyecto
```
Reglas de arquitectura:
1. **Local-first y offline.** Sin backend remoto ni telemetría salvo spec aprobada.
2. **La lógica de dominio vive en Rust (`domain/`) y es pura y testeable.** El frontend no recalcula métricas de progreso ni programa repasos por su cuenta; las muestra.
3. **El frontend nunca habla con SQLite ni con el sistema de archivos directamente.** Todo pasa por comandos IPC tipados en `src/lib/ipc/`.
4. Comandos: `async`, devuelven `Result<T, AppError>`, entradas validadas, nunca `unwrap()`/`expect()` en rutas alcanzables desde IPC.
5. Datos grandes: `tauri::ipc::Response`; flujos/progreso: `tauri::ipc::Channel`, no eventos.
6. Duraciones en minutos enteros; tiempos en segundos donde haga falta precisión.
7. Dominios y opciones son **datos**, no esquema (ver skill `learning-domains`).
8. Migraciones versionadas, historial con instantáneas/eventos append-only y export/backup (cuando se especifique).
9. Fechas: UTC en la BD (ISO-8601), zona local solo en UI.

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
| `learning-science` | Evidencia sobre aprendizaje y memoria (recuperación, espaciado) y política de citas |
| `cefr-english` | Dominio Inglés, niveles CEFR y perfil por subdestreza |
| `learning-domains` | Modelo extensible de dominios, opciones, perfiles e ítems de conocimiento |
| `progress-analytics` | Indicadores por dominio/capacidad, historial y gráficas |
Subagentes: `spec-verifier`, `tauri-security-auditor`, `learning-evidence-reviewer`.
Plugins oficiales habilitados: `frontend-design`, `feature-dev`, `pr-review-toolkit`, `plugin-dev` (marketplace `claude-plugins-official`).

## Reglas anti-alucinación (globales)
- **Nunca inventes** referencias, DOIs, autores, versiones de crates/paquetes, APIs de Tauri ni valores numéricos de fórmulas. Si no lo puedes verificar, dilo y márcalo `TODO(verify)`.
- Contenido científico: solo fuentes de `.claude/skills/learning-science/references/sources.md` o fuentes nuevas verificadas (y entonces añádelas a ese archivo con enlace). Los valores por defecto sin fuente se presentan como convenciones configurables.
- APIs de Tauri: consulta la documentación v2 actual (v2.tauri.app) antes de usar una API que no esté ya en el código; no uses APIs de Tauri 1 (`allowlist`, `@tauri-apps/api/tauri`).
- El CEFR es un marco de referencia, no un diagnóstico: la app nunca certifica niveles.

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
