## ADDED Requirements

### Requirement: Clock starts when the video opens outside
Al abrir un vídeo web en el navegador durante una sesión, el reloj de visionado SHALL arrancar si estaba parado, y la app SHALL explicar que se use ese reloj para que las pausas lleguen a tiempo.

#### Scenario: Abrir en el navegador
- **WHEN** el usuario pulsa "Abrir en el navegador" con el reloj parado
- **THEN** se abre el vídeo y el reloj empieza a contar
