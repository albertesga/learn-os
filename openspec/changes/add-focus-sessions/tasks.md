## 1. Datos
- [x] 1.1 Migración 0015 (sesiones, etapas, eventos, enlaces de intentos e ítems; triggers de inmutabilidad; índice de una sola sesión abierta); tests: inserciones válidas, UPDATE/DELETE de sesión cerrada y de eventos rechazados, segunda sesión abierta rechazada.
- [x] 1.2 Migración 0014 (etapas con pesos, mapa etapa→método, método `en_grammar_practice` y su rúbrica) + validación del registro en Rust; tests: registro válido, recuperación solo con métodos de recuperación/elección/ordenación.

## 2. Dominio
- [x] 2.1 `domain/focus.rs`: validación de duración/etapas/origen, reparto de minutos, tiempo dedicado desde eventos, recuperación tras cierre, estados de etapa; tests por escenario (pausa 10+3, cierre de la app, reparto que suma).
- [x] 2.2 `domain/focus.rs`: plan diario y resumen (nuevos, repasos, tareas, aprendizaje demostrado separado del tiempo); tests.
- [x] 2.3 `exercise::generate` con ámbito (solo tarjetas principales; distractores del dominio); tests.

## 3. Repositorio e IPC
- [x] 3.1 `db/focus.rs`: setup, cola de repaso, ámbito por origen (tema con subtemas), inicio, eventos, notas, ítems, cierre, detalle e historial; tests.
- [x] 3.2 `db/practice.rs`: `focusSessionId` en generar e intento (enlace en la misma transacción, sesión no abierta rechazada); comandos IPC en `commands/focus.rs` y `lib.rs`; tests.
- [x] 3.3 `src/lib/ipc/focus.ts` (Zod) y cambios en `practice.ts`; fake backend de tests; tests Vitest.

## 4. UI
- [x] 4.1 `FocusHome`: plan diario, reanudar, formulario de inicio (origen, duración, etapas, métodos, minutos), historial; sección en el shell y botón en la ficha; tests de componente.
- [x] 4.2 `FocusSessionView`: modo sin distracciones, temporizadores, progreso, pausa/reanudar, notas, etapas con `ExerciseRunner`, Input con `CardEditor` y Reflexión; tests de componente.
- [x] 4.3 `FocusSummary` con tiempo dedicado frente a aprendizaje demostrado; tests.

## 5. Verificación
- [ ] 5.1 `scripts/verify.sh`, `openspec validate --strict`, `spec-verifier` y `learning-evidence-reviewer`.
