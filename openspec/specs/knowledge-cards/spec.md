# knowledge-cards Specification

## Purpose

Tarjetas de conocimiento con identidad, contenido, aprendizaje, procedencia y aplicación; tipos por dominio extensibles como datos; fechas históricas; estados basados en evidencia y versiones inmutables.

## Requirements

### Requirement: General card structure
Toda tarjeta SHALL tener identidad (identificador único estable, título, dominio, subcategoría opcional del catálogo del dominio, tipo, etiquetas, fechas de creación y modificación en UTC) y SHALL admitir las secciones de contenido, aprendizaje, procedencia y aplicación. Solo título, dominio y tipo SHALL ser obligatorios.

#### Scenario: Tarjeta mínima
- **WHEN** el usuario crea una tarjeta con título "Hindsight bias", dominio Retórica y tipo "Falacia" sin más campos
- **THEN** se guarda con estado "Capturado", fecha de creación y un identificador único

### Requirement: Card content, learning and application fields
La tarjeta SHALL admitir: contenido (definición breve, explicación detallada, explicación con mis palabras, ejemplos, contexto, notas, conceptos relacionados); aprendizaje (estado, dificultad 1–5, confianza 1–5, preguntas, tareas de práctica, estado de repaso, último y próximo repaso); aplicación (ejemplo personal, aplicación real, en escritura, en conversación, habilidades relacionadas).

#### Scenario: Campos fuera de rango
- **WHEN** la dificultad es 7
- **THEN** el sistema rechaza el guardado indicando el campo y el rango 1–5

#### Scenario: Último repaso derivado
- **WHEN** el usuario registra un intento de recuperación
- **THEN** el último repaso de la tarjeta pasa a ser la fecha de ese intento

### Requirement: Extensible card types
Los tipos de tarjeta SHALL ser datos: cada tipo pertenece a un dominio o a todos, y define sus campos específicos (clave, etiqueta y clase: texto, texto largo, lista, URL, fecha histórica, valoración 1–5 u opción de una lista). Los campos del enunciado que ya existen en la estructura general (contexto, ejemplos, definición, fuentes) SHALL usar el campo general. Los tipos genéricos nota, idea útil y observación personal SHALL estar disponibles en cualquier dominio.

#### Scenario: Campos según el tipo
- **WHEN** el usuario elige el tipo "Phrasal verb" en Inglés
- **THEN** el editor muestra los campos generales más los de inglés, y el registro solo admite los valores de su lista

#### Scenario: Dominio personalizado
- **WHEN** existe el dominio personalizado "Filosofía" sin tipos propios
- **THEN** el usuario puede crear tarjetas en él con los tipos genéricos

### Requirement: English card types
El dominio Inglés SHALL ofrecer los tipos palabra, expresión, idiom, phrasal verb, colocación, regla gramatical, patrón de pronunciación, error común, patrón de conversación y expresión para contar historias, con los campos texto en inglés, significado en español, frases de ejemplo, colocaciones, pronunciación, audio (referencia), registro, expresiones similares y ejemplo propio.

#### Scenario: Idiom completo
- **WHEN** el usuario crea el idiom "break the ice" con significado, registro informal y dos frases de ejemplo
- **THEN** la ficha muestra todos esos campos

### Requirement: History card types
El dominio Historia SHALL ofrecer los tipos acontecimiento, persona, civilización, imperio, concepto histórico, proceso, fuente primaria, fuente secundaria, interpretación y entrada de cronología, con los campos fecha o rango, ubicación, periodo, actores principales, antecedentes, causas, consecuencias, relevancia histórica, fuentes e interpretaciones en disputa.

#### Scenario: Acontecimiento con causas
- **WHEN** el usuario crea el acontecimiento "Batalla de Maratón" con causas y consecuencias en forma de lista
- **THEN** se guardan como listas y se muestran en orden

### Requirement: Rhetoric card types
El dominio Retórica SHALL ofrecer los tipos técnica retórica, argumento, falacia, recurso persuasivo, discurso, tema de debate y principio de comunicación, con los campos definición, propósito, estructura, ejemplo, contraejemplo, contexto, cuándo es útil, cuándo es inapropiado y aplicación personal.

#### Scenario: Falacia con contraejemplo
- **WHEN** el usuario crea la falacia "Hombre de paja" con ejemplo y contraejemplo
- **THEN** la ficha distingue ejemplo y contraejemplo

### Requirement: Humor card types
El dominio Humor SHALL ofrecer los tipos técnica, observación, premisa, remate, chiste, historia, callback, juego de palabras y ejercicio de improvisación, con los campos setup, remate, técnica, contexto, público objetivo, versiones alternativas, notas de interpretación, valoración personal y reacción del público (opcional).

