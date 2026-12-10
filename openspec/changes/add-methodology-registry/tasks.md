## 1. Datos
- [x] 1.1 Migración 0008 (tablas del registro, índices, triggers de no borrado); test: migra sobre BD con datos de Fases 1–2 y las tablas existen.
- [x] 1.2 Migración 0009: referencias, técnicas, motores (4 + genérico), métodos, plantillas, evaluaciones, dimensiones y tipos de tarjeta nuevos/Toulmin; test: tipos nuevos presentes y tarjetas "Argumento" previas conservan valores.

## 2. Dominio y repositorio
- [x] 2.1 `domain/methodology.rs`: tipos, `EvidenceStrength` y `validate_registry`; tests por regla (método sin referencia, claves duplicadas, tipo de contenido inexistente).
- [x] 2.2 `db/methodology.rs`: carga del registro por dominio (genérico para dominios personalizados) y referencias; tests: registro sembrado válido, métodos de dominio disjuntos, escenarios de la spec (Webb, Ruitenburg/Graham población, Felsman solo metadatos, humor sin risas, sin CEFR automático).

## 3. IPC
- [x] 3.1 Comandos `get_methodology_registry` y `list_evidence_references`, tipos TS/Zod y wrappers `src/lib/ipc/methodology.ts`; tests Rust y Vitest con IPC mockeado.

## 4. UI
- [x] 4.1 Pestaña "Métodos": selector de dominio, núcleo, métodos con fuerza de evidencia, limitaciones, referencias y plantillas, todo desde datos; tests de componente (incluido dominio personalizado con motor genérico).

## 5. Verificación
- [ ] 5.1 `scripts/verify.sh` en verde, `openspec validate --strict`, `spec-verifier` y `learning-evidence-reviewer`.
