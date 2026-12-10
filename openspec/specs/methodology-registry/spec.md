# methodology-registry Specification

## Purpose

Registro de metodologías descubrible por la UI sin condiciones por dominio: núcleo común de aprendizaje, técnicas, cuatro motores (Inglés, Historia, Retórica, Humor) y motor genérico para dominios personalizados, con métodos, plantillas, evaluaciones, fuerza de evidencia, límites de población y referencias verificadas.

## Requirements

### Requirement: Shared learning core
El sistema SHALL definir un núcleo común con los componentes objetivo, material, práctica, recuperación, feedback, aplicación, programa de repaso, evaluación y registro de progreso, y las técnicas espaciado, recuperación, elaboración, autoexplicación, generación de ejemplos, intercalado, repetición de tareas y feedback correctivo. Cada método SHALL declarar qué técnicas usa; ninguna técnica SHALL aplicarse a todos los métodos por defecto.

#### Scenario: Técnicas por método
- **WHEN** se consulta el método "Recuperación de significado" de Inglés
- **THEN** declara la técnica de recuperación y es compatible con repaso espaciado, y no declara intercalado

#### Scenario: Técnica no aplicada indiscriminadamente
- **WHEN** se consulta el registro completo
- **THEN** existe al menos una técnica del núcleo que no está declarada por todos los métodos

### Requirement: Independent learning engines
El sistema SHALL ofrecer cuatro motores independientes (Inglés, Historia, Retórica, Humor), cada uno con sus tipos de contenido, métodos de práctica, plantillas de sesión, métodos de evaluación y dimensiones de capacidad propios, y un motor genérico disponible para cualquier dominio. Los métodos de un motor de dominio SHALL ser distintos de los de los demás motores de dominio.

#### Scenario: Métodos especializados
- **WHEN** se consultan los métodos de Historia y de Humor
- **THEN** Historia incluye reconstrucción cronológica, causa y consecuencia, contextualización, análisis de fuentes, corroboración, explicación histórica, comparación histórica y relevancia histórica, y Humor incluye registro de observaciones, generación de remates, incongruencia, misdirection, exageración, contraste, regla de tres, callback, improvisación y storytelling; ningún método aparece en ambos

#### Scenario: Dominio personalizado
- **WHEN** el usuario crea el dominio "Filosofía" sin motor propio
- **THEN** el registro le devuelve el motor genérico con métodos de recuperación, autoexplicación, elaboración, generación de ejemplos y aplicación, sin cambios de código

### Requirement: English engine definition
El motor de Inglés SHALL ofrecer los tipos vocabulario, expresiones, phrasal verbs, colocaciones, gramática, pronunciación, patrones de conversación y errores comunes; los métodos recuperación de significado (inglés→español), de forma (español→inglés), recuerdo en contexto, vocabulario productivo, colocaciones, listening, pronunciación, speaking y repetición de tareas; y las dimensiones receptiva, productiva, producción escrita, producción oral, pronunciación/inteligibilidad y comprensión oral.

#### Scenario: Significado y forma separados
- **WHEN** se consultan los métodos de recuperación de significado y de forma
- **THEN** registran dimensiones distintas (receptiva y productiva) y citan [WEBB-2020]

#### Scenario: Sin nivel CEFR automático
- **WHEN** se consulta cualquier método o evaluación del motor de Inglés
- **THEN** ninguno asigna un nivel CEFR; la evaluación CEFR es una autoevaluación cualitativa de referencia y la pronunciación se evalúa por inteligibilidad, no por parecido a un acento nativo

### Requirement: CEFR as qualitative reference
Las escalas CEFR (rango de vocabulario, interacción oral, producción oral, fluidez, control fonológico con articulación y prosodia, mediación) SHALL figurar solo como criterios cualitativos de referencia [CEFR-CV-2020] [COE-PHONOLOGY].

#### Scenario: Escalas visibles
- **WHEN** se consulta la evaluación CEFR del motor de Inglés
- **THEN** enumera esas escalas con enlace al Companion Volume y no contiene descriptores copiados

### Requirement: History engine definition
El motor de Historia SHALL usar los tipos de contenido acontecimiento, persona, civilización, periodo, concepto, proceso, fuente e interpretación, y SHALL distinguir las dimensiones conocimiento factual, cronológico, conceptos sustantivos y razonamiento disciplinar. El análisis de fuentes SHALL pedir autor, fecha, audiencia, propósito, contexto y limitaciones. Los métodos que tratan interpretaciones SHALL presentarlas como interpretaciones atribuidas, nunca como hechos indiscutidos.

