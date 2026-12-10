---
name: progress-analytics
description: Indicadores de progreso y analítica histórica de LEARN OS. Úsala al calcular o mostrar progreso por dominio o capacidad, retención, repasos pendientes, carga semanal frente al presupuesto, rachas, historial de evaluaciones o al diseñar dashboards y gráficas ("¿estoy progresando en inglés?", "tiempo por dominio esta semana").
---

# progress-analytics

## Reglas
- **Ninguna puntuación global** ni "índice de inteligencia". Cada dominio y capacidad tiene indicadores independientes; no se suman ni promedian entre dominios.
- Cálculos deterministas en Rust (`src-tauri/src/domain/`), con tests; el frontend solo muestra.
- Distinguir exposición (tiempo, contenido visto) de aprendizaje (recuperaciones correctas, ítems consolidados). La exposición nunca se presenta como progreso de aprendizaje.
- Toda métrica declara su definición, ventana temporal y unidad en el `design.md` del cambio que la introduce.
- Métricas basadas en evidencia (p. ej. retención esperada en repetición espaciada) citan `learning-science`; si no hay fuente, son "indicador del producto".
- Historial inmutable: las métricas se recalculan desde eventos, no se sobrescriben valores pasados.
- Fechas en UTC en BD; agregación por día en zona local del usuario en la capa de dominio con la zona pasada explícitamente.

## Visualización
Recharts (stack del proyecto). Antes de escribir una gráfica, carga la skill `dataviz`. Una gráfica por pregunta; ejes con unidades; sin escalas que sugieran comparaciones entre dominios.
