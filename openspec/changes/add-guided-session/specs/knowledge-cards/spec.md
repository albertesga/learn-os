## ADDED Requirements

### Requirement: Automatic status from evidence
Tras un acierto registrado, el sistema SHALL subir la tarjeta al estado más alto que respalde su evidencia, con las reglas de estado existentes y un apunte en el historial con motivo automático. El sistema SHALL NOT bajar estados por esta vía ni volver a subir una tarjeta cuyo último cambio fue una bajada.

#### Scenario: Primer recuerdo
- **WHEN** el usuario acierta de memoria el significado de una tarjeta en Capturado
- **THEN** la tarjeta pasa a Recuperado y el historial muestra el motivo automático y la evidencia

#### Scenario: Valoración corregida
- **WHEN** el usuario corrige un repaso de "Otra vez" a "Bien"
- **THEN** la tarjeta sube como si lo hubiera acertado

#### Scenario: Bajada por el usuario
- **WHEN** el usuario baja una tarjeta a Capturado y después la acierta
- **THEN** la tarjeta sigue en Capturado y el selector de estado le permite subirla

### Requirement: Recall needs a hidden answer
"Recuperado" o superior SHALL exigir un acierto sin ver la respuesta: reconocer la tarjeta entre opciones u ordenar hechos que están en pantalla no basta. Esos aciertos SHALL NOT contar tampoco entre los días que pide "Consolidando" o "Consolidado" al subir de forma automática.

#### Scenario: Solo reconocida
- **WHEN** el usuario acierta una tarjeta solo al elegir entre opciones
- **THEN** la tarjeta no llega a Recuperado

#### Scenario: Reconocida varios días
- **WHEN** una tarjeta en Recuperado se acierta otros dos días solo por reconocimiento
- **THEN** sigue en Recuperado
