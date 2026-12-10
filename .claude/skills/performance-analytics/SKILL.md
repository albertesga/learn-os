---
name: performance-analytics
description: Analítica de rendimiento de LEARN OS. Úsala al calcular o mostrar métricas a partir del historial (e1RM y su tendencia, récords personales, volumen-carga, series semanales por grupo muscular, carga de sesión sRPE, monotonía/strain, ACWR, modelo fitness-fatiga), al decidir si un cambio es real o ruido (error típico, cambio mínimo relevante), o al diseñar dashboards y gráficas de progreso ("¿estoy progresando?", "gráfica de mi press banca", "¿cuánto volumen hice esta semana?").
---

# performance-analytics

Definiciones exactas y fuentes: `references/metrics.md`. Reglas de visualización: `references/visualization.md`.

## Principios
1. **Definición única por métrica** (en `references/metrics.md`), implementada una vez en Rust (`domain/analytics/`) y expuesta por IPC. El front no recalcula.
2. **Toda métrica muestra su definición** (tooltip/ayuda) y, si es estimada, lo dice.
3. **Ruido vs. cambio real**: no celebres ni alarmes por cambios menores que el cambio mínimo relevante o el error típico del test [HOPKINS-2000], [HOPKINS-2009].
4. **Datos insuficientes** → mostrar "datos insuficientes" en vez de una cifra (umbrales en `metrics.md`).
5. **Métricas con evidencia discutida** (ACWR, modelo fitness-fatiga) se muestran como orientativas, con su advertencia [IMPELLIZZERI-2020], y nunca como predicción de lesión.
6. Agregaciones por grupo muscular usan `primaryMuscles` (1 serie) y `secondaryMuscles` (0,5 series) de `exercise-library` — **convención de producto**, marcada como tal.

## Anti-alucinación
- No inventes umbrales de riesgo ("ACWR > 1,5 = lesión"): no se mostrarán como reglas.
- No combines métricas de protocolos distintos (p. ej. e1RM de Epley con 1RM directo) en la misma serie sin distinguirlas.
- No extrapoles tendencias más allá de los datos (sin proyecciones a futuro salvo spec aprobada con método explícito).
- Redondeo y unidades coherentes con `fitness-assessments` (kg a 0,5; SI en almacenamiento).

## Ejemplos
- "¿Cuánto volumen hice de pierna esta semana?" → series efectivas por grupo (primarios 1, secundarios 0,5) + volumen-carga Σ(series×reps×kg), con su definición.
- "¿He mejorado en press banca?" → mejor e1RM por sesión (Epley, reps ≤10) en las últimas 8 semanas; tendencia por regresión lineal simple sobre ≥4 sesiones; si la mejora < cambio mínimo relevante → "sin cambio claro".
- "¿Estoy entrenando demasiado?" → sRPE semanal, monotonía y strain [FOSTER-MONO-1998] con lenguaje orientativo, sin diagnóstico de sobreentrenamiento.

## Compatibilidad
Consume series/sets de la BD, ejercicios de `exercise-library`, tests de `fitness-assessments`; alimenta decisiones de progresión de `training-programming`. Gráficas en el front con la guía de `references/visualization.md` y el plugin `frontend-design`.
