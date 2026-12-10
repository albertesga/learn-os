## 1. Datos
- [x] 1.1 Migración 0004 (tablas, índices y triggers de inmutabilidad/no borrado); tests: migra con datos de la Fase 1; DELETE de tarjeta/versión/evidencia/aplicación/fuente y UPDATE de registros inmutables fallan.
- [x] 1.2 Migración 0005 (tipos de tarjeta de Inglés, Historia, Retórica, Humor y genéricos); test: todos los tipos y campos del enunciado presentes y `fields_json` válido.

## 2. Reglas de dominio
- [x] 2.1 `domain/knowledge.rs` y `domain/historical_date.rs`: validación de tarjeta, campos según tipo (incl. retirados), fecha histórica (a.C., rangos, certeza) y tipos personalizados; tests por escenario.
- [x] 2.2 `domain/knowledge_status.rs`: evaluación de estados por evidencia, motivo al bajar y retroceso automático; tests de cada escenario de estados.

## 3. Repositorio e IPC
- [x] 3.1 `db/knowledge.rs`: crear/editar con versión en transacción, conflicto, archivar, versiones y restaurar; tests (incl. persistencia reabriendo la BD).
- [x] 3.2 `db/knowledge.rs`: fuentes y citas, ejemplos, preguntas, etiquetas, relaciones, evidencias, aplicaciones, historial de estados y tipos personalizados; tests.
- [x] 3.3 Comandos IPC + `AppError::Conflict` + tipos TS/Zod + wrappers `src/lib/ipc/knowledge.ts`; tests Rust y Vitest con IPC mockeado.

## 4. UI
- [x] 4.1 Navegación Biblioteca/Perfil, lista de tarjetas y editor con campos dinámicos por tipo (incl. fecha histórica) y editor de tipos personalizados; tests de componente.
- [x] 4.2 Ficha: procedencia, ejemplos/preguntas, registro de evidencia y aplicaciones, selector de estado con evidencia faltante, historial de versiones y estados con restaurar; tests de componente.

## 5. Verificación
- [x] 5.1 `scripts/verify.sh` en verde, `spec-verifier` y `learning-evidence-reviewer`; prueba manual en `pnpm tauri dev` documentada en el PR.
