---
name: learning-science
description: Base científica y política de evidencia de LEARN OS sobre aprendizaje y memoria. Úsala al diseñar o revisar repetición espaciada, práctica de recuperación (active recall), intercalado, elaboración, planificación de repasos, carga de conceptos nuevos, textos educativos de la app o valores por defecto con base científica, o cuando el usuario pregunte "¿qué dice la evidencia sobre…?". Define qué fuentes son válidas y cómo citarlas sin inventar.
---

# learning-science

Fuente de verdad de evidencia para las demás skills de dominio (`cefr-english`, `learning-domains`, `progress-analytics`). Registro de fuentes verificadas: `references/sources.md`. Principios resumidos: `references/principles.md`.

## Jerarquía de evidencia (de mayor a menor)
1. Revisiones sistemáticas y metaanálisis revisados por pares.
2. Ensayos controlados en psicología cognitiva y educativa.
3. Marcos oficiales (p. ej. CEFR del Consejo de Europa) para escalas y descriptores.
4. Documentación técnica de algoritmos abiertos (p. ej. FSRS) para detalles de implementación, no para afirmaciones de eficacia.
5. Consenso / práctica de campo → solo etiquetado como tal.
Blogs, redes sociales y webs comerciales: **no válidos** como evidencia.

## Cómo responder o redactar
1. Identifica la afirmación concreta (p. ej. "repasar espaciado mejora la retención frente a repasar en bloque").
2. Busca respaldo en `references/sources.md` y cita como `[ID]`.
3. Indica certeza (alta / moderada / baja / opinión) y población/material estudiado (estudiantes, vocabulario, textos…). No extrapoles sin decirlo.
4. Si no hay fuente en el registro y no puedes verificar una nueva: "No tengo una fuente verificada para esto" y marca `TODO(verify)`. **Nunca** completes de memoria una cita, DOI, año o cifra.

## Añadir una fuente nueva
Verifícala (PubMed, editorial, web oficial) y añádela a `references/sources.md` con ID, referencia completa, enlace y qué respalda.

## Reglas para el producto (principios permanentes)
- Consumir contenido no es aprender: la app distingue *expuesto*, *estudiado*, *recuperado* y *consolidado*.
- Recuperación activa primero: el usuario intenta recordar antes de ver la respuesta.
- Ningún valor por defecto (intervalos, nº de conceptos, % de repaso) se presenta como "óptimo" sin fuente; si es una convención del producto, la UI y el `design.md` lo dicen.
- Nada de puntuación global de inteligencia: progreso independiente por dominio y capacidad.
- Todo el núcleo es determinista y local; un LLM nunca es requisito (ver `CLAUDE.md`).
