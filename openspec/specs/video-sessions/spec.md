# video-sessions Specification

## Purpose
Ver vídeos con pausas activas configurables: notas, predicción, recuperación y actividades por dominio, sin IA y sin crear evidencia de capacidad.

## Requirements

### Requirement: Start a video session
El usuario SHALL poder empezar una sesión de vídeo desde una fuente de vídeo eligiendo dominio, objetivo opcional, modo de pausas (cada N minutos, 2–60, o continuo) y las actividades que se propondrán en las pausas. El intervalo por defecto SHALL ser el de la última sesión o, si no hay, 10 minutos (convención del producto, configurable). SHALL haber como máximo una sesión de vídeo abierta.

#### Scenario: Sesión con pausas
- **WHEN** el usuario empieza una sesión de Historia sobre un documental con pausas cada 8 minutos
- **THEN** la sesión queda activa con ese intervalo y abre el reproductor

#### Scenario: Visionado continuo
- **WHEN** el usuario elige "Continuo"
- **THEN** la sesión no propone pausas y las actividades siguen disponibles en el panel

### Requirement: Session time from events
El tiempo dedicado SHALL calcularse desde eventos append-only (inicio, pausa, reanudación, fin), en segundos, y la sesión SHALL guardar la última posición del vídeo. Al cerrarse la app con la sesión activa, al volver SHALL quedar pausada en el último evento registrado.

#### Scenario: Pausa manual
- **WHEN** el usuario ve 10 minutos, pausa 5 y ve 7 más antes de terminar
- **THEN** el tiempo dedicado es 17 minutos

### Requirement: Configurable pause prompts
Con un intervalo configurado, al alcanzar cada múltiplo del intervalo desde la última pausa la app SHALL proponer una actividad del conjunto elegido. En vídeo local SHALL pausar el vídeo; en YouTube y externos SHALL mostrar un aviso no bloqueante según el reloj de visionado. El usuario SHALL poder posponer, saltar o pasar a continuo en cualquier momento, y saltar una pausa SHALL NOT registrar una actividad.

#### Scenario: Pausa en vídeo local
- **WHEN** el intervalo es 8 minutos y la posición llega a 8:00
- **THEN** el vídeo se pausa y aparece la actividad propuesta

#### Scenario: Cambiar a continuo
- **WHEN** el usuario pulsa "Ver sin interrupciones" durante una pausa
- **THEN** no se proponen más pausas en esa sesión

### Requirement: Video notes
El usuario SHALL poder escribir notas en la sesión con el minuto actual (editable u omitible) y tipo: nota, pregunta, concepto o a verificar. Las notas SHALL ser inmutables y retirarlas SHALL archivarlas. Las marcas capturadas durante la sesión SHALL quedar enlazadas a ella.

#### Scenario: Pregunta en el minuto
- **WHEN** el usuario escribe la pregunta "¿Por qué cruzó el Rubicón?" en 25:10
- **THEN** la nota queda guardada como pregunta en 25:10 enlazada a la sesión y a la fuente

### Requirement: Activity catalog as data
Las actividades SHALL definirse como datos (clave, dominio o genérica, nombre, instrucciones, campos de respuesta y rúbrica de autoevaluación opcional de los motores de la Fase 3). El catálogo SHALL incluir las genéricas: pausa y recuerda, predice lo siguiente, explica el concepto actual, identifica argumentos importantes, escribe preguntas, marca momentos clave, resume el tramo y conecta con lo que ya sabes. Los dominios personalizados SHALL ofrecer solo las genéricas.

#### Scenario: Dominio personalizado
- **WHEN** el usuario empieza una sesión de "Filosofía"
- **THEN** se ofrecen las 8 actividades genéricas

### Requirement: English and History video activities
Inglés SHALL ofrecer comprensión oral, extracción de vocabulario, captura de expresiones, observación de pronunciación y resumen oral. Historia SHALL ofrecer línea temporal, personas y acontecimientos, causas y consecuencias, verificación de fuentes e interpretaciones alternativas.

