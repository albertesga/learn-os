---
name: exercise-library
description: Catálogo de ejercicios de LEARN OS. Úsala al diseñar o modificar el modelo de datos de ejercicios, al añadir, revisar o traducir ejercicios, al clasificar por patrón de movimiento, grupo muscular, equipamiento o nivel, al redactar instrucciones técnicas y precauciones, al asignar valores MET, o al implementar búsqueda, filtros y sustituciones de ejercicios ("añade el press militar", "busca alternativas a la sentadilla sin barra").
---

# exercise-library

Define **qué es un ejercicio** en LEARN OS y cómo se redacta su contenido. Esquema y vocabularios: `references/schema.md`. Ejemplo completo: `references/example-entry.json`.

## Modelo (resumen)
`id` (slug inglés estable, nunca cambia) · `name` {es, en} · `movementPattern` (vocabulario cerrado) · `primaryMuscles` / `secondaryMuscles` (vocabulario cerrado) · `equipment[]` · `mechanics` (compound | isolation) · `laterality` (bilateral | unilateral) · `level` (beginner | intermediate | advanced) · `loadType` (external | bodyweight | assisted | time) · `metrics` permitidas (reps, loadKg, durationS, distanceM, rpe, rir) · `instructions` {es, en} · `cues[]` · `commonErrors[]` · `contraindicationNotes` · `met` {value, compendiumCode} opcional · `sources[]` (IDs del registro de `fitness-science`).

## Reglas de contenido
1. **Vocabularios cerrados**: patrón, músculos y equipamiento solo de `references/schema.md`. Si falta un valor, propón añadirlo (cambio de esquema → gate REVIEW de `spec-autopilot`), no lo inventes en un ejercicio.
2. **Músculos primarios** = los que la literatura y [NSCA-ESS-5] describen como motores principales; si dudas, pon menos músculos, no más.
3. **Instrucciones**: pasos numerados, neutros, sin promesas ("quema grasa", "tonifica") ni afirmaciones terapéuticas.
4. **Precauciones**: generales ("detén el ejercicio si aparece dolor agudo") y derivación a profesional; nada de diagnósticos ni "apto para hernias".
5. **MET**: solo valores del Compendium 2024 [COMPENDIUM-2024] con su código de actividad; si no hay un código aplicable, deja `met` vacío.
6. **Sustituciones**: mismo `movementPattern` y al menos un `primaryMuscle` común; filtra por equipamiento disponible y nivel ≤ el del usuario.
7. `id` y vocabularios en inglés; textos visibles en es + en.

## Anti-alucinación
- No atribuyas porcentajes de activación EMG ni "el mejor ejercicio para X" sin fuente del registro.
- No inventes códigos del Compendium ni valores MET.
- No dupliques ejercicios: busca por `id` y por nombre normalizado antes de crear uno.

## Ejemplos
- "Añade el hip thrust con barra" → patrón `hinge`, primarios `glutes`, secundarios `hamstrings`, equipo `barbell`,`bench`, compound, bilateral, sin MET específico → `met: null`.
- "Alternativas a la sentadilla con barra sin barra" → mismo patrón `squat`, primarios comunes `quadriceps`/`glutes`, equipo ∈ {dumbbell, bodyweight, kettlebell} → goblet squat, sentadilla con kettlebell al frente, sentadilla con peso corporal. (El split squat búlgaro es patrón `lunge`: no entra por la regla 6.)

## Compatibilidad
`training-programming` referencia ejercicios por `id`; `performance-analytics` agrega por `primaryMuscles` y `movementPattern`. Cambiar un vocabulario afecta a ambas: dilo en la spec.
