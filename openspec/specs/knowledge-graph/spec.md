# knowledge-graph Specification

## Purpose

Grafo interactivo de tarjetas, temas y fuentes con relaciones tipadas manuales (editables, con historial) y relaciones derivadas de solo lectura; incluye conexiones entre dominios con explicación opcional.

## Requirements

### Requirement: Typed manual relationships
El usuario SHALL poder crear una relación entre dos nodos (tarjeta, tema o fuente) con uno de estos tipos: `related_to`, `part_of`, `influenced_by`, `example_of`, `opposite_of`, `occurred_before`, `caused_by`, `derived_from`, `used_in`, `associated_with`. Una relación SHALL tener origen, destino y tipo; `related_to`, `opposite_of` y `associated_with` SHALL ser simétricas. No SHALL existir dos relaciones activas con el mismo origen, destino y tipo. Un nodo SHALL NOT relacionarse consigo mismo.

#### Scenario: Crear relación
- **WHEN** el usuario relaciona la tarjeta "Tiberio Graco" con "Reforma agraria" mediante `influenced_by`
- **THEN** la relación aparece en el grafo y en el detalle de ambas tarjetas, con su tipo y dirección

#### Scenario: Duplicado
- **WHEN** el usuario repite una relación activa idéntica
- **THEN** el sistema la rechaza con un mensaje claro y no crea otra

#### Scenario: Simétrica
- **WHEN** el usuario crea A `opposite_of` B y luego B `opposite_of` A
- **THEN** el segundo intento se rechaza por duplicado

### Requirement: Optional explanation
Cada relación SHALL poder llevar una explicación opcional (hasta 1000 caracteres). Editar la explicación SHALL guardar la versión anterior en un historial inmutable.

#### Scenario: Editar explicación
- **WHEN** el usuario cambia la explicación de una relación
- **THEN** el historial conserva la explicación anterior con su fecha

### Requirement: No invented relationships
El sistema SHALL mostrar únicamente (a) relaciones creadas por el usuario y (b) relaciones derivadas de datos existentes: relación "relacionada" de la Fase 2, pertenencia de tarjeta a tema y cita de fuente en una tarjeta. Las derivadas SHALL marcarse "derivada" con su origen, ser de solo lectura y SHALL NOT crearse por similitud de texto, etiquetas ni ningún cálculo estadístico.

#### Scenario: Tarjetas con etiquetas parecidas
- **WHEN** dos tarjetas comparten etiquetas pero el usuario no las ha relacionado ni comparten tema o fuente
- **THEN** no aparece ninguna relación entre ellas

#### Scenario: Derivada de tema
- **WHEN** una tarjeta pertenece al tema "República romana"
- **THEN** el grafo muestra una relación derivada `part_of` tarjeta→tema, marcada "derivada: pertenece al tema", sin opción de editarla

### Requirement: Cross-domain connections
Las relaciones entre nodos de dominios distintos SHALL permitirse y marcarse "entre dominios". Un tema o fuente sin dominio SHALL considerarse transversal y no marca la relación como entre dominios por sí solo.

#### Scenario: Documental de Roma
- **WHEN** el usuario relaciona una fuente de vídeo sobre el Imperio romano con una técnica de retórica y con una expresión de inglés, con explicación
- **THEN** ambas relaciones se guardan, aparecen marcadas "entre dominios" y se pueden filtrar así

### Requirement: Interactive graph
La pantalla Grafo SHALL mostrar nodos y relaciones con zoom, desplazamiento, arrastre y selección. Al seleccionar un nodo SHALL mostrarse su detalle (título, tipo, dominio, relaciones con su origen y explicación) y las acciones para crear, editar o quitar relaciones manuales. El grafo SHALL funcionar sin conexión y sin cargar recursos remotos.

#### Scenario: Selección
- **WHEN** el usuario selecciona un nodo
- **THEN** ve su detalle y sus relaciones con la marca manual o derivada

#### Scenario: Navegar la vecindad
- **WHEN** el usuario selecciona una tarjeta y elige vecindad de 2 saltos
- **THEN** el grafo muestra solo los nodos a distancia ≤ 2 y sus relaciones

#### Scenario: Filtro entre dominios
- **WHEN** el usuario activa el filtro "entre dominios"
- **THEN** solo se muestran las relaciones entre dominios distintos y sus nodos

#### Scenario: Sin red
- **WHEN** la app se usa sin conexión
- **THEN** el grafo funciona igual y no se solicita ningún recurso externo

### Requirement: Graph filters and accessibility
El grafo SHALL poder filtrarse por dominio, tipo de tarjeta, tipo de relación y origen, y centrarse en un nodo mostrando su vecindad de 1 a 3 saltos. Los nodos SHALL distinguirse por dominio y tipo sin depender solo del color. SHALL existir una vista de lista equivalente navegable con teclado.

#### Scenario: Vista de lista
- **WHEN** el usuario cambia a la vista de lista
- **THEN** ve los mismos nodos y relaciones filtrados, navegables con teclado

### Requirement: Editable relationships
El usuario SHALL poder cambiar el tipo, la dirección y la explicación de una relación manual, y quitarla. Quitar SHALL marcarla como quitada (con fecha) conservando su historial; una relación quitada no se muestra pero puede restaurarse volviendo a crearla.

#### Scenario: Quitar
- **WHEN** el usuario quita una relación manual
- **THEN** desaparece del grafo y el historial conserva que existió y cuándo se quitó

### Requirement: Graph scale
La carga del grafo SHALL limitarse a un máximo configurable de nodos (por defecto 300) con el filtro activo. Si el filtro elegido lo supera, la pantalla SHALL pedir acotarlo por dominio, tema o vecindad en lugar de renderizar todo.

#### Scenario: Biblioteca grande
- **WHEN** el usuario elige "Todos los temas" y hay más de 300 nodos
- **THEN** la pantalla muestra el aviso y el selector de temas

### Requirement: Readable opening scope
Si el mapa completo tiene más de 80 nodos (convención del producto), la pantalla SHALL abrirse centrada en un tema: el recomendado del camino si está en la biblioteca o, si no, el que tenga más tarjetas. El usuario SHALL poder cambiar de tema o pasar al mapa completo.

#### Scenario: Abrir con 1.676 nodos posibles
- **WHEN** el usuario abre el mapa con toda la biblioteca añadida
- **THEN** ve dibujado el tema recomendado con sus tarjetas y fuentes, y puede elegir otro tema
