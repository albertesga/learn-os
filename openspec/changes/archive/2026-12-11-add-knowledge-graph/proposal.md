## Why
Las tarjetas ya tienen un tipo (persona, acontecimiento, concepto, expresión, técnica…), temas, fuentes y una relación simple "relacionada" (Fase 2). Falta ver y editar cómo se conectan, incluso entre dominios (un documental de Roma conecta historia, retórica política, vocabulario inglés y estoicismo), sin inventar conexiones.

## What Changes
- **Relaciones tipadas manuales** (`graph_link`) entre nodos: tarjeta, tema o fuente. Los 10 tipos: relacionado con, parte de, influido por, ejemplo de, opuesto a, ocurrió antes que, causado por, derivado de, usado en, asociado con.
- **Explicación opcional** por relación, con historial de ediciones.
- **Relaciones derivadas** (solo lectura, marcadas "derivada") calculadas de datos existentes: relación manual de la Fase 2 (relacionada), pertenencia a tema (parte de) y cita de fuente (derivada de/citada en). Nada más se deriva; no hay inferencia ni similitud automática.
- **Conexiones entre dominios**: una relación entre nodos de dominios distintos se marca "entre dominios".
- **Grafo interactivo** con Cytoscape.js (offline, MIT): zoom, arrastre, selección de nodo, filtros (dominio, tipo de tarjeta, tipo de relación, solo manual/derivada/entre dominios), vecindad a 1–3 saltos desde un nodo, y vista de lista accesible.
- Crear, editar y quitar relaciones desde el grafo y desde el detalle de tarjeta.
- Los nodos "persona, acontecimiento, concepto, expresión, técnica" son tarjetas con ese tipo; no se crea tabla de entidades.

Fuera de alcance: sugerencias automáticas de enlaces (la recomendación "conectar conceptos" va en `add-daily-plan-recommendations` y solo propone, sin crear), extracción por IA, importar grafos.

## Capabilities
### New Capabilities
- `knowledge-graph`: relaciones tipadas, derivadas, conexiones entre dominios y grafo interactivo.

### Modified Capabilities
(ninguna)

## Impact
Migración 0025 (`graph_link`, `graph_link_history`). Dependencia nueva `cytoscape` (3.35.x). `domain/graph.rs`, `db/graph.rs`, `commands/graph.rs`, `src/features/graph/`, ficha de tarjeta (panel de conexiones). Sin cambios en CSP ni capabilities.

## Sensibilidad
- Datos/esquema: sí — tablas nuevas.
- Migraciones: sí — 0025.
- Permisos/capabilities: no.
- Seguridad (CSP, updater, secretos, privacidad): no — Cytoscape se empaqueta con Vite, sin red ni `eval` (verificado: 0 usos de `eval`/`new Function` en el build ESM 3.35.1); CSP sin cambios.
