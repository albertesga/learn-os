---
name: cefr-english
description: Dominio Inglés de LEARN OS y uso del CEFR (A1–C2). Úsala al modelar o mostrar niveles de inglés, perfiles por subdestreza (vocabulario, listening, speaking, pronunciación, gramática, expresiones, fluidez, inglés profesional y social), al redactar textos sobre niveles, al diseñar contenido de vocabulario, phrasal verbs, collocations, idioms o errores comunes, o al comparar nivel actual y objetivo.
---

# cefr-english

Fuente: `[CEFR-CV-2020]` en `.claude/skills/learning-science/references/sources.md`.

## Reglas
- Escala ordenada: `A1 < A2 < B1 < B2 < C1 < C2`. Guardar como texto de esa enumeración; comparar por índice.
- El CEFR es un **marco de referencia, no un diagnóstico**. La app habla de "nivel estimado" o "autoevaluación"; nunca certifica nivel.
- Los niveles pueden ser **desiguales por destreza**: guardar nivel global opcional y nivel por subdestreza opcional por separado.
- No inventes ni parafrasees descriptores "oficiales" de memoria. Si la UI necesita descriptores, cítalos del Companion Volume con página o márcalos `TODO(verify)`.
- Objetivo inferior al nivel actual: avisar, no bloquear.

## Subdestrezas del perfil (claves estables)
`vocabulary`, `listening`, `speaking`, `pronunciation`, `grammar`, `natural_expressions`, `fluency`, `professional_english`, `social_english`. Se almacenan como opciones del dominio `english` (ver `learning-domains`), no como columnas.

## Tipos de conocimiento del dominio
Vocabulario, expresiones e idioms, phrasal verbs, collocations, gramática, pronunciación, comprensión oral y lectora, speaking, storytelling, errores comunes. Cada ítem conserva origen, fecha, fuentes, ejemplos, repasos y aplicaciones.
