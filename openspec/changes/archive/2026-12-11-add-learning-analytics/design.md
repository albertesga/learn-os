## Principios
1. Sin puntuación global ni de inteligencia; ningún indicador se suma o promedia entre dominios ni entre capacidades.
2. Tres planos separados en toda vista: **consumo** (tiempo, contenido visto), **recuerdo** (recuperaciones, retención) y **aplicación/ejecución** (aplicaciones registradas, producción evaluada). Nunca se presentan mezclados ni consumo como aprendizaje.
3. **Planificado ≠ completado**: dos series distintas; "cumplimiento" solo se muestra como `completado / planificado` con ambos números visibles.
4. Número de tarjetas ≠ nivel de idioma: el recuento de tarjetas de Inglés se rotula "vocabulario capturado" y nunca se usa para inferir CEFR. El CEFR solo aparece como historial de **autoevaluaciones** del usuario (CEFR es un marco, no un instrumento de medida; [CEFR-CV-2020]).
5. Rúbricas: dimensiones específicas, escala ordinal; se muestran distribución y mediana por dimensión, jamás media global ni "puntuación". Rótulo fijo: "Evaluación personal con rúbrica; no es una medida validada externamente" ([JEONG-2015]: tener rúbrica no garantiza por sí sola fiabilidad ni validez).
6. Humor: solo contexto y conteos descriptivos; sin puntuación universal ni equiparar cantidad con calidad ([RUCH-HEINTZ-2019] describe medidas de cantidad y calidad por separado; la HCS [ROSENBERG-2026] es solo inspiración conceptual).
7. Cálculo siempre en Rust; el frontend solo muestra. Los valores se recalculan desde eventos; nada se escribe sobre históricos.

## Indicadores por dominio (definición, unidad, ventana)
Cada indicador declara `kind` (consumo | recuerdo | aplicacion | actividad), unidad y fuente. Lista inicial (todos derivados de registros reales; si no hay fuente → `NoData`):
- **Inglés**: vocabulario capturado (tarjetas nuevas, count); recuerdo de significado y de forma, **por separado** (proporción de recuperaciones correctas, n visible; [WEBB-2020] distingue ambos); vocabulario productivo (tarjetas con evidencia de producción); uso de colocaciones (aplicaciones registradas con tipo collocation); rendimiento gramatical (proporción correcta en ejercicios); tareas de listening (n y resultado); minutos y sesiones de speaking (Fase 7 si existe); narrativa repetida (rúbrica por dimensión entre repeticiones; [ABDI-TABARI-2025] solo metadatos, [LIU-TANG-2025] solo escritura); historial de autoevaluación CEFR por subdestreza.
- **Historia**: eventos capturados; hechos recordados; reconstrucción de cronología; calidad de explicación causal (rúbrica); análisis de fuentes; argumentos históricos; contextualización; conexiones históricas (relaciones del grafo). Marco: [VANDRIE-VANBOXTEL-2008], [OFSTED-2021].
- **Retórica**: argumentos construidos; mapas de argumentos; debates; argumentos escritos y orales (separados); uso de evidencia, contraargumentos, claridad estructural (dimensiones de rúbrica); práctica de presentación. Marco: [TOULMIN-1958], [GONZALEZ-2025].
- **Humor**: observaciones, premisas, remates, técnicas practicadas, historias, sesiones de improvisación, repeticiones creativas, evaluaciones personales y feedback externo opcional, siempre con contexto (público, formato) y sin agregados.
- **Transversal**: conocimiento capturado; repasado; recuerdo a largo plazo (recuperaciones correctas con intervalo ≥ umbral configurable, n visible); conocimiento aplicado; sesiones completadas; tiempo invertido; consistencia de repaso (días con repaso / días de la ventana, convención del producto); conexiones; progreso de metas (Fase 9). Se muestran como paneles independientes.

## Comparaciones e incertidumbre
- Periodo actual vs previo de igual longitud (7 d, 30 d, 90 d, 6 m, 1 a); "todo el tiempo" no tiene previo y muestra tendencia por tramos.
- Para proporciones (recuerdo): intervalo de Wilson por periodo y diferencia con el método de puntuación combinada de Newcombe ([NEWCOMBE-1998]; fórmulas a implementar y verificar contra el artículo: `TODO(verify)` antes de implementar). Para conteos y minutos: cambio absoluto y relativo sin inferencia.
- **Mínimo de observaciones comparables** (convención configurable, no dato científico): ≥10 observaciones por periodo en ambos periodos, y los ítems comparados del mismo tipo/dimensión. Por debajo → etiqueta "Datos insuficientes" y no se emite dirección de cambio.
- Estados de tendencia: `Insuficiente`, `SinCambioDetectable` (IC de la diferencia incluye 0), `Mejora`/`Descenso` (IC excluye 0 **y** mínimos cumplidos). Nunca "mejora" por una diferencia puntual pequeña.
- Limitaciones visibles: n por periodo, cambios en la mezcla de ítems, huecos de actividad, y que el repaso adaptativo cambia la dificultad (los recuerdos no son muestras aleatorias).
- Ordinales (rúbricas): se comparan distribuciones y medianas con n visible; sin inferencia en esta fase.

## Comandos IPC (solo lectura, sin capabilities nuevas)
`analytics_dashboard() -> DashboardDto`; `analytics_domain(domain_key, period) -> DomainAnalyticsDto`; `analytics_cross_domain(period) -> CrossDomainDto`; `analytics_compare(metric_key, domain_key, period) -> ComparisonDto`. Errores: `AppError{kind: validation|not_found}`.

## Referencias
Se añaden a `sources.md` y al registro de evidencia: KLEPPMANN-2019 (cambio 4), NEWCOMBE-1998 (metadatos), JEONG-2015. Se enlazan a los métodos de medición de cada dominio. Jonsson & Svingby (2007) NO se añade: no verificada.

## Supuestos
- Zona horaria del usuario pasada explícitamente a la capa de dominio para agrupar por día.
- Umbrales (10 observaciones, intervalo largo plazo) son convenciones configurables.
- Los proveedores de Fases 7 y 9 se implementan como traits con implementación `Absent`.

## Implementación (notas)
- Migración `0028_analytics_references.sql` (solo datos: JEONG-2015, NEWCOMBE-1998 y su enlace a métodos con rúbrica y a `ge_recall`). La Fase 7 deberá renumerar las suyas a partir de 0029.
- Indicadores de speaking (minutos/sesiones de audio) y metas con progreso detallado quedan fuera hasta integrar Fase 7: no hay proveedor, por lo que no aparecen (no se muestra 0). Las metas se cuentan por estado.
- Los indicadores de Humor/Historia/Retórica reutilizan la analítica genérica por dominio y la práctica por capacidad (`capability_dimension`); no se han creado indicadores específicos adicionales sin fuente de datos.
- Newcombe: fórmula implementada según su forma publicada habitual; `TODO(verify)` contra el artículo original.
