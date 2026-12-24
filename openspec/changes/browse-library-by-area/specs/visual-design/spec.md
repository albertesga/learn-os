## ADDED Requirements

### Requirement: Empty screens with a way out
Una pantalla o pestaña sin contenido SHALL explicar en una frase qué aparecerá ahí y, si hay un paso que la llene, SHALL ofrecerlo como botón.

#### Scenario: Vídeos sin fuentes
- **WHEN** el usuario abre Vídeos sin ninguna fuente de vídeo
- **THEN** ve qué hace esa pantalla y un botón para añadir un vídeo

#### Scenario: Favoritas vacía
- **WHEN** el usuario abre Favoritas sin haber marcado ninguna
- **THEN** la pantalla explica que se marcan con la estrella de la ficha
