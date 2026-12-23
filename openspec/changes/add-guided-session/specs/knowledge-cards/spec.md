## ADDED Requirements

### Requirement: Automatic status from evidence
Tras un acierto registrado, el sistema SHALL subir la tarjeta al estado más alto que respalde su evidencia, con las reglas de estado existentes y un apunte en el historial con motivo automático. "Recuperado" o superior SHALL exigir un acierto sin ver la respuesta: reconocerla entre opciones no basta. El sistema SHALL NOT bajar estados por esta vía ni volver a subir una tarjeta cuyo último cambio fue una bajada.

#### Scenario: Primer recuerdo
- **WHEN** el usuario acierta de memoria el significado de una tarjeta en Capturado
- **THEN** la tarjeta pasa a Recuperado y el historial muestra el motivo automático y la evidencia

#### Scenario: Solo reconocida
- **WHEN** el usuario acierta una tarjeta solo al elegir entre opciones
- **THEN** la tarjeta no llega a Recuperado

#### Scenario: Bajada por el usuario
- **WHEN** el usuario baja una tarjeta a Capturado y después la acierta
- **THEN** la tarjeta sigue en Capturado y el selector de estado le permite subirla
