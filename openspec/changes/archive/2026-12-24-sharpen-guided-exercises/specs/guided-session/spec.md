## ADDED Requirements

### Requirement: The card's own questions
En Recuerda, una tarjeta con preguntas propias SHALL preguntarse con ellas, como máximo una por sesión y empezando por una distinta según la tarjeta. La pregunta genérica SHALL usarse solo si la tarjeta no tiene preguntas propias. Las tarjetas cuya respuesta se escribe en inglés SHALL conservar la traducción que se corrige sola. Las preguntas nuevas de tarjetas de otros días SHALL alternar estados de conocimiento.

#### Scenario: Preguntas distintas en una sesión
- **WHEN** el usuario conoce cuatro tarjetas nuevas de Historia con tres preguntas propias cada una
- **THEN** Recuerda no les hace a todas la misma pregunta y ninguna es "¿Qué es o quién es…?"

#### Scenario: Otro día
- **WHEN** la tarjeta "Sócrates" ya tuvo su primera pregunta otro día
- **THEN** una sesión posterior le hace como máximo una de sus otras preguntas propias

#### Scenario: Tarjeta sin preguntas propias
- **WHEN** el usuario crea una tarjeta de Humor sin preguntas
- **THEN** la sesión usa la pregunta genérica

### Requirement: Production uses what was just learned
Usa SHALL apoyarse en una tarjeta de la sesión siempre que el dominio lo permita. En Retórica SHALL proponer usar un recurso de la sesión y, si la sesión trata un tema de debate, SHALL usarlo como tesis del minuto; un tema de debate SHALL NOT proponerse como recurso de apoyo. En Humor SHALL proponer una técnica de la sesión o, si no hay, una ya conocida.

#### Scenario: Minuto de Retórica
- **WHEN** la sesión presenta "Efecto ancla" y "Coste hundido"
- **THEN** el minuto hablado propone apoyarse en una de las dos

#### Scenario: Tema de debate
- **WHEN** la sesión presenta la tarjeta "¿Votar debería ser obligatorio?"
- **THEN** esa es la tesis del minuto hablado
