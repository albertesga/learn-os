## ADDED Requirements

### Requirement: Computed next review
El próximo repaso de una tarjeta SHALL calcularse como el más próximo de sus preguntas FSRS activas. Fijar a mano una fecha SHALL registrarse como evento "repasar en esta fecha" que adelanta o retrasa todas sus preguntas FSRS a ese día, sin contar como repaso. Una tarjeta sin preguntas FSRS SHALL conservar la fecha manual como recordatorio.

#### Scenario: Fecha calculada
- **WHEN** una tarjeta tiene preguntas con próximo repaso 12 y 20 de diciembre
- **THEN** la tarjeta muestra próximo repaso el 12 de diciembre

### Requirement: Review priority on cards
Cada tarjeta SHALL tener prioridad de repaso Baja, Normal o Alta (Normal por defecto), editable, que la cola diaria usa para ordenar.

#### Scenario: Alta prioridad
- **WHEN** dos preguntas están igual de vencidas y una es de una tarjeta de prioridad Alta
- **THEN** la de prioridad Alta va antes en la cola

### Requirement: Consolidation policy in status rules
Si el tipo de tarjeta tiene política de consolidación (capacidad `review-engine`), Consolidando y Consolidado SHALL exigir, además de las reglas por defecto, los estados de conocimiento de esa política.

#### Scenario: Política por tipo
- **WHEN** una expresión inglesa cumple los días y la aplicación pero no tiene aciertos de recuerdo de forma
- **THEN** no puede pasar a Consolidado y se indica que falta "Recuerdo de forma"
