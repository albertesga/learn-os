---
name: fitness-assessments
description: Evaluaciones de condición física en LEARN OS. Úsala al implementar o revisar el cribado previo (PAR-Q+ / algoritmo ACSM), tests de fuerza (1RM directo o estimado con Epley/Brzycki), tests cardiorrespiratorios de campo (Cooper 12 min, Rockport 1 milla), frecuencia cardiaca máxima estimada, composición corporal por pliegues (Jackson-Pollock + Siri) o al interpretar y comparar resultados de tests ("calcula mi 1RM", "estima mi VO2max", "¿estoy listo para entrenar?").
---

# fitness-assessments

Protocolos y ecuaciones **exactas con su fuente**: `references/formulas.md`. Cribado: `references/screening.md`.

## Flujo
1. **Cribado primero** (PAR-Q+ [PARQ-2011] y lógica de [ACSM-SCREEN-2015]). Si cualquier respuesta indica riesgo → mensaje de derivación a profesional sanitario y **bloqueo** de tests máximos y de generación de planes intensos. Nunca interpretes síntomas.
2. Elegir test según objetivo, equipo y nivel. Principiantes: preferir estimaciones submáximas (e1RM con ≤10 reps, Rockport) antes que 1RM directo o Cooper.
3. Calcular con la ecuación documentada, mostrando unidades, fuente y **limitaciones** (población de validación, error de estimación).
4. Guardar el resultado con: protocolo, ecuación, versión del cálculo, fecha UTC, condiciones (p. ej. superficie, calentamiento).
5. Comparar con tests previos solo si es el **mismo protocolo** (ver `performance-analytics` para cambio mínimo relevante).

## Reglas
- Ecuaciones en Rust (`domain/assessments/`) como funciones puras con tests que reproducen ejemplos numéricos de `references/formulas.md`.
- Rango de validez: Epley/Brzycki solo con 1–10 reps; fuera de rango → no calcular (error de validación), no extrapolar.
- Mostrar estimaciones como estimaciones ("e1RM ≈"), con decimales razonables (1RM a 0,5 kg; VO2max a 0,1).
- No usar tablas normativas (percentiles por edad/sexo) salvo que se añadan con fuente verificada al registro; ACSM GETP 12 [ACSM-GETP-12] es la fuente prevista (TODO(verify) de las tablas concretas antes de implementarlas).

## Anti-alucinación
- No modifiques coeficientes de memoria: cópialos de `references/formulas.md`. Si una ecuación no está ahí, no la implementes sin añadirla con fuente verificada.
- No conviertas resultados en diagnósticos de salud ("riesgo cardiovascular alto").
- Distingue sexo biológico en ecuaciones que lo requieren y explica por qué se pide; si el usuario no lo indica, no calcules esa ecuación.

## Ejemplos
- "Hice 100 kg × 5 en sentadilla" → Epley: 100 × (1 + 5/30) = 116,67 → e1RM ≈ 116,5 kg; Brzycki: 100 × 36/(37 − 5) = 112,5 kg. Mostrar ambos, redondeados a 0,5 kg, como estimaciones.
- "Corrí 2400 m en el test de Cooper" → VO2max ≈ (2400 − 504,9)/44,73 = 42,4 ml·kg⁻¹·min⁻¹.
- "Tengo 40 años, ¿FC máx?" → Tanaka: 208 − 0,7 × 40 = 180 lpm (estimación poblacional; error individual amplio).
- PAR-Q+ con "sí" a dolor torácico → no calcular nada, mostrar derivación.

## Compatibilidad
Produce entradas para `training-programming` (1RM/e1RM, aptitud) y series temporales para `performance-analytics`. Fuentes por ID de `fitness-science`.
