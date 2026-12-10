---
name: fitness-science
description: Base científica y política de evidencia de LEARN OS. Úsala cuando haya que justificar, redactar o revisar cualquier afirmación sobre entrenamiento, fisiología del ejercicio, fuerza, hipertrofia, resistencia cardiovascular, recuperación o salud; al escribir textos educativos de la app; al elegir valores por defecto con base científica; o cuando el usuario pregunte "¿qué dice la evidencia sobre…?". Define qué fuentes son válidas (ACSM, NSCA, OMS, revisiones revisadas por pares) y cómo citarlas sin inventar.
---

# fitness-science

Esta skill es la **fuente de verdad de evidencia** para las demás skills de dominio (`exercise-library`, `training-programming`, `fitness-assessments`, `performance-analytics`). Bibliografía verificada: `references/sources.md`. Principios resumidos: `references/principles.md`.

## Jerarquía de evidencia (de mayor a menor)
1. Position stands / guías de organismos: ACSM, NSCA, OMS, Physical Activity Guidelines (EE. UU.).
2. Revisiones sistemáticas y metaanálisis revisados por pares (y overviews de revisiones).
3. Ensayos controlados aleatorizados.
4. Estudios observacionales y libros de texto de referencia (NSCA *Essentials*, ACSM *GETP*).
5. Consenso de expertos / práctica de campo → solo etiquetado como tal.
Blogs, redes sociales, webs comerciales y "estudios" sin revista revisada por pares: **no válidos**.

## Cómo responder o redactar
1. Identifica la afirmación concreta (p. ej. "10+ series/semana por músculo para hipertrofia").
2. Busca respaldo en `references/sources.md`. Cita como `[ID]` (p. ej. `[ACSM-RT-2026]`) y en texto largo con autor-año.
3. Indica el **nivel de certeza** (alta / moderada / baja / opinión de expertos) y la población estudiada (adultos sanos, mayores, atletas…).
4. Si la evidencia es mixta, dilo y presenta ambas posturas con sus fuentes.
5. Si no hay fuente en el registro y no puedes verificar una nueva, responde: "No tengo una fuente verificada para esto" y marca `TODO(verify)`. **Nunca** completes con memoria una cita, DOI, año, volumen o cifra.

## Añadir una fuente nueva
Solo si puedes abrirla (PubMed, DOI, web del organismo). Añádela a `references/sources.md` con ID, cita completa, enlace, fecha de verificación y qué afirmación respalda. Sin enlace verificable → no entra.

## Reglas anti-alucinación
- No inventes autores, títulos, revistas, años, DOIs, tamaños de efecto ni porcentajes.
- No extrapoles de una población a otra (p. ej. datos de atletas a principiantes mayores) sin decirlo.
- No conviertas correlación en causalidad ni "puede ayudar" en "garantiza".
- Distingue recomendación de guía vs. resultado de un estudio aislado.
- Nada de afirmaciones médicas: LEARN OS no diagnostica ni trata; ante síntomas, embarazo, enfermedad cardiovascular/metabólica/renal o lesiones, derivar a profesional (cribado en `fitness-assessments`).
- Unidades SI y definiciones explícitas (1RM, RPE, RIR, MET, VO2max en ml·kg⁻¹·min⁻¹).

## Ejemplos
- Pregunta: "¿Cuántas series semanales para ganar músculo?" → "La posición del ACSM de 2026 encontró que ≥10 series/semana por grupo muscular favorecen la hipertrofia, con relación dosis-respuesta [ACSM-RT-2026]; coincide con el metaanálisis de Schoenfeld et al. 2017 [SCHOENFELD-VOL-2017]. Certeza: moderada-alta en adultos sanos."
- Pregunta: "¿Entrenar al fallo es mejor?" → "En adultos sanos, entrenar hasta el fallo muscular momentáneo no cambió de forma consistente los resultados [ACSM-RT-2026]."
- Pregunta sin respaldo en el registro ("¿El suplemento X acelera la recuperación?") → "No tengo una fuente verificada en el registro del proyecto; no puedo afirmarlo. TODO(verify)."

## Compatibilidad
Las demás skills de dominio citan por ID de este registro. Si una skill necesita una fuente nueva, se añade aquí (un único registro, sin duplicados).
