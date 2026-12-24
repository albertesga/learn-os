# exercise-formats Specification

## Purpose

Formatos de ejercicio que se corrigen solos con las tarjetas del usuario, qué evidencia deja cada uno y la galería que los reúne en Practicar.

## Requirements

### Requirement: Format catalogue
La app SHALL ofrecer dieciséis formatos: los catorce iniciales, "Dilo en inglés" y "Tarea oral", cada uno con su dominio, los datos que necesita y el estado de conocimiento que entrena. Un formato SHALL generarse en el backend desde las tarjetas del usuario y el contenido incluido, sin IA y de forma determinista para una misma semilla.

#### Scenario: Ronda de emparejar
- **WHEN** el usuario abre "Emparejar" con al menos cuatro tarjetas de Inglés con significado
- **THEN** ve cuatro términos y cuatro significados desordenados de sus tarjetas

#### Scenario: Misma semilla
- **WHEN** se genera dos veces "Pistas" con las mismas tarjetas y semilla
- **THEN** las pistas y opciones coinciden

### Requirement: Missing data is explained
Si no hay tarjetas suficientes para un formato, la galería SHALL decir qué falta y ofrecer el tema de la ruta que lo resuelve, y la sesión guiada SHALL elegir otro formato.

#### Scenario: Faltan tarjetas con fecha
- **WHEN** el usuario tiene una sola tarjeta de Historia con fecha y abre "¿Qué fue antes?"
- **THEN** ve que hacen falta al menos dos tarjetas con fecha y un botón al siguiente tema de Historia

### Requirement: Unambiguous options
Las opciones incorrectas SHALL proceder de otras tarjetas del mismo dominio y SHALL NOT tener la misma respuesta que la correcta ni compartir uno de sus significados. Las preguntas de fechas SHALL excluir las tarjetas con fecha disputada o cuyo margen abarque más de una respuesta, y las comparaciones SHALL excluir pares cuyas fechas se solapan. Las pistas y descripciones SHALL ocultar el nombre de la respuesta.

#### Scenario: Fechas solapadas
- **WHEN** dos acontecimientos tienen periodos que se solapan
- **THEN** no aparecen juntos en "¿Qué fue antes?"

#### Scenario: La pista contiene la respuesta
- **WHEN** la definición de la tarjeta "Julio César" incluye "César"
- **THEN** la pista muestra ese nombre tapado

### Requirement: Evidence matches the format
Cada respuesta SHALL registrarse solo como evidencia del estado que entrena su formato. Si la tarjeta tiene una pregunta de ese estado disponible hoy, SHALL registrarse como repaso; si no, SHALL registrarse como intento del método equivalente de `design.md`; los formatos sin equivalente SHALL tratarse como calentamiento y SHALL NOT crear evidencia. Una tarjeta que el usuario aún no ha conocido en una sesión SHALL NOT gastar aquí su primera pregunta.

#### Scenario: Emparejar no es recordar
- **WHEN** el usuario empareja bien "give up" con su significado
- **THEN** la tarjeta gana como mucho evidencia de reconocimiento, nunca de recuerdo o producción

#### Scenario: Tarjeta sin estudiar
- **WHEN** el usuario juega a "Emparejar" con tarjetas de un tema recién añadido
- **THEN** las ve como calentamiento y sus repasos no empiezan todavía

#### Scenario: Calentamiento
- **WHEN** el usuario acierta "Verdadero o falso"
- **THEN** ve el resultado y su explicación, y el historial de la tarjeta no cambia

### Requirement: Local speech
Los formatos de audio SHALL usar solo voces del sistema instaladas en el equipo que funcionen sin red. Si no hay una voz inglesa local, SHALL ocultarse de la sesión guiada y la galería SHALL explicar cómo instalarla. Cada audio SHALL poder repetirse y escucharse más lento.

#### Scenario: Sin voz inglesa
- **WHEN** el sistema no tiene una voz inglesa local
- **THEN** la sesión guiada no propone Dictado ni Escucha y elige, y Practicar indica cómo añadir la voz

### Requirement: Visual practice gallery
Practicar SHALL mostrar los formatos agrupados por dominio con ilustración, nombre y una línea de descripción, y SHALL iniciar una ronda con una pulsación. Repasar, Sesión a medida y Por metodología SHALL seguir disponibles en la misma sección.

#### Scenario: Empezar una ronda
- **WHEN** el usuario pulsa "¿En qué siglo?"
- **THEN** empieza una ronda con sus tarjetas de Historia sin elegir metodología ni tarjetas

### Requirement: Accessible interactions
Todo formato SHALL poder completarse con teclado y sin arrastrar, SHALL anunciar el resultado a lectores de pantalla y SHALL NOT exigir tiempo límite para contestar, salvo los de hablar con temporizador.

#### Scenario: Emparejar con teclado
- **WHEN** el usuario elige un término con Intro y después su pareja con Intro
- **THEN** la pareja queda formada y se anuncia si es correcta

### Requirement: Plausible options
Las opciones incorrectas y las parejas que completan un tablero SHALL elegirse entre las tarjetas del mismo tipo más cercanas en el camino, y solo si no bastan, entre las demás. Los formatos que ordenan o comparan fechas SHALL usar antes tarjetas que el usuario ya conoce.

#### Scenario: Verdadero o falso de Historia
- **WHEN** se pregunta por "Dinastía Tang" con la biblioteca completa
- **THEN** la definición falsa pertenece a una tarjeta cercana del camino, no a una de otra época cualquiera

#### Scenario: Ordenar lo aprendido
- **WHEN** el usuario ya conoce ocho hechos con fechas que no se solapan
- **THEN** la línea de tiempo se compone solo con hechos conocidos

### Requirement: Speaking tasks
"Tarea oral" SHALL mostrar la situación, la pregunta en inglés, los puntos que cubrir y expresiones útiles; dar tiempo para preparar y para hablar, ambos con cronómetro que se puede pausar o saltar; y solo después enseñar una respuesta modelo que se puede escuchar si hay voz inglesa. SHALL ofrecer repetirla en menos tiempo. El usuario SHALL revisarse con la rúbrica oral, sin nota ni nivel, y el intento SHALL guardarse como producción oral. La app SHALL NOT grabar audio.

#### Scenario: Hacer la tarea
- **WHEN** el usuario termina de hablar
- **THEN** ve la respuesta modelo y el botón para repetirla más corta, y al seguir, los criterios para revisarse

#### Scenario: Modelo oculto
- **WHEN** el usuario todavía está preparando o hablando
- **THEN** la respuesta modelo no aparece

#### Scenario: Desde Practicar
- **WHEN** el usuario pulsa "Tarea oral" en la galería
- **THEN** empieza una tarea, y otra ronda puede proponer una distinta

### Requirement: Say it in English
"Dilo en inglés" SHALL mostrar la traducción de una frase de ejemplo y pedir decirla entera en voz alta antes de ver la frase original. SHALL ser un calentamiento y SHALL NOT crear evidencia.

#### Scenario: Decir y comparar
- **WHEN** el usuario dice la frase y pulsa "Ver respuesta"
- **THEN** ve la frase en inglés, puede escucharla e indica si le salió, y el historial de la tarjeta no cambia
