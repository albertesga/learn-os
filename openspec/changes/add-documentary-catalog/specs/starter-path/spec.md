## ADDED Requirements

### Requirement: Documentaries in a topic
La página de un tema SHALL mostrar los documentales que lo acompañan con título, canal, duración, idioma y qué cuentan, y SHALL permitir verlos sin salir del tema a buscarlos. Un tema sin documentales SHALL NOT mostrar la sección.

#### Scenario: Tema con documental
- **WHEN** el usuario abre un tema con dos documentales
- **THEN** ve los dos con su duración e idioma y un botón "Ver con pausas" en cada uno

#### Scenario: Tema sin documental
- **WHEN** el tema no tiene ninguno
- **THEN** la página muestra solo sus tarjetas
