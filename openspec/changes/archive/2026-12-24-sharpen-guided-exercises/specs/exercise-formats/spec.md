## ADDED Requirements

### Requirement: Plausible options
Las opciones incorrectas y las parejas que completan un tablero SHALL elegirse entre las tarjetas del mismo tipo más cercanas en el camino, y solo si no bastan, entre las demás. Los formatos que ordenan o comparan fechas SHALL usar antes tarjetas que el usuario ya conoce.

#### Scenario: Verdadero o falso de Historia
- **WHEN** se pregunta por "Dinastía Tang" con la biblioteca completa
- **THEN** la definición falsa pertenece a una tarjeta cercana del camino, no a una de otra época cualquiera

#### Scenario: Ordenar lo aprendido
- **WHEN** el usuario ya conoce ocho hechos con fechas que no se solapan
- **THEN** la línea de tiempo se compone solo con hechos conocidos
