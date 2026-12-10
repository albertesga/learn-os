## ADDED Requirements

### Requirement: Card questions are retrieval prompts
Las preguntas de una tarjeta SHALL ser preguntas de recuperación (capacidad `retrieval-prompts`). Las preguntas existentes antes de la Fase 8 SHALL migrarse como recuerdo libre de Recuerdo de significado, conservando enunciado, respuesta y fecha. Las tareas de práctica SHALL seguir igual.

#### Scenario: Pregunta migrada
- **WHEN** una tarjeta tenía antes de la Fase 8 la pregunta "¿Cuándo se usa?"
- **THEN** tras actualizar la app aparece como pregunta de recuerdo libre con su respuesta
