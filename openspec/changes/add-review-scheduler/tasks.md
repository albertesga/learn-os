## 1. Datos y dominio
- [ ] 1.1 Añadir `fsrs = "=7.0.0"`; `domain/review.rs` (programación FSRS-6, redondeo, reaprendizaje, tope, replay con anulaciones); tests con valores de la librería y reconstrucción.
- [ ] 1.2 Migración 0022 (tablas, prioridad, triggers de inmutabilidad, políticas por defecto); tests de migración e inmutabilidad.
- [ ] 1.3 `domain/review_queue.rs` (prioridad, atraso, límites de número y tiempo, nuevas pausadas, aplazados con motivo, días para ponerse al día, ventanas); tests por escenario.
- [ ] 1.4 `domain/consolidation.rs`: política por tipo, hitos por estado de conocimiento, mapeo valoración→evidencia; tests (recordar ≠ aplicar, expresión sin forma).

## 2. Backend e IPC
- [ ] 2.1 `db/review.rs`: `record_review` transaccional (log, schedule, evidencia, `next_review_at`, regresión de Consolidado), `void_review`, posponer, fecha manual; tests Rust.
- [ ] 2.2 Cola diaria y ajustes; integración con la cola de Focus; tests Rust.
- [ ] 2.3 Comandos IPC y wrappers TS con Zod; tests Vitest.

## 3. UI
- [ ] 3.1 Pantalla Repaso: cola de hoy, sesión (intento → respuesta → 1–4, detalle opcional), corregir último; tests de componente.
- [ ] 3.2 Aplazados con explicación, posponer, ajustes de carga y políticas; tests de componente.
- [ ] 3.3 Tarjeta: memoria por pregunta e historial; prioridad; fecha "repasar en esta fecha"; Focus usa la cola; tests de componente.

## 4. Verificación
- [ ] 4.1 `scripts/verify.sh`, `openspec validate --strict`, `spec-verifier` y `learning-evidence-reviewer`.
