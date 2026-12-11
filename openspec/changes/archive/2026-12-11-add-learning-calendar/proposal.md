## Why
Las sesiones (Focus, vídeo), los repasos, las metas y las prácticas existen por separado. No hay un lugar donde ver y planificar el tiempo de aprendizaje por día, semana y mes, ni ajustes de tiempo más allá del perfil (duración máxima de sesión, descansos puntuales, reprogramar sin acumular deuda).

## What Changes
- **Calendario** con vistas Día, Semana y Mes que muestran, en un solo lugar:
  - Planificadas por el usuario (`calendar_entry`): sesiones Focus, de vídeo y Walk & Talk, y actividades de práctica.
  - Realizadas: sesiones Focus y de vídeo completadas (de sus tablas, sin duplicar).
  - Derivadas del estado actual: repasos programados (por día, con conteo), prácticas de habilidades pendientes, seguimientos de vídeo, fechas límite de metas y actividades aplazadas (repasos aplazados, capturas pospuestas, entradas aplazadas).
- **Tipo de sesión como dato** (`calendar_entry_kind`): focus, video, walk_talk, practice. Walk & Talk se puede planificar ya; su lanzamiento queda desactivado hasta que exista la Fase 7 (el registro dirá `launchable = 0`). Añadir un tipo no cambia el esquema.
- **Gestión del tiempo**: duración máxima de sesión, distribución por dominio (reutiliza minutos semanales del perfil), presupuesto diario/semanal (reutiliza `learning_budget`), días de estudio/descanso (reutiliza `weekly_availability`) y **días de descanso puntuales** (`rest_day`).
- **Reprogramar sin castigo**: una entrada planificada de un día pasado sin hacer se muestra neutral ("no realizada") y se puede reprogramar a un día de estudio o descartar; no se arrastra sola, no genera contadores de retraso ni crece una cola. Todo cambio queda en un historial append-only.
- Pantalla "Plan" con selector de vista; acciones: planificar, mover, marcar hecha/omitida/aplazada, iniciar la sesión (donde exista).

Fuera de alcance: sincronizar con calendarios externos, recordatorios del sistema, lanzamiento de Walk & Talk (Fase 7), el plan diario propuesto y las recomendaciones (cambio `add-daily-plan-recommendations`).

## Capabilities
### New Capabilities
- `learning-calendar`: calendario, tipos de sesión como dato, ajustes de tiempo y reprogramación.

### Modified Capabilities
(ninguna)

## Impact
Migración 0026 (`calendar_entry_kind` + semilla, `calendar_entry`, `calendar_entry_event`, `calendar_settings`, `rest_day`). `domain/calendar.rs`, `db/calendar.rs`, `commands/calendar.rs`, `src/features/planner/`. Lee (sin modificar) `focus_session`, `video_session`, `video_follow_up`, `review_schedule`, `review_deferral`, `skill_practice_plan`, `capture_record`, `study_goal`.

**Fase 7**: Walk & Talk usará `kind_key = 'walk_talk'` y rellenará `calendar_entry.linked_kind/linked_id` y la consulta de realizadas con su propia tabla de sesiones; no requiere migración de este cambio. **Migraciones**: Fase 7 (specs aún sin OK) debe renumerar sus 0021/0022 tras las de la Fase 9 (0024–0027).

Dependencia: la consulta de metas (fechas límite) requiere `add-learning-goals` (0024); este cambio se implementa después.

## Sensibilidad
- Datos/esquema: sí — tablas nuevas.
- Migraciones: sí — 0026.
- Permisos/capabilities: no.
- Seguridad (CSP, updater, secretos, privacidad): no.
