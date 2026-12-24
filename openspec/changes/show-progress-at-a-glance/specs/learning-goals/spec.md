## ADDED Requirements

### Requirement: Created cards are the user's own
Los objetivos que miden tarjetas creadas SHALL contar solo las creadas por el usuario; importar temas incluidos en la app SHALL NOT hacerlos avanzar.

#### Scenario: Importar no es crear
- **WHEN** el objetivo es "Crear 30 observaciones originales" y el usuario importa un tema con 5 observaciones
- **THEN** el objetivo sigue en 0 de 30

### Requirement: Topic goals behind a selector
La galería SHALL listar solo las plantillas generales del dominio elegido. Las plantillas por tema y por época SHALL ofrecerse en un selector con un botón para añadir la elegida, con las mismas reglas de añadir y deshacer.

#### Scenario: Biblioteca completa
- **WHEN** el usuario tiene los 66 temas de Historia y abre los objetivos de Historia
- **THEN** ve las 6 plantillas generales y un selector con las épocas y los temas

#### Scenario: Añadir un tema
- **WHEN** elige "Roma" en el selector y pulsa Añadir
- **THEN** queda activo el objetivo "Recordar toda la época «Roma»" y puede deshacerlo
