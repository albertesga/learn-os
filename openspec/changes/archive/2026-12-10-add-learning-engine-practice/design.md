## Context
Depende del registro (`practice_method.interaction`, `assessment_method.criteria_json`, `capability_dimension`). Las tarjetas y su evidencia (Fase 2) son la fuente de material.

## Decisions
1. **Generadores puros** en `domain/exercise.rs`: reciben tarjetas ya cargadas y el método; devuelven `Exercise { methodKey, interaction, prompt, hidden (respuesta/modelo), fields, options, items, timerSeconds, notes }` o `Insufficient { reason }`. Barajado con PRNG propio (xorshift con semilla) para no añadir dependencias.
2. **Parámetros por método** en `practice_method.params_json` (p. ej. `promptField`, `answerField`, `minItems`, `repeatAfterDays`, `fields`). Así un método nuevo reutiliza una clase de interacción sin código.
3. **Corrección**: elección y ordenación se corrigen en Rust; ordenación: acierto si todos los pares adyacentes respetan `sort_key` (empates/solapes válidos), parcial si ≥ la mitad, fallo si no. Rúbricas: acierto si se cumplen todos los criterios, parcial si ≥ la mitad, fallo si menos (convención del producto). Recuperación: autoevaluación acierto/parcial/fallo.
4. **Inmediato vs. demorado** (convención): un intento es demorado si han pasado ≥1 día natural (UTC) desde el intento anterior del mismo método sobre la misma tarjeta o, si no lo hay, desde la creación de la tarjeta. Motivo: [WEBB-2020] muestra que las ganancias inmediatas no equivalen al recuerdo demorado.
5. **Repetición de tareas**: `repeats_attempt_id`; intervalo sugerido `repeatAfterDays = 7` como convención configurable en el registro, mencionando que [LIU-TANG-2025] (escritura L2, tentativo) encontró la semana como intervalo más favorable y que los datos orales de [ABDI-TABARI-2025] están pendientes de verificar.
6. **Tabla** `practice_attempt` (0010): `id, method_id, domain_id, item_id NULL, item_ids_json, seed, exercise_json, response_json, rubric_json, outcome NULL|success|partial|fail, dimension_key, is_delayed, duration_seconds, repeats_attempt_id, occurred_at, created_at`; triggers de no UPDATE/DELETE. Evidencia en `knowledge_evidence` con `origin='review'` en la misma transacción.
7. **IPC**:
   - `generate_exercise({ domainId, methodKey, itemIds?, seed? }) -> ExerciseResult` (`validation` si el método no pertenece al motor del dominio; `notFound`).
   - `reveal_exercise_feedback({ domainId, methodKey, itemIds, seed }) -> Feedback`: regenera el ejercicio y devuelve respuesta/modelo sin guardar nada; la UI solo lo llama tras el intento (para autoevaluación y rúbricas).
   - `submit_practice_attempt(AttemptInput) -> AttemptResult` (valida respuesta según clase, rúbrica según evaluación, duración ≥ 0; regenera el ejercicio desde semilla e ítems y recalcula el resultado en Rust; devuelve feedback e intento anterior si es repetición).
   - `list_practice_attempts({ domainId?, methodKey?, itemId?, limit }) -> AttemptRecord[]`.
   - `get_capability_summary(domainId) -> DimensionSummary[]`.
   - Las observaciones de Humor (método de clase `log`) se guardan con `submit_practice_attempt`, que crea la tarjeta `observation` y el intento en la misma transacción (no hay comando aparte).
   - `list_portfolio(domainId) -> PortfolioEntry[]` (tarjetas de los tipos de portafolio declarados en el motor + producciones de intentos).
   Sin permisos nuevos.
8. **UI** `src/features/practice/`: `PracticeHome` (dominio → métodos del registro con fuerza de evidencia), `ExerciseRunner` con un componente por clase de interacción, `CapabilityPanel` y `Portfolio`. Ninguna rama por `domainId`.

## Supuestos
- Sin grabación de audio: requeriría permisos de micrófono (cambio sensible aparte).
- Listening: el audio es una referencia externa de la tarjeta (Fase 2); el ejercicio pide identificar expresiones y se autoevalúa.
- El portafolio de humor lee tarjetas existentes; no duplica datos.
- No hay programador de repasos: el intento actualiza el último repaso vía evidencia, no el próximo.

## Risks / Trade-offs
- Calidad de ejercicios limitada por los datos de las tarjetas → mensajes claros de "qué falta".
- Rúbricas autoevaluadas → sesgo; se compensa mostrando el modelo de la tarjeta tras el intento.
