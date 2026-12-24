# guided-session Specification

## Purpose

Sesión guiada de un solo botón: qué incluye, en qué orden, cómo se corrigen y se guardan las respuestas y qué resume al terminar.

## Requirements

### Requirement: One-action start
Desde Hoy, el usuario SHALL poder empezar a estudiar con una sola pulsación. La duración propuesta SHALL ser la opción (5, 12 o 20 min) más cercana al tiempo diario del perfil, y dominio y duración SHALL poder cambiarse antes de empezar.

#### Scenario: Empezar
- **WHEN** el usuario abre la app y pulsa "Empezar sesión"
- **THEN** ve el primer paso de la sesión sin formularios intermedios

#### Scenario: Otro dominio
- **WHEN** el plan sugiere Inglés y el usuario elige Historia en Hoy
- **THEN** la sesión se compone con el siguiente tema de Historia y sus repasos

### Requirement: Deterministic composition
La sesión SHALL componerse en el backend, sin IA y de forma determinista para los mismos datos, dominio, duración y semilla. SHALL incluir los repasos vencidos del dominio en el orden de la cola y las siguientes tarjetas nuevas de la ruta, y SHALL respetar los límites diarios de repasos, minutos y preguntas nuevas del motor de repaso.

#### Scenario: Mismos datos
- **WHEN** se compone dos veces la misma sesión con la misma semilla
- **THEN** los pasos y su orden son idénticos

#### Scenario: Mucho atraso
- **WHEN** las preguntas vencidas superan el máximo diario
- **THEN** la sesión no introduce tarjetas nuevas y lo explica en una línea

#### Scenario: Límite de nuevas agotado
- **WHEN** el usuario ya introdujo hoy el máximo de preguntas nuevas
- **THEN** la siguiente sesión contiene solo repasos y práctica

#### Scenario: Nada pendiente hoy
- **WHEN** no quedan repasos ni preguntas nuevas para hoy y el usuario empieza otra sesión
- **THEN** practica tarjetas que ya ha estudiado, sin que cambien sus repasos, y no ve tarjetas reservadas para otro día

#### Scenario: Nada que practicar
- **WHEN** el límite de hoy está agotado y el dominio elegido no tiene ninguna tarjeta estudiada
- **THEN** Hoy lo explica y no deja empezar una sesión vacía

### Requirement: Four-step flow
Una sesión con material nuevo SHALL seguir los pasos Conoce (ver la tarjeta con su ejemplo), Reconoce (elegir o emparejar), Recuerda (responder sin ver la respuesta) y Usa (una producción propia breve). Un paso sin material SHALL omitirse. El primer día de una tarjeta SHALL preguntarse solo por reconocimiento y significado, como exige el motor de repaso.

#### Scenario: Sesión de 12 minutos
- **WHEN** hay material nuevo y repasos en Inglés
- **THEN** la sesión recorre Conoce, Reconoce, Recuerda y Usa, con los repasos mezclados en Recuerda

#### Scenario: Solo repasos
- **WHEN** no quedan tarjetas nuevas en el dominio
- **THEN** la sesión empieza en Recuerda y termina en Usa

### Requirement: No repetitive questioning
Una sesión SHALL hacer como máximo dos preguntas puntuadas por tarjeta, de estados de conocimiento distintos y nunca consecutivas. Un fallo SHALL volver a aparecer una vez al final como práctica, y ese segundo intento SHALL NOT registrarse como repaso. En Emparejar, la pareja fallada SHALL reintentarse en el propio tablero y contar como fallo.

#### Scenario: Fallo
- **WHEN** el usuario falla "run out of"
- **THEN** ve la respuesta correcta, se registra "Otra vez" y la pregunta reaparece una vez antes de terminar

### Requirement: Answer checking
La respuesta SHALL permanecer oculta hasta el intento o "No lo sé" [ROEDIGER-KARPICKE-2006]. Las respuestas de recuerdo libre SHALL autoevaluarse en tres opciones, y las producciones propias (frases, minuto hablado, remates) SHALL revisarse con los criterios del método, sin nota. Solo SHALL pedirse escribir en inglés lo que es inglés: el resto se recuerda y se compara.

#### Scenario: Recuerdo libre
- **WHEN** la sesión pregunta a qué hecho de Historia corresponde una descripción
- **THEN** el usuario responde de memoria, ve la respuesta y elige "No me salió", "A medias" o "Me salió"

### Requirement: Written answers
La corrección de respuestas escritas SHALL hacerse en el backend ignorando mayúsculas, tildes, artículos iniciales y aclaraciones entre paréntesis. SHALL aceptar cualquiera de los significados separados de la tarjeta y una errata leve, pero no un trozo de una frase ni otra partícula, cifra o número romano. El usuario SHALL poder corregir el veredicto en los dos sentidos.

#### Scenario: Errata leve
- **WHEN** la respuesta esperada es "to get along with" y el usuario escribe "get alnog with"
- **THEN** cuenta como acierto, se muestra la forma correcta y puede responder "No era eso"

#### Scenario: Otra partícula
- **WHEN** la respuesta esperada es "run out of" y el usuario escribe "run out off"
- **THEN** cuenta como fallo y se muestra la forma correcta

#### Scenario: Parte de una frase
- **WHEN** la respuesta esperada es "¿Puedes repetirlo, por favor?" y el usuario escribe "por favor"
- **THEN** cuenta como fallo

#### Scenario: Sinónimo válido
- **WHEN** el usuario escribe un significado correcto que la tarjeta no recoge y pulsa "Mi respuesta era válida"
- **THEN** se registra como acierto

