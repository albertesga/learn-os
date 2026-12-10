## 1. Datos y dominio
- [ ] 1.1 Migración 0024 (tablas, CHECK, triggers de inmutabilidad/no borrado); tests de migración e inmutabilidad.
- [ ] 1.2 `domain/goals.rs`: validación, medición, ritmo necesario, hitos automáticos; tests por escenario.

## 2. Backend e IPC
- [ ] 2.1 `db/goals.rs`: CRUD con historial, vínculos, checks y consultas de medición; tests Rust.
- [ ] 2.2 Comandos IPC y wrappers TS con Zod; tests Vitest.

## 3. UI
- [ ] 3.1 Pantalla Metas: lista por dominio, detalle con progreso explicado, hitos y checks; tests de componente.
- [ ] 3.2 Formulario con plantillas, vínculos a tarjetas/habilidades y estados; tests de componente.

## 4. Verificación
- [ ] 4.1 `scripts/verify.sh`, `openspec validate --all --strict`.
