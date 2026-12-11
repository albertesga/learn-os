## Why
Con presupuesto, metas, repasos, habilidades y calendario existentes, falta proponer cada día qué hacer: mezclando repasar, aprender material nuevo y practicar una habilidad, dentro del tiempo del usuario, sin castigar los días perdidos, y explicando cada propuesta. Además, recomendaciones concretas basadas en reglas visibles.

## What Changes
- **Plan diario propuesto** determinista (sin IA): reparte el tiempo de hoy entre bloques de repaso, material nuevo y práctica de habilidad, por dominio y formato preferido, respetando presupuesto diario y semanal, duración máxima de sesión, días de descanso y límites del motor de repaso. Cada bloque lleva la lista de reglas y datos que lo justifican.
- Aceptar el plan crea entradas de calendario (origen `plan`); se puede aceptar entero o por bloques, editar o ignorar. No se guarda un plan por día salvo lo aceptado.
- **Recomendaciones** con reglas explícitas (siete en esta fase), cada una con su regla, los datos que la activan y una acción:
  1. repaso vencido, 2. vocabulario conocido solo de forma receptiva → practicar uso hablado, 3. reconstruir una cronología, 4. habilidad sin practicar recientemente, 5. conectar conceptos relacionados (solo propone; el usuario crea el enlace), 6. revisitar una fuente cuando una tarjeta está incompleta, 7. meta con ritmo por debajo del necesario (en tono neutral).
- Descartar o posponer una recomendación (retroalimentación append-only que la silencia).
- Sección "Hoy" en la pantalla Plan con plan, recomendaciones y el porqué de cada una.

Fuera de alcance: IA, puntuaciones globales, aprendizaje del comportamiento, notificaciones del sistema.

## Capabilities
### New Capabilities
- `daily-plan`: generación del plan diario y su aceptación.
- `learning-recommendations`: reglas de recomendación explicables.

### Modified Capabilities
(ninguna)

## Impact
Migración 0027 (`recommendation_feedback`). `domain/daily_plan.rs`, `domain/recommendations.rs`, `db/planning.rs`, `commands/planning.rs`, `src/features/planner/` (pestaña Hoy). Lee `learning_budget`, `weekly_availability`, `user_domain_config`, `review_settings`, cola de repaso y de habilidades (Fase 8), `study_goal` (0024), `calendar_*` (0026), `graph_link` (0025) y `knowledge_*`. Depende de los otros tres cambios; se implementa el último. El plan diario de Focus (Fase 5, `focus::daily_plan`) se mantiene para su pantalla; el nuevo plan lo sustituye como propuesta global y Focus puede abrirse desde cada bloque.

## Sensibilidad
- Datos/esquema: sí — tabla `recommendation_feedback`.
- Migraciones: sí — 0027.
- Permisos/capabilities: no.
- Seguridad (CSP, updater, secretos, privacidad): no.
