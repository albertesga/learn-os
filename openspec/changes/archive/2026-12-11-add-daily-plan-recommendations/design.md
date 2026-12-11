## Algoritmo del plan (`domain/daily_plan.rs`, puro)
1. **Presupuesto de hoy**: `B = min(daily_minutes, available_today)` si es día de estudio (no descanso); `B = max(0, B − gastado_hoy)`; `B = min(B, weekly_minutes − gastado_semana)`. Gastado = minutos activos de sesiones Focus y vídeo completadas.
2. **Reparto por tipo** (convenciones): `R = min(review_share_pct·B, minutos estimados de repasos hoy)` donde minutos = min(repasos de la cola de hoy × `default_seconds_per_review`, `max_minutes_per_day`) / 60; `S` (habilidad) = 25 % de `B − R` si hay habilidades pendientes (mín. 5 min); `N` = `B − R − S` si hay material nuevo (si no, vuelve a S, y si tampoco el resto queda sin asignar). Si `R` sobra, se reasigna a N y S.
3. **Reparto por dominio**: peso = `prioridad(rank) + minutos semanales pendientes + prioridad de metas (1–3) + urgencia por fecha límite` (puntos enteros fijos documentados, solo para ordenar/repartir en un plan; no son una puntuación de aprendizaje y no se muestran como tal). Empates por id de dominio.
4. **Bloques**: por tipo y dominio; tamaño ≤ `session_max_minutes`, ≥ 5; dividir si hace falta; formato = `preferred_format` del dominio si es lanzable y hay fuente de vídeo cuando es vídeo; si no, Focus con motivo. Los bloques de repaso usan Focus con etapa de repaso/calentamiento; práctica usa el método de la habilidad.
5. **Motivos**: lista de `Reason { rule, text, data }` construida durante la asignación.
Todas las constantes (25 %, 5 min, pesos) son convenciones configurables; si no hay fuente verificada en `learning-science` se indica así en la UI.
Evidencia que sí se usa: espaciado y recuperación [CEPEDA-2006] [ROEDIGER-KARPICKE-2006] justifican mantener repasos en el plan; la mezcla de repaso, nuevo y práctica se alinea con [DUNLOSKY-2013] (práctica distribuida e intercalada); la mezcla concreta de porcentajes es convención.

## Recomendaciones (`domain/recommendations.rs`, puro)
Entrada: instantánea `PlanningSnapshot` leída por `db/planning.rs`. Salida: `Recommendation { rule_key, subject_kind, subject_id, title, why: Vec<Reason>, action, fingerprint }`. `fingerprint` = hash estable de (regla, sujeto, datos) para saber si el dato cambió desde un descarte.
Umbrales por defecto (convenciones): 3 tarjetas receptivas, 5 acontecimientos, 14 días cronología, +7 días habilidad; ritmo de meta medido desde su inicio (mínimo 7 días de datos).
"Receptivo sin producción": tarjetas de Inglés con `review_log` de estados `recognition`/`meaning_recall` y ningún `practice_attempt` con método oral (`en_speaking`, `en_task_repetition`, `en_pronunciation`) ni prompt `spoken_production` practicado.
Orden fijo: overdue_review < skill_stale < goal_pace (con fecha) < resto; desempate por id.

## Condiciones de las reglas
`overdue_review`: hay repasos vencidos (días del más antiguo). `receptive_only_vocabulary`: tarjetas de Inglés con recuperación de reconocimiento o significado y sin producción oral. `timeline_reconstruction`: ≥ 5 acontecimientos con fecha histórica en un dominio o tema y ningún intento de cronología en 14 días. `skill_stale`: plan activo sin práctica en el intervalo esperado + 7 días. `connect_concepts`: tarjetas del mismo tema o con la relación simple de la Fase 2 sin relación tipada en el grafo. `revisit_source`: tarjeta sin explicación propia o en "necesita organización" con fuente citada. `goal_pace`: meta con fecha cuyo progreso por semana desde su inicio va por debajo del ritmo semanal necesario.

## Datos y comandos
- Migración 0027: `recommendation_feedback(id, rule_key, subject_kind, subject_id, fingerprint, action dismissed|snoozed, until_on NULL, created_at)` inmutable, índice por (rule_key, subject_kind, subject_id).
- IPC: `get_daily_plan(date)`, `accept_plan_blocks(date, blocks)`, `get_light_plan(date)`, `get_recommendations(date)`, `dismiss_recommendation(input)`, `snooze_recommendation(input)`. Errores `validation`. Sin permisos nuevos.

## Supuestos
- El plan no se persiste; solo las entradas aceptadas (calendario).
- `focus::daily_plan` (Fase 5) permanece para la pantalla Focus; este plan es la propuesta global.
- `goal_pace` usa el ritmo medido por `study_goal` (cambio add-learning-goals).

## Riesgos
Plan que cambia entre aperturas al cambiar datos: aceptable y esperado (determinista respecto a los datos). Rendimiento: una sola instantánea por apertura, índices existentes.
