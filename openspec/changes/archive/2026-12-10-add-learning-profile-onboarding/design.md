## Context
Se construye sobre `bootstrap-desktop-app` (SQLite en Rust, IPC tipado). Requisitos en `specs/`.

## Goals / Non-Goals
- Goals: modelo de datos extensible por datos (no por esquema), validación determinista compartida, UI de onboarding y perfil editable.
- Non-Goals: planificación de sesiones, contenido, analítica.

## Decisions
### Modelo de datos (migración 0002)
Mapeo de las entidades pedidas a tablas:
| Entidad | Tabla | Notas |
|---|---|---|
| UserProfile | `user_profile` | fila única (`id = 1`): `nickname`, `ui_language`, `onboarding_step`, `onboarding_completed_at`, `created_at`, `updated_at` |
| LearningDomain | `learning_domain` | `id` TEXT slug, `name`, `is_builtin`, `sort_order`, `archived_at` |
| (catálogo) | `domain_option` | `id`, `domain_id`, `group_key` (p. ej. `english_skill`, `history_period`, `rhetoric_capability`, `humor_style`, `topic`), `key`, `label`, `is_builtin`; UNIQUE(`domain_id`,`group_key`, lower(`label`)) |
| UserDomainConfiguration | `user_domain_config` | `domain_id` UNIQUE, `is_selected`, `priority_rank`, `interest_level` 1–5, `perceived_level` 1–5, `desired_outcome`, `weekly_minutes`, `preferred_format` |
| (selecciones) | `user_domain_option` | `domain_id`, `option_id`, `importance` 1–5 nullable, `notes` (estilos/material preferidos en humor) |
| LearningGoal | `learning_goal` | `domain_id`, `skill_key` nullable (NULL = global), `framework` (`cefr` o NULL), `current_level` nullable, `target_level` nullable, `description` |
| LearningPreference | `learning_preference` | `key` PK, `value_json`: franjas horarias, actividades por defecto y otras preferencias escalares |
| WeeklyAvailability | `weekly_availability` | `day_of_week` 0–6 PK, `is_study_day`, `available_minutes` |
| SessionPreference | `session_preference` | `session_type` PK (`focus`,`video`,`walk_talk`), `enabled`, `default_minutes`, `preferred_days_json`, `default_activity`, `sources_json` |
| LearningBudget | `learning_budget` | fila única: `daily_minutes`, `sessions_per_week`, `weekly_minutes`, `review_share_pct`, `max_new_concepts` |
| (historial) | `profile_snapshot` | `id`, `created_at`, `schema_version`, `payload_json`; triggers que impiden UPDATE/DELETE |

Un dominio nuevo = filas en `learning_domain` + `domain_option`; ninguna tabla es específica de un dominio. Duplicados: se comparan nombres sin mayúsculas ni acentos y contra los ids, así que "english" o "ingles" chocan con «Inglés». Se rechazan caracteres de control y de override bidi en textos de nombre. Los perfiles de Inglés/Historia/Retórica/Humor son grupos de opciones + `learning_goal`.

Migración 0003 siembra los 4 dominios y las opciones listadas en el enunciado de la Fase 1, y las tres filas de `session_preference` y siete de `weekly_availability` con valores por defecto.

### IPC
| Comando | Entrada | Salida | Errores |
|---|---|---|---|
| `get_learning_profile` | — | `LearningProfile` (estado completo + catálogo) | `db` |
| `save_learning_profile` | `LearningProfileInput`, `step` | `SaveResult { profile, warnings[] }` | `validation`, `db` |
| `create_custom_domain` | `{ name }` | `LearningDomain` | `validation` (duplicado), `db` |
| `add_domain_option` | `{ domainId, groupKey, label }` | `DomainOption` | `validation`, `db` |
| `list_profile_snapshots` | `{ limit }` | `SnapshotMeta[]` | `db` |
Sin permisos de capability nuevos (comandos de la propia app).

`save_learning_profile` guarda todo en una transacción y escribe la instantánea en la misma transacción. Guardar el estado completo en cada paso simplifica la reanudación y evita estados parciales.

### Validación
Reglas en `src-tauri/src/domain/profile_rules.rs` (fuente de verdad, con tests). En el front, esquemas Zod espejo para feedback inmediato; el backend revalida siempre.

### UI
`src/features/onboarding/`: wizard con stepper; borrador en estado local de React (`useState`, no hace falta Zustand en esta fase); guardado con mutación TanStack Query al pulsar "Siguiente". Ranking con botones subir/bajar (accesible por teclado, sin dependencia de drag & drop). Pantalla `Perfil` = mismo resumen con "Editar" por sección.

## Supuestos
- Un único usuario local (sin cuentas).
- Idioma de la interfaz: español por defecto; el campo `ui_language` se guarda pero la UI solo se traduce a español en esta fase.
- Valores por defecto sembrados (editables, no recomendaciones científicas): Focus 25 min, Video 30 min, Walk & Talk 20 min, repaso 30 %, 5 conceptos nuevos por sesión.
- "Nivel percibido" no-inglés es una escala 1–5 sin significado normativo.
- Escala CEFR A1–C2 como enumeración ordenada; el texto de la UI dice que es una autoevaluación orientativa.

## Risks / Trade-offs
- [Opciones como datos dificultan validar campos específicos de dominio] → `group_key` conocido por la UI de los dominios iniciales; dominios personalizados usan solo el grupo genérico `topic`.
- [Instantáneas en cada paso generan muchas filas] → tamaño pequeño (KB); se acepta. Se podrá compactar con una migración futura sin borrar historial.

## Migration Plan
Migraciones 0002 y 0003 aditivas sobre 0001. No hay datos previos de usuario. Rollback = no publicar la build.
