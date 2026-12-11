## 1. Datos y dominio
- [x] 1.1 Migración 0025 (`graph_link`, historial, índices, triggers); tests de migración, unicidad e inmutabilidad.
- [x] 1.2 `domain/graph.rs`: normalización de simétricas, validación, "entre dominios", filtros y vecindad BFS; tests por escenario.

## 2. Backend e IPC
- [x] 2.1 `db/graph.rs`: CRUD con historial y consulta de aristas derivadas (marcadas); tests Rust (incluye "no se inventa").
- [x] 2.2 Comandos IPC y wrappers TS con Zod; tests Vitest.

## 3. UI
- [x] 3.1 Dependencia `cytoscape`, componente `GraphCanvas` (zoom, arrastre, selección, estilos por dominio/tipo con forma); mocks de test.
- [x] 3.2 Pantalla Grafo: filtros, vecindad, vista de lista, panel de detalle; tests de componente.
- [x] 3.3 Crear/editar/quitar relaciones (grafo y detalle de tarjeta) con explicación e historial; tests de componente.

## 4. Verificación
- [x] 4.1 `scripts/verify.sh`, `openspec validate --all --strict`, `tauri-security-auditor` (nueva dependencia de front).
