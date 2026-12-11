## Principios
- **Una sola fuente de verdad por dato**: el calendario no copia sesiones, repasos ni metas; las consulta. Solo guarda lo que no existe en otro sitio: entradas planificadas, descansos puntuales y ajustes nuevos.
- Fechas de día = fecha local `YYYY-MM-DD` con el desfase de `review_settings.utc_offset_minutes`/zona del sistema ya usado en Fase 8 (`review::local_day`). Rust devuelve días ya resueltos; el front no recalcula.

## Modelo (migración 0026)
- `calendar_entry_kind(key PK, label, launch_screen, launchable INTEGER, sort_order)`; semilla: `focus` (launchable 1), `video` (1), `walk_talk` (0), `practice` (1; lleva a Practicar). Sin DELETE.
- `calendar_entry(id, kind_key REFERENCES calendar_entry_kind, domain_id, title, planned_on, start_time NULL 'HH:MM', planned_minutes 5-240, status planned|done|skipped|deferred|discarded, linked_kind NULL (goal|card|source|skill_plan|session), linked_id NULL, notes, origin manual|plan, created_at, updated_at)`. Índice por `planned_on`.
- `calendar_entry_event(id, entry_id, kind create|move|done|skip|defer|discard|edit, from_on, to_on, at, note)`: inmutable.
- `calendar_settings(id=1, session_max_minutes DEFAULT 45 CHECK 5-240, updated_at)`.
- `rest_day(date PK, reason, created_at)`; quitar un descanso borra la fila (es configuración, no historial de aprendizaje).
- Reutiliza sin duplicar: `learning_budget` (diario/semanal/sesiones), `weekly_availability`, `user_domain_config.weekly_minutes`, `session_preference`.

## Consulta del calendario
`get_calendar(from, to)` devuelve `CalendarItem { source: planned|done|derived, kind, domain_id, date, minutes?, title, count?, status, ref }`:
- planned: `calendar_entry`.
- done: `focus_session`/`video_session` completadas (fecha local de `ended_at`), `practice_attempt` agrupados por día y método? → no: solo sesiones; la práctica suelta se ve en Practicar.
- derived: repasos con `review_schedule.due_at` por día (conteo por dominio; solo futuros y hoy), prácticas de habilidades (`skill_practice` queue), `video_follow_up.due_on`, `study_goal.deadline_on`, `review_deferral`/`capture_record.postponed_until` como aplazadas.
Los repasos vencidos de días pasados NO se listan día a día: se resumen en "Hoy" como vencidos (el motor de repaso ya limita la carga diaria, Fase 8), evitando un historial de atraso.

## Reprogramación
`domain/calendar.rs`: `next_study_day(from, availability, rest_days, entries, budget)` determinista (primer día > fecha con `is_study_day`, no descanso y minutos libres ≥ duración; tope de búsqueda 60 días). Sin penalización: no se mide "retraso".

## Comandos IPC
`get_calendar(from,to)`, `create_calendar_entry`, `update_calendar_entry`, `set_entry_status`, `move_calendar_entry(id, to_on | auto)`, `list_entry_kinds`, `get_calendar_settings`, `update_calendar_settings`, `add_rest_day`, `remove_rest_day`, `entry_events(id)`. Errores `validation` (duración máxima, fecha, tipo), `not_found`. Sin permisos nuevos.

## Integración Fase 7 (Walk & Talk)
Su tipo ya está en el registro (`launchable=0`). Al implementarla: marcar `launchable=1`, añadir su rama en la consulta de "realizadas", y enlazar `linked_kind='session'`. Conflicto de migraciones: Fase 7 trae 0021/0022 en su rama (ya ocupadas en main por Fase 8); deberá renumerarlas a partir de 0028 (0024–0027 son de Fase 9, a confirmar según el orden de merge).

## Supuestos
- `session_max_minutes = 45` es una convención configurable (sin fuente científica; no se afirma eficacia).
- Los repasos derivados solo se muestran desde hoy hacia delante; el pasado muestra sesiones realizadas y entradas planificadas no hechas.
