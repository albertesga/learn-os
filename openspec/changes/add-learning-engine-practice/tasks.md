## 1. Datos
- [x] 1.1 Migración 0010 `practice_attempt` con triggers de inmutabilidad (los `params_json` de métodos ya se crearon en 0008); tests: inserción válida, UPDATE/DELETE rechazados.

## 2. Dominio
- [x] 2.1 `domain/exercise.rs`: recuperación, cloze, elección y ordenación (PRNG con semilla, datos insuficientes, fechas disputadas/empates); tests por escenario.
- [x] 2.2 `domain/exercise.rs`: estructuradas, respuesta múltiple, orales, registro; reglas de resultado por rúbrica, inmediato/demorado y repetición; tests.

## 3. Repositorio e IPC
- [x] 3.1 `db/practice.rs`: generar, guardar intento + evidencia, listar, resumen por capacidad, observación y portafolio; tests (incl. significado vs. forma separados y sin CEFR).
- [ ] 3.2 Comandos IPC, tipos TS/Zod y `src/lib/ipc/practice.ts`; tests Rust y Vitest.

## 4. UI
- [ ] 4.1 `PracticeHome` + `ExerciseRunner` con componentes por clase de interacción (respuesta oculta hasta intentar); tests de componente.
- [ ] 4.2 Panel de capacidades y portafolio de Humor; tests de componente.

## 5. Verificación
- [ ] 5.1 `scripts/verify.sh`, `openspec validate --strict`, `spec-verifier` y `learning-evidence-reviewer`.
