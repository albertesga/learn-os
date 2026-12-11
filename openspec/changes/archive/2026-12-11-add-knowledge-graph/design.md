## Librería de visualización
Se elige **Cytoscape.js 3.35.1** (MIT; publicada el 2026-12-09, mantenimiento activo). Motivos: grafo como estructura de datos propia (vecindades, filtros, selección, BFS integrados), layout `cose` incluido en el núcleo (sin dependencias extra), renderizado en canvas, sin dependencias de runtime, funciona en WKWebView, empaquetable con Vite (sin red). Verificado en el tarball: 0 usos de `eval`/`new Function` (compatible con CSP sin `unsafe-eval`).
Alternativas descartadas: `@xyflow/react` (orientado a editores de diagramas/nodos con layout manual, no a grafos de red con layout de fuerza), `sigma`+`graphology` (muy rápido en WebGL pero exige dos librerías y más trabajo de interacción; sobredimensionado para ≤300 nodos), `react-force-graph-2d` (más sencillo, pero menos control sobre filtros/vecindad y depende de `force-graph`/`react-kapsule`). `cytoscape-fcose` se descarta: 8 MB y no hace falta con `cose`.
Estilos de Cytoscape mediante su API de estilo (canvas), no CSS inline: la CSP `style-src 'self'` no cambia. TODO(verify): comprobar en macOS (WKWebView) el rendimiento con ~300 nodos.

## Modelo
- Nodo = (`kind`, `id`) con `kind ∈ {card, topic, source}`. Los tipos "persona, acontecimiento, concepto, expresión, técnica" son `knowledge_card_type` ya existentes.
- `graph_link(id, from_kind, from_id, to_kind, to_id, relation_type, explanation, created_at, updated_at, removed_at)` con CHECK de `relation_type`, índice único parcial (`removed_at IS NULL`) sobre (from, to, type); las simétricas se guardan normalizadas (from < to por (kind,id)) en Rust. Sin DELETE (trigger).
- `graph_link_history(id, link_id, relation_type, from/to, explanation, change_kind, created_at)` inmutable; una fila por creación, edición y quitado.
- **Derivadas**, calculadas en consulta (no se almacenan): `knowledge_relation` (no quitada) → `related_to`; `knowledge_item_topic` → `part_of` (tarjeta→tema); `knowledge_item_source` (no quitada) → `derived_from` (tarjeta→fuente). Cada arista lleva `origin: manual|derived` y `origin_label`.
- "Entre dominios": cada nodo tiene un conjunto de dominios (tarjeta = su dominio; tema = su dominio si lo tiene; fuente = dominios de las tarjetas que la citan). Una relación es entre dominios si ambos conjuntos son no vacíos y disjuntos. Un nodo sin dominios es transversal y nunca la marca.
- Solo se dibujan nodos con al menos una relación visible (más el nodo central y, opcionalmente, tarjetas aisladas).
- Vecindad: BFS en Rust (`domain/graph.rs`) sobre las aristas filtradas; el front no recalcula.

## Comandos IPC
`get_graph(filter)` → `{nodes, edges, truncated}`; `create_graph_link(input)`; `update_graph_link(id, input)`; `remove_graph_link(id)`; `graph_link_history(id)`. Errores `validation` (auto-relación, tipo, duplicado, nodo inexistente o archivado), `not_found`. Sin permisos nuevos.

## Supuestos
- Dirección: se muestra origen→destino con el verbo del tipo ("A influido por B").
- Límite de 300 nodos y 3 saltos máximos son convenciones configurables.
- Nodos archivados no se muestran; sus relaciones se conservan.

## Riesgos
Rendimiento del canvas en WKWebView; mitigado por límite de nodos y vista de lista. jsdom no tiene canvas: la capa de Cytoscape se aísla en un componente fino (`GraphCanvas`) y se prueba la lógica (filtros, vecindad, datos) sin canvas.
