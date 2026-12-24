## ADDED Requirements

### Requirement: One-action review screen
La pantalla Repasar SHALL mostrar como título cuántas preguntas tocan hoy y un único botón principal para empezarlas. El recuento por motivos, las preguntas aplazadas, los límites y las habilidades SHALL ser accesibles sin ocupar la primera vista. Las preguntas nuevas que todavía no tocan SHALL NOT presentarse como atraso.

#### Scenario: Biblioteca grande recién añadida
- **WHEN** hay 10 preguntas nuevas para hoy, ninguna vencida y miles sin introducir
- **THEN** la pantalla dice "10 preguntas para hoy" y que las nuevas entran poco a poco, sin la cifra total como aviso

#### Scenario: Atraso real
- **WHEN** 50 preguntas vencidas no caben hoy
- **THEN** la pantalla dice que 50 repasos quedan para otro día y en cuántos días se pondría al día con sus límites

#### Scenario: Nada para hoy
- **WHEN** no hay preguntas para hoy
- **THEN** la pantalla lo dice y ofrece hacer un ejercicio
