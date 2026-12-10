# learning-practice Specification

## Purpose

Práctica de los motores de aprendizaje sin LLM: ejercicios deterministas generados desde las tarjetas, respuesta oculta hasta el intento, intentos append-only, evidencia en la tarjeta, registro separado por capacidad (inmediato y demorado), repetición de tareas y portafolio de producciones propias.

## Requirements

### Requirement: Deterministic exercise generation
El sistema SHALL generar cada ejercicio a partir de las tarjetas del usuario y de los datos del método, sin LLM, de forma determinista para una misma semilla. Si no hay tarjetas con los datos necesarios, SHALL indicar qué falta en lugar de generar un ejercicio incompleto.

#### Scenario: Recuperación de significado
- **WHEN** el usuario practica "Recuperación de significado" con la tarjeta "break the ice" que tiene significado en español
- **THEN** el ejercicio muestra "break the ice" y oculta el significado

#### Scenario: Datos insuficientes
- **WHEN** pide "Reconstrucción cronológica" y solo tiene una tarjeta de Historia con fecha
- **THEN** recibe un aviso de que hacen falta al menos tres tarjetas con fecha

#### Scenario: Misma semilla
- **WHEN** genera dos veces "Identificar la falacia" con la misma semilla y las mismas tarjetas
- **THEN** obtiene las mismas opciones en el mismo orden

### Requirement: Retrieval before answer
En los métodos de recuperación y elección, la respuesta SHALL permanecer oculta hasta que el usuario registre su intento o declare que no la recuerda.

#### Scenario: Revelar tras intentar
- **WHEN** el usuario escribe su respuesta y pulsa "Comprobar"
- **THEN** se muestra la respuesta de la tarjeta junto a la suya y se le pide autoevaluar acierto, parcial o fallo

### Requirement: Contextual recall and choice exercises
El recuerdo en contexto SHALL ocultar la expresión dentro de una frase de ejemplo de la propia tarjeta. Los ejercicios de elección (colocaciones, identificar la falacia) SHALL usar distractores tomados de otras tarjetas del mismo tipo y corregirse automáticamente.

#### Scenario: Cloze
- **WHEN** la tarjeta "make a decision" tiene la frase "We need to make a decision today"
- **THEN** el ejercicio muestra "We need to ____ today"

#### Scenario: Falacia
- **WHEN** el usuario elige "Hombre de paja" para el ejemplo de la tarjeta "Hombre de paja"
- **THEN** el intento se registra como acierto sin autoevaluación

### Requirement: Timeline reconstruction
La reconstrucción cronológica SHALL ordenar tarjetas de Historia por su fecha histórica, aceptar como correctos los órdenes que solo difieren en fechas empatadas o solapadas, y marcar las fechas aproximadas, inciertas o disputadas.

#### Scenario: Orden parcialmente correcto
- **WHEN** el usuario ordena cuatro acontecimientos con un par invertido
- **THEN** el resultado es parcial y se muestra el orden correcto con sus fechas

#### Scenario: Fecha disputada
- **WHEN** una tarjeta tiene fecha disputada
- **THEN** el ejercicio la marca como disputada

### Requirement: Structured and open tasks with rubrics
Las tareas estructuradas (p. ej. análisis de fuentes, causa y consecuencia, Toulmin, steelman, vocabulario productivo) SHALL pedir los campos del método y autoevaluarse con la rúbrica de su evaluación. El resultado SHALL derivarse de la rúbrica con una regla fija documentada como convención del producto. Tras el intento SHALL mostrarse la tarjeta como modelo de comparación.

#### Scenario: Análisis de fuentes
- **WHEN** el usuario analiza una fuente primaria
- **THEN** el ejercicio pide autor, fecha, audiencia, propósito, contexto y limitaciones, y la rúbrica comprueba cada uno

#### Scenario: Interpretaciones atribuidas
- **WHEN** un ejercicio usa una tarjeta de tipo interpretación
- **THEN** la muestra como interpretación atribuida, junto a las interpretaciones en disputa registradas, nunca como hecho

### Requirement: Oral and timed tasks
Speaking, pronunciación, argumento de un minuto, improvisación y storytelling oral SHALL funcionar con temporizador y autoevaluación por rúbrica, sin grabar audio. La pronunciación SHALL evaluarse por inteligibilidad, no por parecido a un acento nativo.

#### Scenario: Argumento de un minuto
- **WHEN** el usuario completa "Argumento de un minuto"
- **THEN** se registran la duración, sus notas y la rúbrica (afirmación clara, razón, evidencia, cierre, dentro del tiempo)

### Requirement: Task repetition
Un intento SHALL poder declararse repetición de un intento anterior del mismo método. El sistema SHALL mostrar el intento anterior tras completar el nuevo y los días transcurridos, y SHALL sugerir repetir tras un intervalo que es una convención del producto configurable en el registro.

#### Scenario: Repetir narración
- **WHEN** el usuario repite una narración hecha hace 8 días
- **THEN** el intento nuevo enlaza al anterior y se muestran ambos con "8 días después"

### Requirement: Humor practice and portfolio
Los ejercicios de Humor SHALL registrar el número de alternativas producidas, la técnica y la adecuación al contexto y público, y SHALL NOT pedir ni puntuar risas. El registro de observaciones SHALL crear tarjetas de observación. El portafolio SHALL listar observaciones, premisas y chistes originales y las producciones de los ejercicios de Humor.

#### Scenario: Generación de remates
- **WHEN** el usuario escribe cuatro remates para una premisa
- **THEN** el intento guarda las cuatro alternativas y aparece en el portafolio

#### Scenario: Observación
- **WHEN** registra una observación cotidiana
- **THEN** se crea una tarjeta de tipo observación en Humor

### Requirement: Append-only attempts and evidence
Cada intento SHALL guardarse como registro inmutable con método, tarjetas, respuesta, rúbrica, resultado, dimensión, duración y fecha. Un intento sobre una tarjeta SHALL registrar evidencia en ella: de recuperación con su resultado si el método es de recuperación o elección, y de práctica en los demás.

#### Scenario: Intento inmutable
- **WHEN** se intenta modificar o borrar un intento guardado
- **THEN** la base de datos lo rechaza

#### Scenario: Evidencia en la tarjeta
- **WHEN** el usuario acierta una recuperación de forma
- **THEN** la tarjeta tiene una nueva evidencia de recuperación acertada con esa fecha

### Requirement: Capability records per domain
El sistema SHALL resumir los intentos por dominio y dimensión de capacidad (número, aciertos, parciales, fallos, última fecha) y SHALL separar recuperaciones inmediatas de demoradas según una convención documentada. SHALL NOT calcular una puntuación global ni asignar nivel CEFR.

#### Scenario: Significado y forma por separado
- **WHEN** el usuario acierta 5 recuperaciones de significado y falla 3 de forma
- **THEN** "Conocimiento receptivo" muestra 5 aciertos y "Conocimiento productivo" 3 fallos, sin una cifra combinada

#### Scenario: Demorado
- **WHEN** recupera una tarjeta el mismo día de su intento anterior y otra vez tres días después
- **THEN** el primero cuenta como inmediato y el segundo como demorado

### Requirement: Generic practice interface
La pantalla de práctica SHALL construirse a partir del registro (dominio → método → tarjetas) y renderizar cada ejercicio según su clase de interacción, sin condiciones por dominio, de modo que un dominio personalizado pueda practicar con el motor genérico.

#### Scenario: Dominio personalizado
- **WHEN** el usuario practica en "Filosofía" con el método genérico de autoexplicación
- **THEN** el ejercicio se muestra con el mismo componente estructurado que usan los demás dominios
