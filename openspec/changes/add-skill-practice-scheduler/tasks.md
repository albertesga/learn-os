## 1. Datos y dominio
- [ ] 1.1 Migración 0023 (catálogo + semilla, planes, historial, log, ajustes, triggers); tests de migración e inmutabilidad.
- [ ] 1.2 `domain/skill_schedule.rs` (intervalo base, factores, escalera, sugerencias, límite diario); tests por escenario.

## 2. Backend e IPC
- [ ] 2.1 `db/skill_practice.rs` y enlace desde `db/practice.rs` (intentos de Focus incluidos); narraciones repetidas; tests Rust.
- [ ] 2.2 Comandos IPC y wrappers TS con Zod; tests Vitest.

## 3. UI
- [ ] 3.1 Sección Habilidades en Repaso: pendientes con motivo, aplazados, iniciar práctica (método y rúbrica de la Fase 3); tests de componente.
- [ ] 3.2 Planes: crear/editar/pausar, historial, sugerencias de dificultad, preguntas de producción; tests de componente.

## 4. Verificación
- [ ] 4.1 `scripts/verify.sh`, `openspec validate --all --strict`, `spec-verifier` y `learning-evidence-reviewer` de la Fase 8; archivar los 3 cambios.
