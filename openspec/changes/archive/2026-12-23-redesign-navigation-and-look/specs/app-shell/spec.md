## ADDED Requirements

### Requirement: Five-section navigation
La navegación principal SHALL tener exactamente cinco secciones (Hoy, Aprender, Practicar, Biblioteca, Progreso) y dos accesos al pie (Capturar y Ajustes), cada uno con icono y texto visibles. La app SHALL abrirse en Hoy.

#### Scenario: Abrir la app
- **WHEN** el usuario con perfil completado abre la app
- **THEN** ve Hoy y una barra con cinco secciones, Capturar y Ajustes

#### Scenario: Teclado
- **WHEN** el usuario recorre la barra con el tabulador y pulsa Intro en Biblioteca
- **THEN** se abre Biblioteca, la barra marca esa sección como actual y sus pestañas se recorren con las flechas

### Requirement: No feature lost
Toda pantalla disponible antes del rediseño SHALL seguir siendo alcanzable en un máximo de dos pulsaciones desde la barra, según el mapa de `design.md`.

#### Scenario: Llegar al grafo
- **WHEN** el usuario abre Biblioteca y pulsa "Mapa de conexiones"
- **THEN** ve el grafo de conocimiento con las mismas funciones que antes

#### Scenario: Llegar a las copias
- **WHEN** el usuario abre Ajustes y pulsa "Datos y copias"
- **THEN** ve la pantalla de exportación, copia y restauración sin cambios de funcionamiento

### Requirement: Progressive disclosure
Las opciones avanzadas de una pantalla (filtros, metodología, parámetros de repaso) SHALL estar plegadas o en Ajustes, y cada pantalla de primer nivel SHALL tener como máximo una acción principal destacada.

#### Scenario: Biblioteca
- **WHEN** el usuario abre Biblioteca
- **THEN** ve sus tarjetas, un buscador y un botón principal, y los filtros están detrás de "Filtrar"
