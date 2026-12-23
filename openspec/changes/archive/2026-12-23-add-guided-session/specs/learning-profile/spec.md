## MODIFIED Requirements

### Requirement: Personal profile
El sistema SHALL guardar un único perfil local con nombre o apodo (opcional, hasta 60 caracteres), idioma preferido de la interfaz y franjas horarias preferidas de estudio (mañana, mediodía, tarde, noche).

#### Scenario: Nombre vacío
- **WHEN** el usuario termina la bienvenida sin haber indicado un nombre
- **THEN** el perfil se guarda como válido y puede añadirlo después en Ajustes

#### Scenario: Nombre demasiado largo
- **WHEN** el usuario escribe un nombre de más de 60 caracteres
- **THEN** el sistema impide guardar e indica el campo
