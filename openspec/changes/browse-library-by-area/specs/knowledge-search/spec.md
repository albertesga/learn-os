## ADDED Requirements

### Requirement: Browse by area
La Biblioteca SHALL mostrar cada dominio con tarjetas como un botón con su color, su total y cuántas están recordadas, en marcha y sin empezar. Al elegir un dominio la lista SHALL limitarse a él y SHALL ofrecer sus temas para acotar más. Las cifras SHALL ser recuentos de tarjetas y SHALL NOT presentarse como nivel ni sumarse entre dominios.

#### Scenario: Elegir un área
- **WHEN** el usuario pulsa "Historia, 330 tarjetas"
- **THEN** la lista muestra solo tarjetas de Historia y aparece el selector con los temas de Historia

#### Scenario: Acotar por tema
- **WHEN** elige el tema "La República romana"
- **THEN** la lista muestra las tarjetas de ese tema

#### Scenario: Volver a todo
- **WHEN** pulsa de nuevo el área elegida
- **THEN** la lista vuelve a mostrar todas las tarjetas

#### Scenario: Tarjeta sin estudiar
- **WHEN** una tarjeta no tiene ninguna evidencia y su estado es "Capturado"
- **THEN** en la lista se lee "Sin empezar"
