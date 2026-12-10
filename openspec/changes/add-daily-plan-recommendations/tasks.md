## 1. Datos y dominio
- [ ] 1.1 Migración 0027 (`recommendation_feedback`, triggers); test de migración e inmutabilidad.
- [ ] 1.2 `domain/daily_plan.rs`: presupuesto, reparto, bloques, motivos, descanso, formato; tests por escenario (determinismo, tope de repaso, semanal, sin backlog).
- [ ] 1.3 `domain/recommendations.rs`: siete reglas, huellas, orden y límite; tests por escenario.

## 2. Backend e IPC
- [ ] 2.1 `db/planning.rs`: instantánea de datos (repaso, habilidades, metas, calendario, grafo, tarjetas) y aceptación de bloques; tests Rust.
- [ ] 2.2 Comandos IPC y wrappers TS con Zod; tests Vitest.

## 3. UI
- [ ] 3.1 Pestaña Hoy en Plan: bloques con motivos visibles, aceptar/ajustar/ignorar, plan ligero en descanso; tests de componente.
- [ ] 3.2 Recomendaciones: lista con regla y datos, acción, descartar/posponer; tests de componente.

## 4. Verificación
- [ ] 4.1 `scripts/verify.sh`, `openspec validate --all --strict`, `learning-evidence-reviewer`.
