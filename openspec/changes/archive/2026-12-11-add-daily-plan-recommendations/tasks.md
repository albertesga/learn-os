## 1. Datos y dominio
- [x] 1.1 Migración 0027 (`recommendation_feedback`, triggers); test de migración e inmutabilidad.
- [x] 1.2 `domain/daily_plan.rs`: presupuesto, reparto, bloques, motivos, descanso, formato; tests por escenario (determinismo, tope de repaso, semanal, sin backlog).
- [x] 1.3 `domain/recommendations.rs`: siete reglas, huellas, orden y límite; tests por escenario.

## 2. Backend e IPC
- [x] 2.1 `db/planning.rs`: instantánea de datos (repaso, habilidades, metas, calendario, grafo, tarjetas) y aceptación de bloques; tests Rust.
- [x] 2.2 Comandos IPC y wrappers TS con Zod; tests Vitest.

## 3. UI
- [x] 3.1 Pestaña Hoy en Plan: bloques con motivos visibles, aceptar/ajustar/ignorar, plan ligero en descanso; tests de componente.
- [x] 3.2 Recomendaciones: lista con regla y datos, acción, descartar/posponer; tests de componente.

## 4. Verificación
- [x] 4.1 `scripts/verify.sh`, `openspec validate --all --strict`, `learning-evidence-reviewer`.
