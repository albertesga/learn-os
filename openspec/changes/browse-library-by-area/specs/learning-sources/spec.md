## ADDED Requirements

### Requirement: Own sources apart from bundled ones
La pantalla Fuentes SHALL separar las fuentes del usuario de las que llegaron con las tarjetas incluidas, y SHALL abrirse en las del usuario. Una fuente incluida SHALL pasar a las del usuario cuando este la cite en una tarjeta propia o le añada resumen, notas, citas, marcas o textos.

#### Scenario: Solo contenido incluido
- **WHEN** el usuario ha añadido temas del camino pero ninguna fuente
- **THEN** "Tuyas" está vacía con un botón para añadir una fuente y "Incluidas" lista las páginas citadas

#### Scenario: Fuente trabajada
- **WHEN** el usuario escribe un resumen en una fuente incluida
- **THEN** la fuente aparece en "Tuyas"