#### Scenario: Interpretación disputada
- **WHEN** se consulta el método "Comparación histórica" aplicado a interpretaciones
- **THEN** sus notas de implementación exigen atribuir cada interpretación a su autor o corriente y mostrar las interpretaciones en disputa

### Requirement: Rhetoric engine definition
El motor de Retórica SHALL usar los tipos argumento, afirmación, evidencia, garantía, contraargumento, falacia, técnica, discurso y tema de debate; SHALL ofrecer construir un argumento según Toulmin (afirmación, datos, garantía, respaldo, cualificador, refutación), mapa de argumentos, identificar la falacia, steelman, defender lo contrario, argumento de un minuto, análisis retórico y contraargumentos; y SHALL distinguir teoría de desempeño.

#### Scenario: Teoría frente a desempeño
- **WHEN** se consultan las dimensiones de Retórica
- **THEN** "conocimiento teórico" es una dimensión distinta de las de desempeño argumentativo escrito y oral

### Requirement: Humor engine definition
El motor de Humor SHALL usar los tipos técnica, observación, premisa, remate, chiste, historia, callback, juego de palabras y ejercicio de improvisación; SHALL incluir contexto social y adecuación en sus evaluaciones; SHALL NOT definir la calidad del humor solo por puntuaciones subjetivas ni por número de risas; y SHALL declarar el portafolio creativo como destino de observaciones, premisas y chistes originales.

#### Scenario: Evaluación del humor
- **WHEN** se consulta la evaluación de "Generación de remates"
- **THEN** combina número de alternativas, técnica usada y adecuación al contexto, y no contiene un criterio de "risas del público"

### Requirement: Humor competence inspiration
Las dimensiones de Humor inspiradas en [ROSENBERG-2026] SHALL presentarse como inspiración conceptual, sin reproducir ítems de la escala ni presentarla como test validado para el usuario.

#### Scenario: Sin ítems protegidos
- **WHEN** se consultan las dimensiones y evaluaciones de Humor
- **THEN** ninguna reproduce ítems de la Humor Competence Scale y la referencia indica su población (líderes en el trabajo)

### Requirement: Discoverable methodology registry
Cada motor SHALL exponer tipos de contenido soportados, métodos de práctica, plantillas de sesión, métodos de evaluación, compatibilidad con repaso, referencias, fuerza de evidencia, limitaciones de población y notas de implementación, mediante una consulta genérica por dominio. La interfaz SHALL descubrir y mostrar los métodos a partir de esos datos sin condiciones específicas de dominio.

#### Scenario: Registro por dominio
- **WHEN** la UI pide el registro del dominio Retórica
- **THEN** recibe el motor con sus métodos, plantillas, evaluaciones, dimensiones y referencias, y los muestra con el mismo componente que usa para cualquier otro dominio

### Requirement: Evidence classification
Cada método y técnica SHALL tener una fuerza de evidencia de entre: fuerte, moderada, limitada/emergente, heurística práctica o función experimental. Todo método SHALL tener al menos una referencia o una declaración explícita de que la evidencia es limitada. La fuerza de evidencia y las limitaciones de población SHALL ser visibles en la UI.

#### Scenario: Método sin referencia
- **WHEN** un método no tiene referencias
- **THEN** su fuerza es "heurística práctica" o "función experimental" y su declaración de evidencia limitada no está vacía; el registro no valida en otro caso

#### Scenario: Población escolar
- **WHEN** un método cita [RUITENBURG-2026] o [GRAHAM-2026]
- **THEN** su limitación de población indica que la evidencia procede de alumnado escolar y no de adultos autodidactas

### Requirement: Research reference registry
El sistema SHALL almacenar las referencias (identificador, autores, año, título, publicación, DOI o URL, tipo de estudio, población, resumen de lo que respalda y estado de verificación: verificada, solo metadatos o no verificada). Las referencias "solo metadatos" SHALL mostrarse marcadas y sin cifras de resultados.

#### Scenario: Referencia no verificada
- **WHEN** la UI muestra [FELSMAN-2026]
- **THEN** aparece marcada como "solo metadatos" y sin número de estudios ni hallazgos

### Requirement: English grammar practice method
El motor de Inglés SHALL incluir el método "Práctica gramatical" para tarjetas de regla gramatical y error común: explicar la regla con tus palabras, escribir frases propias que la apliquen y corregir el error típico, autoevaluado con una rúbrica, con una dimensión de capacidad propia (Gramática) y la evidencia clasificada como heurística práctica.

#### Scenario: Práctica gramatical
- **WHEN** se consulta el método "Práctica gramatical" del motor de Inglés
- **THEN** acepta tarjetas de regla gramatical y error común, registra la dimensión Gramática, separada del vocabulario y su evidencia figura como heurística práctica
