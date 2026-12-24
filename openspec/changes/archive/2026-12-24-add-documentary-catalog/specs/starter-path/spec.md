## ADDED Requirements

### Requirement: Documentaries in a topic
La página de un tema SHALL mostrar los documentales que lo acompañan con título, canal, duración, idioma, nota y votos si los tienen y qué cuentan, y SHALL permitir verlos sin salir del tema a buscarlos. Un tema sin documentales SHALL NOT mostrar la sección.

#### Scenario: Tema con documental
- **WHEN** el usuario abre un tema con dos documentales
- **THEN** ve los dos con su duración e idioma y un botón "Ver con pausas" en cada uno

#### Scenario: Tema sin documental
- **WHEN** el tema no tiene ninguno
- **THEN** la página muestra solo sus tarjetas

### Requirement: Specific topics with a documentary
El paquete incluido SHALL ofrecer temas específicos además de los generales, y cada bloque de Historia SHALL tener al menos un documental. Los temas ya publicados SHALL conservar su clave y sus tarjetas.

#### Scenario: Bloques con documental
- **WHEN** se revisa el catálogo incluido
- **THEN** cada bloque de Historia tiene al menos un documental y cada área al menos diez vídeos gratuitos

#### Scenario: Actualizar la app
- **WHEN** el usuario ya había añadido temas y actualiza la app
- **THEN** sus tarjetas y su historial siguen igual y los temas nuevos aparecen para añadir
