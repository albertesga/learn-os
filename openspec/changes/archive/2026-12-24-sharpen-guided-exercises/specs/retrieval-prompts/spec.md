## ADDED Requirements

### Requirement: Generic question fits the card type
La pregunta genérica de significado SHALL redactarse según el tipo de tarjeta: "¿Quién fue…?" para personas, "¿Qué es…?" para conceptos e interpretaciones y "¿Qué fue…?" para el resto de tipos de Historia. En Humor, "Explica por qué funciona…" SHALL usarse solo con técnicas, juegos de palabras, chistes y remates; en las demás tarjetas SHALL pedir explicarlo con palabras propias.

#### Scenario: Persona de Historia
- **WHEN** se generan las preguntas de la tarjeta de persona "Sócrates"
- **THEN** la genérica es "¿Quién fue «Sócrates»?"

#### Scenario: Teoría de Humor
- **WHEN** se generan las preguntas de la idea "Teoría del alivio"
- **THEN** la genérica es "Explica «Teoría del alivio» con tus palabras"