### Requirement: Saved as you go
Cada respuesta SHALL guardarse al darla con el historial inmutable existente. La sesión SHALL registrarse como sesión de estudio con su tiempo activo, de modo que cuente en el tiempo de hoy, el calendario y las analíticas. Salir a mitad SHALL conservar lo respondido.

#### Scenario: Salir a mitad
- **WHEN** el usuario responde 5 de 12 preguntas y sale
- **THEN** los 5 repasos y el tiempo quedan guardados y al volver puede empezar otra sesión sin pérdida

#### Scenario: Sesión abierta
- **WHEN** la app se cerró con una sesión en marcha
- **THEN** al abrirla se cierra con el tiempo hasta la última respuesta y no bloquea una nueva

### Requirement: Honest summary
Al terminar SHALL mostrarse qué se recordó sin mirar (separando las tarjetas de otros días de las conocidas en esa sesión), qué tarjetas nuevas empezaron, cuándo vuelve la más próxima y el avance de un objetivo activo que la sesión haya movido, si lo hay. SHALL NOT mostrar rachas, puntos, niveles ni una nota global.

#### Scenario: Fin de sesión
- **WHEN** el usuario termina con 4 aciertos de 6
- **THEN** ve "Has recordado 4 de 6 sin mirar", el próximo repaso y las opciones "Otra sesión corta" y "Terminar por hoy"

#### Scenario: Nuevas y de otros días
- **WHEN** 2 de esas 6 preguntas eran de tarjetas conocidas en la misma sesión y acertó una de ellas
- **THEN** ve "De otros días, 3 de 4. De las nuevas de hoy, 1 de 2"

#### Scenario: Objetivo sin cambios
- **WHEN** la sesión no ha hecho avanzar ningún objetivo activo
- **THEN** el resumen no muestra ninguno

### Requirement: Keyboard and focus
La sesión SHALL poder completarse solo con teclado, con números para elegir opciones, Intro para comprobar y seguir, y Escape para salir.

#### Scenario: Solo teclado
- **WHEN** el usuario pulsa 2 y después Intro en una pregunta de opciones
- **THEN** se elige y comprueba la segunda opción y el foco pasa a "Seguir"

### Requirement: The card's own questions
En Recuerda, una tarjeta con preguntas propias SHALL preguntarse con ellas, como máximo una por sesión y empezando por una distinta según la tarjeta. La pregunta genérica SHALL usarse solo si la tarjeta no tiene preguntas propias. Las tarjetas cuya respuesta se escribe en inglés SHALL conservar la traducción que se corrige sola. Las preguntas nuevas de tarjetas de otros días SHALL alternar estados de conocimiento.

#### Scenario: Preguntas distintas en una sesión
- **WHEN** el usuario conoce cuatro tarjetas nuevas de Historia con tres preguntas propias cada una
- **THEN** Recuerda no les hace a todas la misma pregunta y ninguna es "¿Qué es o quién es…?"

#### Scenario: Otro día
- **WHEN** la tarjeta "Sócrates" ya tuvo su primera pregunta otro día
- **THEN** una sesión posterior le hace como máximo una de sus otras preguntas propias

#### Scenario: Tarjeta sin preguntas propias
- **WHEN** el usuario crea una tarjeta de Humor sin preguntas
- **THEN** la sesión usa la pregunta genérica

### Requirement: Production uses what was just learned
Usa SHALL apoyarse en una tarjeta de la sesión siempre que el dominio lo permita. En Retórica SHALL proponer usar un recurso de la sesión y, si la sesión trata un tema de debate, SHALL usarlo como tesis del minuto; un tema de debate SHALL NOT proponerse como recurso de apoyo. En Humor SHALL proponer una técnica de la sesión o, si no hay, una ya conocida.

#### Scenario: Minuto de Retórica
- **WHEN** la sesión presenta "Efecto ancla" y "Coste hundido"
- **THEN** el minuto hablado propone apoyarse en una de las dos

#### Scenario: Tema de debate
- **WHEN** la sesión presenta la tarjeta "¿Votar debería ser obligatorio?"
- **THEN** esa es la tesis del minuto hablado

### Requirement: English sessions end speaking
En Inglés, Usa SHALL ser una tarea oral cuando haya una para los temas de la sesión o el nivel declarado sea B1 o superior. SHALL preferir una tarea del tema de las tarjetas nuevas y después de los temas repasados. El tiempo de habla SHALL depender de la duración de la sesión. La sesión de 20 minutos SHALL pedir además dos frases escritas. Sin tarea adecuada, SHALL mantenerse la producción escrita.

#### Scenario: Sesión con un tema del programa
- **WHEN** el usuario hace una sesión de 12 minutos con tarjetas nuevas de "Defender una opinión"
- **THEN** el último paso es una tarea oral de ese tema con 75 segundos para hablar

#### Scenario: Sesión larga
- **WHEN** la sesión de Inglés es de 20 minutos
- **THEN** Usa pide dos frases escritas y después una tarea oral de 90 segundos

#### Scenario: Principiante
- **WHEN** el perfil no declara nivel y la sesión es de "Supervivencia"
- **THEN** la sesión termina con dos frases escritas

### Requirement: Warm-ups that match the level
En Reconoce, con nivel de Inglés declarado B1 o superior, la sesión SHALL usar "Dilo en inglés" en lugar de "Ordena la frase".

#### Scenario: Nivel B1
- **WHEN** el perfil declara B1 en Inglés y hay tarjetas nuevas con ejemplo traducido
- **THEN** los calentamientos incluyen "Dilo en inglés" y nunca "Ordena la frase"
