## ADDED Requirements

### Requirement: Shared deterministic session planning
El sistema SHALL planificar una sesión Walk & Talk a partir de una plantilla, un dominio, una duración de 10, 20, 30, 45 o 60 minutos, una semilla y las tarjetas del usuario, sin LLM ni red, con el mismo resultado en escritorio y móvil para las mismas entradas.

#### Scenario: Duración no permitida
- **WHEN** se pide una sesión de 25 minutos
- **THEN** se rechaza indicando las duraciones permitidas

#### Scenario: Misma semilla
- **WHEN** se planifica dos veces "Paseo completo" de Historia, 20 minutos, con la misma semilla y tarjetas
- **THEN** se obtienen las mismas etapas, prompts y orden

#### Scenario: Reparto de minutos
- **WHEN** se planifica "Paseo completo" de 30 minutos
- **THEN** los minutos de las cinco etapas suman 30 y siguen los pesos 2/3/2/2/1 como convención del producto

### Requirement: Walk & Talk modes per domain
Cada modo SHALL estar enlazado a un método de práctica existente y generar un guion hablado con sus tarjetas. Inglés SHALL ofrecer recuerdo de palabra, español→inglés, construcción de frases, expresiones, storytelling, conversación, escuchar y responder y narración repetida; Historia, Retórica y Humor SHALL ofrecer los modos de la fase.

#### Scenario: Español a inglés
- **WHEN** el modo "Del español al inglés" usa la tarjeta "romper el hielo → break the ice"
- **THEN** el guion dice "romper el hielo" en voz española, deja pensar y solo después dice "break the ice" en voz inglesa

#### Scenario: Faltan tarjetas
- **WHEN** "Reconstruir la cronología" necesita tres tarjetas con fecha y hay una
- **THEN** el modo no se usa y la sesión incluye un aviso con lo que falta

#### Scenario: Nivel y tema
- **WHEN** el usuario elige nivel B1 y el tema "viajes"
- **THEN** se priorizan tarjetas del tema y los tiempos de respuesta siguen la convención de nivel B, sin asignar ni certificar nivel

### Requirement: Screen-free session control
El controlador SHALL permitir pausar de inmediato, reanudar, repetir, repetir más despacio, saltar, pasar a solo escuchar y parar, y SHALL NOT empezar a grabar sin confirmación del usuario salvo que haya activado la escucha automática.

#### Scenario: Pausa inmediata
- **WHEN** llega PAUSE mientras se habla un prompt
- **THEN** el efecto es detener la voz y la grabación, y RESUME repite el segmento interrumpido desde el principio

#### Scenario: Ahora no puedo hablar
- **WHEN** el usuario indica "ahora no" en un prompt que pide respuesta
- **THEN** el prompt se marca como saltado por seguridad y la sesión sigue en modo solo escuchar hasta que el usuario vuelva a activar las respuestas

#### Scenario: Confirmación antes de grabar
- **WHEN** termina de leerse un prompt con la escucha automática desactivada
- **THEN** la sesión espera la confirmación (botón o auricular) antes de grabar

### Requirement: Spoken assessment rules
La evaluación de Inglés SHALL registrar por separado vocabulario, fluidez, claridad, gramática e inteligibilidad, con referencia CEFR opcional y cualitativa que nunca asigna nivel. Retórica SHALL usar las rúbricas de su método y Humor la rúbrica más una reflexión. El resultado SHALL derivarse con la regla de rúbrica del producto.

#### Scenario: Dimensiones de Inglés
- **WHEN** el usuario marca vocabulario sí, fluidez en parte y el resto sí
- **THEN** el resultado es parcial y cada dimensión queda separada

#### Scenario: Sin evaluación automática de pronunciación
- **WHEN** existe una transcripción automática
- **THEN** no se calcula ninguna nota de pronunciación ni de nivel a partir de ella

### Requirement: Speech adapter locality
Los adaptadores de reconocimiento SHALL declarar si transcriben en el dispositivo, fuera de él, de forma manual o no transcriben, y la interfaz SHALL mostrar ese texto.

#### Scenario: Externa
- **WHEN** el adaptador activo declara `external`
- **THEN** el texto es "Transcripción externa (servicio del sistema)"
