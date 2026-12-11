## Why
La Fase 1 guarda un nivel actual y objetivo por dominio/subdestreza (`learning_goal`), pero no hay metas concretas y medibles ("aprender 100 expresiones", "explicar la República romana en 5 minutos") con hitos, fecha y tarjetas o habilidades asociadas. Sin ellas, el plan diario y las recomendaciones (cambios siguientes de la Fase 9) no pueden priorizar por intención del usuario.

Primer cambio de la Fase 9. Los otros tres (`add-knowledge-graph`, `add-learning-calendar`, `add-daily-plan-recommendations`) son independientes salvo que el plan diario lee las metas.

## What Changes
- **Metas de aprendizaje** (`study_goal`): título, dominio, nivel inicial, objetivo, fecha límite opcional, prioridad (1–3), estado (activa, pausada, lograda, abandonada), método de medición.
- **Hitos** por meta (con valor objetivo opcional, marcables como hechos).
- **Tarjetas y habilidades relacionadas** con la meta.
- **Cuatro métodos de medición deterministas**, todos calculados desde datos existentes o desde comprobaciones manuales registradas:
  - `cards_created`: tarjetas creadas desde la fecha de inicio (filtro opcional por tipo de tarjeta o tema).
  - `cards_status`: tarjetas del ámbito que alcanzan un estado mínimo (p. ej. consolidada).
  - `practice_successes`: intentos de práctica con resultado correcto (filtro por método o habilidad).
  - `manual_checks`: comprobaciones registradas por el usuario (p. ej. "di una explicación de 5 min", con nota opcional y % de rúbrica).
- **Plantillas** de metas de ejemplo por dominio (las del enunciado de la Fase 9), editables; solo rellenan el formulario.
- **Historial**: cada edición guarda una instantánea inmutable; las metas no se borran.
- Progreso **por meta**, nunca una puntuación global.
- Pantalla "Metas".

Fuera de alcance: puntuación o nivel global, evaluación automática por IA, sincronización con metas de la Fase 1 (siguen siendo el perfil).

## Capabilities
### New Capabilities
- `learning-goals`: metas, hitos, vínculos y medición.

### Modified Capabilities
(ninguna)

## Impact
Migración 0024 (`study_goal`, `study_goal_milestone`, `study_goal_card`, `study_goal_skill`, `study_goal_check`, `study_goal_history`). `domain/goals.rs`, `db/goals.rs`, `commands/goals.rs`, `src/lib/ipc/goals.ts`, `src/features/goals/`.

## Sensibilidad
- Datos/esquema: sí — tablas nuevas con historial append-only.
- Migraciones: sí — 0024.
- Permisos/capabilities: no — solo comandos IPC propios (sin plugins nuevos).
- Seguridad (CSP, updater, secretos, privacidad): no — datos locales.
