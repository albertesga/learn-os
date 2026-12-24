## ADDED Requirements

### Requirement: Short start form
El inicio de una sesión a medida SHALL pedir solo el área y la duración, con valores por defecto que permiten empezar con una pulsación. El origen, el tema, el objetivo y las etapas SHALL estar en "Personalizar". Si el plan diario está disponible, SHALL usarse como valor por defecto con su motivo a la vista.

#### Scenario: Empezar sin configurar
- **WHEN** el usuario abre Sesión a medida y pulsa "Empezar sesión"
- **THEN** empieza una sesión con el área y los minutos del plan diario, o los del perfil si no hay plan

#### Scenario: Personalizar
- **WHEN** el usuario pulsa "Personalizar"
- **THEN** puede elegir origen, tema, objetivo, etapas y minutos de cada una como antes
