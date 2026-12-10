## ADDED Requirements

### Requirement: Audio-only session
El usuario SHALL poder empezar una sesión Walk & Talk eligiendo dominio, plantilla y duración, y completarla sin leer la pantalla: los prompts e instrucciones SHALL leerse en voz alta con la voz del sistema, sin servicios en la nube ni LLM.

#### Scenario: Empezar y escuchar
- **WHEN** el usuario empieza "Paseo completo" de Inglés de 10 minutos
- **THEN** la app anuncia la etapa en voz alta y lee el primer prompt

#### Scenario: Sin voces
- **WHEN** el sistema no ofrece ninguna voz para el idioma
- **THEN** la app lo avisa y muestra el prompt en texto grande

### Requirement: Speech output settings
El usuario SHALL poder elegir voz por idioma, velocidad y pausa para pensar, y SHALL poder repetir el último prompt o la frase objetivo más despacio.

#### Scenario: Repetir más despacio
- **WHEN** el usuario pulsa "Más despacio" durante "Escuchar y responder"
- **THEN** la frase en inglés se repite a menor velocidad

### Requirement: Recording responses
Las respuestas SHALL poder grabarse y guardarse localmente, con o sin transcripción. La grabación SHALL empezar solo tras confirmar, salvo escucha automática activada.

#### Scenario: Grabar sin transcribir
- **WHEN** el usuario responde y termina
- **THEN** la grabación queda guardada con su duración y la respuesta indica "Sin transcripción"

#### Scenario: Micrófono denegado
- **WHEN** macOS deniega el micrófono
- **THEN** la sesión sigue en modo solo escuchar y explica cómo activarlo en Ajustes del Sistema

### Requirement: Pause, resume and hands-free controls
La sesión SHALL pausarse al instante con botón, tecla Espacio o tecla multimedia/auricular cuando esté disponible, y reanudarse repitiendo el segmento interrumpido.

#### Scenario: Pausa y reanudar
- **WHEN** el usuario pausa durante una grabación y reanuda
- **THEN** la grabación parcial se descarta y el prompt se vuelve a leer

### Requirement: Transcript locality label
La revisión SHALL mostrar en cada respuesta si la transcripción es local, externa, manual o inexistente, y SHALL permitir editarla.

#### Scenario: Escribir transcripción
- **WHEN** el usuario escribe la transcripción de una respuesta
- **THEN** queda como "Transcripción manual" y es editable

### Requirement: Spoken evaluation review
Tras la sesión, el usuario SHALL poder escuchar cada respuesta, autoevaluarla con los criterios de su dominio, añadir feedback y ver intentos anteriores del mismo prompt. Inglés SHALL separar vocabulario, fluidez, claridad, gramática e inteligibilidad, con referencia CEFR opcional que avisa de que no certifica nivel.

#### Scenario: Intentos anteriores
- **WHEN** el usuario revisa una narración repetida
- **THEN** ve y puede escuchar el intento anterior con los días transcurridos