#### Scenario: Vocabulario en inglés
- **WHEN** en una sesión de Inglés el usuario hace "Extracción de vocabulario" en 3:20 con tres palabras
- **THEN** se guarda la actividad con las tres palabras, una por elemento, y el minuto 3:20

#### Scenario: Línea temporal
- **WHEN** en Historia el usuario añade a "Línea temporal" el elemento "49 a. C. — Cruce del Rubicón"
- **THEN** se guarda como elemento de la actividad con su minuto

### Requirement: Rhetoric and Humor video activities
Retórica SHALL ofrecer identificar tesis, identificar pruebas, analizar técnicas persuasivas, reconstruir el discurso e identificar contraargumentos. Humor SHALL ofrecer preparación y remate, análisis del timing, técnicas de humor, callbacks y versiones alternativas.

#### Scenario: Callback
- **WHEN** en Humor el usuario registra un callback en 22:00 con la referencia a 3:15
- **THEN** se guarda la actividad con ambos minutos en su respuesta

### Requirement: Retrieval before review in pause and recall
En "Pausa y recuerda" el usuario SHALL escribir lo que recuerda antes de ver nada; después la app SHALL mostrar sus notas, marcas y segmentos de transcripción del tramo (o "Sin transcripción para este tramo") y pedir autoevaluación (lo principal, parcial, no). La app SHALL NOT generar resúmenes del vídeo. Base: [ROEDIGER-KARPICKE-2006], [DUNLOSKY-2013] (por analogía).

#### Scenario: Revelar tras responder
- **WHEN** el usuario responde en 16:00 tras una pausa en 8:00 y hay segmentos de 9:00 y 12:00
- **THEN** solo tras guardar la respuesta se muestran esos segmentos y sus notas de 8:00–16:00

#### Scenario: Sin transcripción
- **WHEN** el vídeo no tiene transcripción
- **THEN** se muestran solo las notas y marcas del tramo y el texto "Sin transcripción para este tramo"

### Requirement: Prediction check
En "Predice lo siguiente" la predicción SHALL guardarse con su minuto y SHALL poder comprobarse una sola vez más tarde como acertada, parcial o no acertada.

#### Scenario: Comprobar
- **WHEN** el usuario predijo en 10:00 y en 14:00 marca "parcial"
- **THEN** la actividad conserva la predicción y el resultado "parcial", que ya no puede cambiarse

### Requirement: Self-assessment with engine rubrics
Una actividad enlazada a una rúbrica de la Fase 3 SHALL mostrar sus criterios para autoevaluación tras responder. Las respuestas SHALL ser append-only y SHALL NOT crear evidencia de capacidad ni cambiar el estado de tarjetas.

#### Scenario: Rúbrica de contraargumentos
- **WHEN** el usuario completa "Identificar contraargumentos" y marca 2 de los criterios de la rúbrica de contraargumentos
- **THEN** se guardan respuesta y criterios marcados, y no cambia ningún indicador de capacidad

### Requirement: Session works without LLM
Todas las actividades SHALL funcionar sin conexión y sin ningún LLM, con instrucciones, campos y rúbricas deterministas.

#### Scenario: Sin red
- **WHEN** el usuario hace una sesión sobre un vídeo local sin conexión
- **THEN** puede tomar notas, hacer actividades y terminar la sesión

### Requirement: Clock starts when the video opens outside
Al abrir un vídeo web en el navegador durante una sesión, el reloj de visionado SHALL arrancar si estaba parado, y la app SHALL explicar que se use ese reloj para que las pausas lleguen a tiempo.

#### Scenario: Abrir en el navegador
- **WHEN** el usuario pulsa "Abrir en el navegador" con el reloj parado
- **THEN** se abre el vídeo y el reloj empieza a contar
