# retrieval-prompts Specification

## Purpose

Preguntas de recuperación por tarjeta, cada una con su estado de conocimiento (reconocer, recordar, usar, producir, aplicar) y su tipo de pregunta, para que la memoria se siga por pregunta y no por tarjeta.

## Requirements

### Requirement: Question-level retrieval prompts
Una tarjeta SHALL poder tener varias preguntas de recuperación. Cada pregunta SHALL guardar: enunciado, respuesta esperada (opcional), opciones (solo opción múltiple), estado de conocimiento, tipo de pregunta, programador (`fsrs`, `skill` o `none`), origen (plantilla o usuario) y fechas. Archivar una pregunta SHALL conservar su historial; las preguntas SHALL NOT borrarse.

#### Scenario: Tarjeta con cuatro preguntas
- **WHEN** el usuario abre la expresión "To make ends meet" con sus preguntas generadas
- **THEN** ve "¿Qué significa?", "¿Cómo se dice «llegar a fin de mes» en inglés?", "Completa la frase" y "Úsala en una frase oral original", cada una con su estado de conocimiento

#### Scenario: Archivar no borra
- **WHEN** el usuario archiva una pregunta con repasos
- **THEN** deja de aparecer en la tarjeta y su historial sigue consultable

### Requirement: Distinct knowledge states
Los estados de conocimiento SHALL ser: Reconocimiento, Recuerdo de significado, Recuerdo de forma, Uso en contexto, Producción escrita, Producción oral y Aplicación diferida. El progreso SHALL calcularse por estado y el éxito en un estado SHALL NOT contar como evidencia de otro (p. ej., reconocer no implica producir) [WEBB-2020].

#### Scenario: Reconocer no es producir
- **WHEN** el usuario acierta varias veces "¿Qué significa?" y nunca ha respondido "Úsala en una frase oral"
- **THEN** la tarjeta muestra Recuerdo de significado con aciertos y Producción oral sin evidencia

### Requirement: Question types
Los tipos de pregunta SHALL ser: recuerdo libre, respuesta corta, opción múltiple, huecos, recuerdo inverso, explicación, comparación, reconstrucción de cronología, reconstrucción de argumento y creación de ejemplos. Cada tipo SHALL presentarse con su propia interacción y SHALL NOT convertirse en un anverso/reverso genérico.

#### Scenario: Huecos
- **WHEN** se repasa una pregunta de huecos de "to make ends meet"
- **THEN** se muestra la frase de ejemplo con la expresión oculta y un campo para escribirla

#### Scenario: Cronología
- **WHEN** se repasa una pregunta de reconstrucción de cronología de Historia
- **THEN** se muestran los acontecimientos desordenados para ordenarlos y se corrige con sus fechas

### Requirement: Default scheduler by knowledge state
Por defecto, Reconocimiento, Recuerdo de significado, Recuerdo de forma y Uso en contexto SHALL usar `fsrs`; Producción escrita y oral, `skill`; Aplicación diferida, `none` (se evidencia registrando una aplicación). Una pregunta de producción o aplicación SHALL NOT poder usar `fsrs`: no hay evidencia verificada de que sus probabilidades de recuerdo valgan para habilidades. El usuario SHALL poder pasar una pregunta de `fsrs` a `skill` o `none`.

#### Scenario: Producción no usa FSRS
- **WHEN** el usuario intenta poner el programador FSRS en "Úsala en una frase oral original"
- **THEN** el sistema lo rechaza y explica que la producción usa el programador de habilidades

### Requirement: Templates per card type as data
Las preguntas por defecto SHALL definirse como plantillas en datos (tipo de tarjeta o genérica, estado, tipo de pregunta, patrón de enunciado, campo de respuesta, datos necesarios, programador), con tareas propias de cada dominio (ver design.md). Añadir un tipo de tarjeta o dominio SHALL NOT exigir cambiar el esquema; los tipos sin plantillas propias SHALL usar las genéricas (recuerdo libre del título y recuerdo inverso de la definición).

#### Scenario: Dominio personalizado
- **WHEN** el usuario crea una tarjeta en el dominio "Filosofía" con título y definición
- **THEN** recibe las preguntas genéricas de recuerdo libre y recuerdo inverso

#### Scenario: Historia
- **WHEN** el usuario crea un acontecimiento con fecha y causas en su explicación
- **THEN** recibe una pregunta de respuesta corta, una de cronología y una de explicación

### Requirement: Automatic, deterministic generation
Al crear o editar una tarjeta, el sistema SHALL generar sin LLM las preguntas de las plantillas aplicables cuyos datos necesarios existan. La generación SHALL ser idempotente (una pregunta por plantilla y tarjeta) y SHALL NOT sobrescribir preguntas editadas por el usuario. Si una plantilla deja de cumplir su condición (p. ej., se borra el ejemplo), la pregunta SHALL seguir existiendo y marcarse "requiere revisión" sin perder su historial.

#### Scenario: Huecos solo con ejemplo
- **WHEN** la expresión no tiene ninguna frase de ejemplo que la contenga
- **THEN** no se genera la pregunta de huecos; al añadir una frase que la contenga, se genera

#### Scenario: Edición respetada
- **WHEN** el usuario edita el enunciado de una pregunta generada y después edita la tarjeta
- **THEN** su enunciado se conserva

### Requirement: Multiple choice distractors
Las preguntas de opción múltiple SHALL tomar las opciones incorrectas de otras tarjetas activas del mismo dominio y tipo, de forma determinista para una semilla, y SHALL generarse solo si existen al menos 3 distractores (convención configurable).

#### Scenario: Sin suficientes tarjetas
- **WHEN** el dominio solo tiene 2 expresiones además de la tarjeta
- **THEN** no se genera la pregunta de opción múltiple

### Requirement: User prompts
El usuario SHALL poder añadir preguntas propias eligiendo estado, tipo, enunciado y respuesta, y editarlas o archivarlas.

#### Scenario: Pregunta propia
- **WHEN** el usuario añade "¿En qué situación la usaría con mi jefe?" como Uso en contexto
- **THEN** la pregunta aparece en la tarjeta con programador FSRS por defecto

### Requirement: Generic question fits the card type
La pregunta genérica de significado SHALL redactarse según el tipo de tarjeta: "¿Quién fue…?" para personas, "¿Qué es…?" para conceptos e interpretaciones y "¿Qué fue…?" para el resto de tipos de Historia. En Humor, "Explica por qué funciona…" SHALL usarse solo con técnicas, juegos de palabras, chistes y remates; en las demás tarjetas SHALL pedir explicarlo con palabras propias.

#### Scenario: Persona de Historia
- **WHEN** se generan las preguntas de la tarjeta de persona "Sócrates"
- **THEN** la genérica es "¿Quién fue «Sócrates»?"

#### Scenario: Teoría de Humor
- **WHEN** se generan las preguntas de la idea "Teoría del alivio"
- **THEN** la genérica es "Explica «Teoría del alivio» con tus palabras"
