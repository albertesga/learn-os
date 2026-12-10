## 1. Datos
- [x] 1.1 Migración 0006 (temas, colecciones, FTS5) y reconstrucción del índice; tests: migra con tarjetas existentes y las indexa.

## 2. Repositorio
- [x] 2.1 `db/knowledge_organization.rs`: temas (anidación, ciclos, duplicados), colecciones (orden, multi-pertenencia), etiquetas (renombrar, fusionar), favoritos y recientes; tests por escenario.
- [x] 2.2 `db/knowledge_search.rs`: indexado en transacción, escape de consulta, ranking, fragmentos, filtros, orden y paginación; tests por escenario (acentos, ejemplo, caracteres especiales, filtros combinados, vencidos).

## 3. IPC
- [x] 3.1 Comandos IPC + tipos TS/Zod + wrappers; tests Rust y Vitest.

## 4. UI
- [x] 4.1 Búsqueda y panel de filtros con resultados resaltados; tests de componente.
- [x] 4.2 Árbol de temas y colecciones, gestión de etiquetas, favoritos y recientes; asignación desde el editor; tests de componente.

## 5. Verificación
- [x] 5.1 `scripts/verify.sh` en verde y `spec-verifier`; prueba manual documentada en el PR.