#### Scenario: Chiste con versiones
- **WHEN** el usuario guarda un chiste con setup, remate y dos versiones alternativas
- **THEN** las versiones alternativas se guardan como lista

### Requirement: Custom card types
El usuario SHALL poder crear tipos de tarjeta personalizados (para un dominio o para todos) con su propia lista de campos, y editarlos añadiendo campos, renombrando etiquetas o retirando campos. Retirar un campo SHALL ocultarlo del editor sin borrar los valores ya guardados. Los nombres de tipo duplicados en el mismo ámbito (sin distinguir mayúsculas ni acentos) SHALL rechazarse.

#### Scenario: Tipo propio
- **WHEN** el usuario crea en Filosofía el tipo "Argumento filosófico" con campos "Premisas" (lista) y "Objeciones" (texto largo)
- **THEN** puede crear tarjetas de ese tipo y los campos aparecen en el editor

#### Scenario: Retirar un campo con datos
- **WHEN** el usuario retira "Objeciones" de un tipo con tarjetas que lo usan
- **THEN** el campo deja de mostrarse al editar, y los valores anteriores siguen en la ficha (como campo retirado) y en el historial

### Requirement: Historical dates
Los campos de fecha histórica SHALL admitir: fecha exacta (año, mes y día opcionales), rango, años antes de Cristo, precisión (día, mes, año, década, siglo) y certeza (segura, aproximada, incierta, disputada), más un texto libre de presentación y notas. Ninguna tarjeta SHALL estar obligada a tener fecha exacta.

#### Scenario: Fecha aproximada a.C.
- **WHEN** el usuario indica "c. 490 a.C.", certeza aproximada
- **THEN** se guarda como año −490 aproximado y se muestra "c. 490 a.C."

#### Scenario: Fecha disputada con rango
- **WHEN** el usuario indica un rango 1450–1460 con certeza "disputada" y una nota
- **THEN** se guarda el rango con la certeza y la nota, y el inicio del rango sirve para ordenar

#### Scenario: Rango inválido
- **WHEN** el final del rango es anterior al inicio
- **THEN** el sistema rechaza el guardado

### Requirement: Provenance
El usuario SHALL poder añadir a una tarjeta referencias que enlazan una fuente reutilizable (tipo, título, autor, URL, editorial o canal, fecha de publicación, notas de fiabilidad) con datos de la cita (página, marca de tiempo del vídeo, fragmento o transcripción aportada por el usuario, fecha de captura, notas). La app SHALL guardar las URL como texto sin descargar su contenido.

#### Scenario: Libro con página
- **WHEN** el usuario añade la fuente libro "SPQR" de Mary Beard con página 112 y un fragmento
- **THEN** la ficha muestra la referencia con libro, autor, página y fragmento

#### Scenario: Vídeo con minuto
- **WHEN** el usuario añade una fuente vídeo con URL y marca 00:12:30
- **THEN** se guarda la marca como 750 segundos y se muestra como 12:30

### Requirement: Provenance is never deleted
Quitar una referencia de una tarjeta SHALL marcarla como retirada sin borrar el registro de la fuente ni de la referencia.

#### Scenario: Retirar una referencia
- **WHEN** el usuario quita una referencia de la tarjeta
- **THEN** deja de mostrarse como activa, sigue en el historial y la fuente sigue disponible para otras tarjetas

### Requirement: Examples, questions and related concepts
El usuario SHALL poder guardar en una tarjeta varios ejemplos (ejemplo, contraejemplo, frase de ejemplo con traducción opcional, ejemplo propio), preguntas con respuesta opcional, tareas de práctica, enlaces a otras tarjetas como conceptos relacionados (bidireccionales) y conceptos relacionados en texto libre. Quitar cualquiera de ellos SHALL archivarlo, no borrarlo.

#### Scenario: Ejemplos y relación
- **WHEN** el usuario añade dos frases de ejemplo a "break the ice" y la relaciona con "small talk"
- **THEN** ambas tarjetas muestran la relación y los ejemplos quedan guardados

### Requirement: Evidence-based knowledge statuses
Los estados SHALL ser, en orden: Capturado, Necesita organización, En comprensión, Practicado, Recuperado, Aplicado, Consolidando, Consolidado. Cada uno SHALL representar un tipo de evidencia y el sistema SHALL permitir subir a un estado solo si la evidencia registrada lo respalda. Bajar SHALL estar siempre permitido con un motivo. Cada cambio SHALL quedar en un historial inmutable (estado anterior, nuevo, motivo, resumen de evidencia, fecha).

