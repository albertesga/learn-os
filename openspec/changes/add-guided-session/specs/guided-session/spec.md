## ADDED Requirements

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

### Requirement: Four-step flow
Una sesión con material nuevo SHALL seguir los pasos Conoce (ver la tarjeta con su ejemplo), Reconoce (elegir o emparejar), Recuerda (responder sin ver la respuesta) y Usa (una producción propia breve). Un paso sin material SHALL omitirse. El primer día de una tarjeta SHALL preguntarse solo por reconocimiento y significado, como exige el motor de repaso.

#### Scenario: Sesión de 12 minutos
- **WHEN** hay material nuevo y repasos en Inglés
- **THEN** la sesión recorre Conoce, Reconoce, Recuerda y Usa, con los repasos mezclados en Recuerda

#### Scenario: Solo repasos
- **WHEN** no quedan tarjetas nuevas en el dominio
- **THEN** la sesión empieza en Recuerda y termina en Usa

### Requirement: No repetitive questioning
Una sesión SHALL hacer como máximo dos preguntas puntuadas por tarjeta, de estados de conocimiento distintos y nunca consecutivas. Un fallo SHALL volver a aparecer una vez al final como práctica, y ese segundo intento SHALL NOT registrarse como repaso.

#### Scenario: Fallo
- **WHEN** el usuario falla "run out of"
- **THEN** ve la respuesta correcta, se registra "Otra vez" y la pregunta reaparece una vez antes de terminar

### Requirement: Answer checking
La respuesta SHALL permanecer oculta hasta el intento o "No lo sé" [ROEDIGER-KARPICKE-2006]. La corrección de respuestas escritas SHALL hacerse en el backend ignorando mayúsculas, tildes, artículos iniciales y aclaraciones entre paréntesis, SHALL aceptar cualquiera de los significados separados de la tarjeta y una errata leve, y SHALL permitir al usuario corregir el veredicto. Las respuestas de recuerdo libre SHALL autoevaluarse en tres opciones, y las producciones propias (frase, minuto hablado, remates) SHALL revisarse con los criterios del método, sin nota.

#### Scenario: Errata leve
- **WHEN** la respuesta esperada es "to run out of" y el usuario escribe "run out off"
- **THEN** cuenta como acierto y se muestra la forma correcta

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
- **THEN** al abrirla se cierra con su tiempo registrado y no bloquea una nueva

### Requirement: Honest summary
Al terminar SHALL mostrarse qué se recordó sin mirar, qué tarjetas nuevas empezaron, cuándo vuelve la más próxima y el avance de un objetivo activo afectado, si lo hay. SHALL NOT mostrar rachas, puntos, niveles ni una nota global.

#### Scenario: Fin de sesión
- **WHEN** el usuario termina con 4 aciertos de 6
- **THEN** ve "Has recordado 4 de 6 sin mirar", el próximo repaso y las opciones "Otra sesión corta" y "Terminar por hoy"

### Requirement: Keyboard and focus
La sesión SHALL poder completarse solo con teclado, con números para elegir opciones, Intro para comprobar y seguir, y Escape para salir.

#### Scenario: Solo teclado
- **WHEN** el usuario pulsa 2 y después Intro en una pregunta de opciones
- **THEN** se elige y comprueba la segunda opción y el foco pasa a "Seguir"
