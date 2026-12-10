## Why
Una biblioteca que crece durante años solo sirve si se puede organizar sin jerarquías rígidas y encontrar lo que se sabe. Segundo cambio de la Fase 2.

## What Changes
- Temas y subtemas anidables (por dominio o transversales); una tarjeta puede tener varios temas.
- Colecciones anidables; una tarjeta puede estar en varias colecciones.
- Gestión de etiquetas (renombrar, fusionar), favoritos y recientes.
- Búsqueda de texto completo con SQLite FTS5 (sin distinguir acentos), con fragmentos resaltados, y filtros por etiquetas, dominio, tipo, estado, fecha de creación, tipo de fuente, fecha de repaso, tema, colección y favoritos.
- UI: barra de búsqueda y panel de filtros en la Biblioteca, árbol de temas y colecciones, vista de recientes y favoritos.

Fuera de alcance: importación/exportación y duplicados (`add-knowledge-import-export`), búsqueda semántica o por IA.

## Capabilities
### New Capabilities
- `knowledge-organization`: temas, colecciones, etiquetas, favoritos y recientes.
- `knowledge-search`: búsqueda de texto completo y filtros.

### Modified Capabilities
(ninguna)

## Impact
Depende de `add-knowledge-cards`. Migración 0006, índice FTS5 mantenido desde Rust, repositorio `db/knowledge_search.rs`, comandos IPC y componentes de Biblioteca.

## Sensibilidad
- Datos/esquema: sí — tablas de temas y colecciones e índice FTS5.
- Migraciones: sí — 0006.
- Permisos/capabilities: no — solo comandos propios.
- Seguridad (CSP, updater, secretos, privacidad): no — búsqueda local; la consulta del usuario se escapa antes de pasarla a FTS5.
