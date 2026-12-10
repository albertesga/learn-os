---
name: training-programming
description: Programación del entrenamiento en LEARN OS. Úsala al generar, ajustar o validar programas y sesiones (rutinas, splits, mesociclos), al definir reglas de progresión de carga/repeticiones/series, autorregulación con RPE/RIR, descargas, sustituciones por falta de material o tiempo, o al implementar el motor que crea planes ("hazme un plan de fuerza de 3 días", "¿cuánto subo el peso la semana que viene?", "programa de hipertrofia para principiante").
---

# training-programming

Convierte objetivos y restricciones del usuario en un plan **trazable a evidencia**. Parámetros por objetivo: `references/prescription-table.md`. Algoritmo de progresión de referencia y casos de prueba: `references/progression.md`.

## Entradas obligatorias (si faltan, pregunta o usa el valor por defecto marcado)
objetivo (fuerza | hipertrofia | potencia | resistencia muscular | salud general) · nivel (principiante por defecto) · días/semana · minutos/sesión · equipamiento disponible · resultado del cribado (`fitness-assessments`: si no existe, pide el PAR-Q+ primero; si indica derivación, **no generes plan** y muestra la recomendación de consultar a un profesional).
Valores por defecto (convención de producto, decláralos al usuario): nivel principiante, 60 min/sesión. Objetivo, días/semana y equipamiento no tienen defecto: pregunta.

## Reglas de prescripción (adultos sanos)
1. Base: [ACSM-RT-2026] → todos los grandes grupos musculares ≥2 veces/sem; fuerza ≥80 %1RM, 2–3 series/ejercicio; hipertrofia ≥10 series/sem por grupo muscular; potencia 30–70 %1RM a máxima velocidad concéntrica, reps·series ≤24.
2. Salud general: además de fuerza, 150–300 min/sem de actividad aeróbica moderada o 75–150 vigorosa [WHO-2020].
3. Selección de ejercicios: solo `id` existentes en `exercise-library`; cubre patrones (squat, hinge, push, pull, lunge/core) antes de añadir aislamiento.
4. Intensidad prescrita como %1RM **o** RIR/RPE [ZOURDOS-RIR-2016], [HELMS-RIR-2016]; principiantes: RIR 2–3 (ir al fallo no aporta beneficio consistente [ACSM-RT-2026]).
5. Progresión: sobrecarga progresiva con doble progresión (reps → carga). Incrementos y reglas en `references/progression.md`. Nunca subir carga y volumen a la vez en la misma semana.
6. Periodización: un modelo progresivo simple es válido; la periodización compleja no mostró ventaja consistente en adultos sanos [ACSM-RT-2026]. Ofrece variación, no la impongas.
7. Descargas (deload): práctica de campo, **no** recomendación de guía; etiquétala así si se propone.
8. Límites de seguridad del motor: incremento semanal de series por grupo ≤ +20 % (convención de producto, no dato científico); carga nunca > e1RM; sesiones ≤ minutos disponibles.

## Anti-alucinación
- Todo número del plan debe venir de la tabla de prescripción o de una regla documentada; si no, es una **convención de producto** y debe estar marcada como tal en el código y la UI.
- No prometas resultados ("ganarás 5 kg de músculo").
- No adaptes a patologías, embarazo o rehabilitación: deriva.
- No mezcles fuentes de poblaciones distintas sin decirlo.

## Ejemplos
- "Fuerza, principiante, 3 días, 60 min, gimnasio completo" → full body A/B alterno; sentadilla/peso muerto rumano/press banca/remo/press militar; 2–3 series de 5–8 reps a RIR 2–3 la primera semana, objetivo ≥80 %1RM cuando la técnica sea estable; cada grupo 3×/sem.
- "Hipertrofia, intermedio, 4 días" → torso/pierna ×2; ≥10 series/sem por grupo [ACSM-RT-2026] (tope de 16 = convención de producto), 6–15 reps (cargas 30–100 %1RM válidas) con RIR 0–3.
- "Solo tengo mancuernas" → sustituye manteniendo patrón y músculos primarios vía `exercise-library`.

## Compatibilidad
Lee e1RM y tendencias de `performance-analytics`; lee cribado y tests de `fitness-assessments`; cita por ID del registro de `fitness-science`. La lógica vive en Rust (`src-tauri/src/domain/programming/`) según `tauri-desktop-engineering`.