#### Scenario: Consolidado sin evidencia
- **WHEN** el usuario intenta marcar como Consolidado una tarjeta con una sola recuperación acertada
- **THEN** el sistema lo rechaza y enumera la evidencia que falta (días distintos, intervalo, aplicación)

#### Scenario: Consolidado con evidencia
- **WHEN** la tarjeta tiene recuperaciones acertadas el día 1, 8 y 25, la última acertada, y una aplicación registrada
- **THEN** el usuario puede marcarla como Consolidado y el cambio queda en el historial de estados

### Requirement: Status evidence rules
Por defecto SHALL exigirse: En comprensión, explicación propia; Practicado, una práctica; Recuperado, una recuperación acertada; Aplicado, una aplicación; Consolidando, aciertos en 2 días distintos; Consolidado, aciertos en 3 días distintos que abarquen ≥ 21 días, el último acertado y una aplicación. Capturado y Necesita organización no exigen nada. Los umbrales son convenciones configurables; el principio: [ROEDIGER-KARPICKE-2006], [CEPEDA-2006], [DUNLOSKY-2013].

#### Scenario: Comprensión
- **WHEN** el usuario intenta pasar a "En comprensión" sin explicación propia
- **THEN** el sistema lo rechaza indicando que falta la explicación con sus palabras

### Requirement: Automatic consolidation regression
Si se registra una recuperación fallida en una tarjeta Consolidada, el sistema SHALL pasarla a Consolidando y registrar el motivo en el historial de estados.

#### Scenario: Retroceso automático
- **WHEN** una tarjeta Consolidada recibe una recuperación fallida
- **THEN** pasa a Consolidando y el historial registra el motivo

### Requirement: Status options display
El selector de estado SHALL mostrar qué estados permite la evidencia actual y, para los demás, qué evidencia falta.

#### Scenario: Estados disponibles
- **WHEN** el usuario abre el selector de estado
- **THEN** ve qué estados permite su evidencia actual y, para los demás, qué falta

### Requirement: Evidence and application records
El usuario SHALL poder registrar en una tarjeta: prácticas, intentos de recuperación (acertado, parcial, fallido) y aplicaciones (personal, mundo real, escritura, conversación, otra) con descripción y fecha. Estos registros SHALL ser inmutables: no se editan ni se borran; una corrección se registra como un nuevo registro que referencia al corregido. El último repaso SHALL derivarse del último intento de recuperación.

#### Scenario: Aplicación registrada
- **WHEN** el usuario registra que usó "steelmanning" en una reunión
- **THEN** la aplicación aparece en la ficha con fecha y no ofrece opción de borrar

#### Scenario: Corrección
- **WHEN** el usuario corrige la fecha de una aplicación
- **THEN** se crea un registro nuevo que referencia al original y ambos permanecen en el historial

### Requirement: Card versioning and history
Cada creación o edición de una tarjeta SHALL crear una versión inmutable con la instantánea completa (campos del tipo, etiquetas, ejemplos, preguntas y referencias activas), su número y fecha. El usuario SHALL poder ver versiones anteriores y restaurar una, lo que crea una versión nueva sin alterar las anteriores.

#### Scenario: Editar conserva la versión anterior
- **WHEN** el usuario cambia la definición de una tarjeta y guarda
- **THEN** existen las versiones 1 y 2 y la 1 conserva la definición original

#### Scenario: Restaurar
- **WHEN** el usuario restaura la versión 1 de una tarjeta en versión 3
- **THEN** se crea la versión 4 con el contenido de la 1 y las versiones 1–3 no cambian

### Requirement: No deletion of knowledge history
Las tarjetas SHALL archivarse en lugar de borrarse, y la base de datos SHALL impedir borrar tarjetas, versiones, fuentes, referencias, evidencias, aplicaciones e historial de estados.

#### Scenario: Borrado imposible
- **WHEN** cualquier operación intenta borrar una versión, evidencia o aplicación
- **THEN** la base de datos lo impide

### Requirement: Edit conflict detection
Guardar una edición SHALL rechazarse si la tarjeta cambió desde la versión en la que se basó.

#### Scenario: Conflicto
- **WHEN** se guarda una edición basada en la versión 2 y la tarjeta ya está en la versión 3
- **THEN** el sistema rechaza el guardado con un error de conflicto

### Requirement: Card creation and library entry point
El usuario SHALL poder crear y editar tarjetas en cualquier momento desde una sección "Biblioteca" accesible desde la navegación principal, ver la lista de tarjetas (más recientes primero, filtrable por dominio) y abrir su ficha. El perfil de la Fase 1 SHALL seguir accesible desde la navegación.

#### Scenario: Crear desde la biblioteca
- **WHEN** el usuario pulsa "Nueva tarjeta", elige dominio y tipo y guarda
- **THEN** la tarjeta aparece la primera en la lista y persiste tras reiniciar la app

