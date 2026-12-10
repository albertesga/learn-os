## 1. Datos
- [ ] 1.1 Migración 0021: `retrieval_prompt_template` (+ semilla), `retrieval_prompt`, CHECKs, triggers sin borrado y migración de `knowledge_question`; tests de migración, CHECK de programador e inmutabilidad.

## 2. Dominio
- [ ] 2.1 `domain/retrieval_prompt.rs`: estados, tipos, `scheduler_allowed`, plantillas → borradores, huecos y distractores deterministas; tests por escenario (cuatro preguntas, huecos solo con ejemplo, dominio personalizado, sin distractores).

## 3. Backend e IPC
- [ ] 3.1 `db/retrieval_prompts.rs`: generación idempotente al crear/editar tarjeta, respeto de `user_edited`, `needs_review`; CRUD y archivado; tests Rust.
- [ ] 3.2 Comandos IPC y wrappers TS con Zod; tests Vitest de wrappers.

## 4. UI
- [ ] 4.1 Sección "Preguntas" de la tarjeta agrupada por estado de conocimiento (crear, editar, archivar, programador con regla); tests de componente.
- [ ] 4.2 Componentes de interacción por tipo (recuerdo, huecos, opción múltiple, cronología, argumento, explicación/comparación, creación de ejemplos) reutilizables por el repaso; tests de componente.

## 5. Verificación
- [ ] 5.1 `scripts/verify.sh`, `openspec validate --strict`; `learning-evidence-reviewer` sobre plantillas y textos.
