## ADDED Requirements

### Requirement: Topic goals behind a selector
La galería SHALL listar solo las plantillas generales del dominio elegido. Las plantillas por tema y por época SHALL ofrecerse en un selector con un botón para añadir la elegida, con las mismas reglas de añadir y deshacer.

#### Scenario: Biblioteca completa
- **WHEN** el usuario tiene los 66 temas de Historia y abre los objetivos de Historia
- **THEN** ve las 6 plantillas generales y un selector con las épocas y los temas

#### Scenario: Añadir un tema
- **WHEN** elige "Roma" en el selector y pulsa Añadir
- **THEN** queda activo el objetivo "Recordar toda la época «Roma»" y puede deshacerlo