### Requirement: Learning-engine card types
El dominio Retórica SHALL ofrecer además los tipos afirmación, evidencia, garantía y contraargumento, y el tipo "Argumento" SHALL incluir los campos de Toulmin (afirmación, datos, garantía, respaldo, cualificador, refutación). El dominio Historia SHALL ofrecer además el tipo periodo. Las tarjetas existentes de esos tipos SHALL conservar sus valores.

#### Scenario: Argumento con Toulmin
- **WHEN** el usuario crea un "Argumento" con afirmación, datos, garantía y refutación
- **THEN** la ficha muestra los seis campos de Toulmin y los no rellenados quedan vacíos

#### Scenario: Tarjetas anteriores intactas
- **WHEN** se aplica la migración sobre una base con argumentos creados en la Fase 2
- **THEN** sus campos anteriores conservan sus valores

### Requirement: Card questions are retrieval prompts
Las preguntas de una tarjeta SHALL ser preguntas de recuperación (capacidad `retrieval-prompts`). Las preguntas existentes antes de la Fase 8 SHALL migrarse como recuerdo libre de Recuerdo de significado, conservando enunciado, respuesta y fecha. Las tareas de práctica SHALL seguir igual.

#### Scenario: Pregunta migrada
- **WHEN** una tarjeta tenía antes de la Fase 8 la pregunta "¿Cuándo se usa?"
- **THEN** tras actualizar la app aparece como pregunta de recuerdo libre con su respuesta

### Requirement: Computed next review
El próximo repaso de una tarjeta SHALL calcularse como el más próximo de sus preguntas FSRS activas. Fijar a mano una fecha SHALL registrarse como evento "repasar en esta fecha" que adelanta o retrasa todas sus preguntas FSRS a ese día, sin contar como repaso. Una tarjeta sin preguntas FSRS SHALL conservar la fecha manual como recordatorio.

#### Scenario: Fecha calculada
- **WHEN** una tarjeta tiene preguntas con próximo repaso 12 y 20 de diciembre
- **THEN** la tarjeta muestra próximo repaso el 12 de diciembre

### Requirement: Review priority on cards
Cada tarjeta SHALL tener prioridad de repaso Baja, Normal o Alta (Normal por defecto), editable, que la cola diaria usa para ordenar.

#### Scenario: Alta prioridad
- **WHEN** dos preguntas están igual de vencidas y una es de una tarjeta de prioridad Alta
- **THEN** la de prioridad Alta va antes en la cola

### Requirement: Consolidation policy in status rules
Si el tipo de tarjeta tiene política de consolidación (capacidad `review-engine`), Consolidando y Consolidado SHALL exigir, además de las reglas por defecto, los estados de conocimiento de esa política.

#### Scenario: Política por tipo
- **WHEN** una expresión inglesa cumple los días y la aplicación pero no tiene aciertos de recuerdo de forma
- **THEN** no puede pasar a Consolidado y se indica que falta "Recuerdo de forma"

### Requirement: Automatic status from evidence
Tras un acierto registrado, el sistema SHALL subir la tarjeta al estado más alto que respalde su evidencia, con las reglas de estado existentes y un apunte en el historial con motivo automático. El sistema SHALL NOT bajar estados por esta vía ni volver a subir una tarjeta cuyo último cambio fue una bajada.

#### Scenario: Primer recuerdo
- **WHEN** el usuario acierta de memoria el significado de una tarjeta en Capturado
- **THEN** la tarjeta pasa a Recuperado y el historial muestra el motivo automático y la evidencia

#### Scenario: Valoración corregida
- **WHEN** el usuario corrige un repaso de "Otra vez" a "Bien"
- **THEN** la tarjeta sube como si lo hubiera acertado

#### Scenario: Bajada por el usuario
- **WHEN** el usuario baja una tarjeta a Capturado y después la acierta
- **THEN** la tarjeta sigue en Capturado y el selector de estado le permite subirla

### Requirement: Recall needs a hidden answer
"Recuperado" o superior SHALL exigir un acierto sin ver la respuesta: reconocer la tarjeta entre opciones u ordenar hechos que están en pantalla no basta. Esos aciertos SHALL NOT contar tampoco entre los días que pide "Consolidando" o "Consolidado" al subir de forma automática.

#### Scenario: Solo reconocida
- **WHEN** el usuario acierta una tarjeta solo al elegir entre opciones
- **THEN** la tarjeta no llega a Recuperado

#### Scenario: Reconocida varios días
- **WHEN** una tarjeta en Recuperado se acierta otros dos días solo por reconocimiento
- **THEN** sigue en Recuperado
