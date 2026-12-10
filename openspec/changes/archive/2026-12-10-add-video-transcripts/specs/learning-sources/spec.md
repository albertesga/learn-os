## MODIFIED Requirements

### Requirement: Source excerpts
El usuario SHALL poder guardar en una fuente citas literales aportadas por él, con capítulo, página y nota. Una cita de vídeo SHALL poder tener además tiempo de inicio y fin y la transcripción de la que procede. El texto y los tiempos de la cita SHALL ser inmutables; retirarla SHALL archivarla.

#### Scenario: Cita con capítulo y página
- **WHEN** el usuario guarda una cita del capítulo 3, página 112
- **THEN** la cita aparece en la ficha con capítulo y página y no se puede editar su texto

#### Scenario: Cita de vídeo con tiempo
- **WHEN** se crea una cita desde la transcripción entre 12:30 y 12:52
- **THEN** la ficha muestra la cita con 12:30–12:52 y permite abrir el vídeo en 12:30
