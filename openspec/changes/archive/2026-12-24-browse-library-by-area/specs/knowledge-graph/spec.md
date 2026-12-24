## MODIFIED Requirements

### Requirement: Graph scale
La carga del grafo SHALL limitarse a un máximo configurable de nodos (por defecto 300) con el filtro activo. Si el filtro elegido lo supera, la pantalla SHALL pedir acotarlo por dominio, tema o vecindad en lugar de renderizar todo.

#### Scenario: Biblioteca grande
- **WHEN** el usuario elige "Todos los temas" y hay más de 300 nodos
- **THEN** la pantalla muestra el aviso y el selector de temas

## ADDED Requirements

### Requirement: Readable opening scope
Si el mapa completo tiene más de 80 nodos (convención del producto), la pantalla SHALL abrirse centrada en un tema: el recomendado del camino si está en la biblioteca o, si no, el que tenga más tarjetas. El usuario SHALL poder cambiar de tema o pasar al mapa completo.

#### Scenario: Abrir con 1.676 nodos posibles
- **WHEN** el usuario abre el mapa con toda la biblioteca añadida
- **THEN** ve dibujado el tema recomendado con sus tarjetas y fuentes, y puede elegir otro tema
