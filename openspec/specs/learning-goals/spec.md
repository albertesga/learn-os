# learning-goals Specification

## Purpose

Metas de aprendizaje medibles con nivel inicial, objetivo, fecha límite opcional, prioridad, hitos, tarjetas y habilidades relacionadas y un método de medición explícito, sin puntuación global.

## Requirements

### Requirement: Goal definition
El usuario SHALL poder crear metas con título, dominio, nivel inicial (texto libre), objetivo (valor numérico y unidad, o texto si es manual), fecha límite opcional, prioridad (1 baja, 2 normal, 3 alta) y método de medición. Una meta SHALL poder estar activa, pausada, lograda o abandonada, y SHALL NOT borrarse.

#### Scenario: Crear meta de vocabulario
- **WHEN** el usuario crea en Inglés la meta "Aprender 100 expresiones" con método `cards_status` (tipo expresión, estado consolidada), objetivo 100
- **THEN** la meta aparece activa con progreso 0 de 100

#### Scenario: Meta sin fecha
- **WHEN** el usuario deja la fecha límite vacía
- **THEN** la meta se guarda sin fecha y nunca se muestra como retrasada

### Requirement: Milestones
Cada meta SHALL poder tener hitos ordenados, cada uno con título y valor objetivo opcional. Un hito SHALL marcarse como hecho (con fecha) y desmarcarse. Un hito con valor objetivo SHALL mostrarse como alcanzado automáticamente cuando el progreso medido lo alcanza, sin modificar el hito guardado.

#### Scenario: Hito automático
- **WHEN** una meta de 100 expresiones tiene un hito "25 expresiones" y el progreso medido llega a 25
- **THEN** el hito se muestra como alcanzado y sigue siendo desmarcable manualmente

### Requirement: Related cards and skills
Una meta SHALL poder vincularse a tarjetas de la biblioteca y a habilidades del catálogo de práctica (Fase 8). Los vínculos SHALL poder añadirse y quitarse; la tarjeta no se modifica. Si el método de medición usa tarjetas vinculadas, el ámbito SHALL ser exactamente esas tarjetas.

#### Scenario: Ámbito por tarjetas vinculadas
- **WHEN** una meta `cards_status` tiene 12 tarjetas vinculadas y 5 están consolidadas
- **THEN** el progreso es 5 de 12 (o del objetivo definido) y no cuenta otras tarjetas del dominio

### Requirement: Deterministic measurement
El progreso de una meta SHALL calcularse en Rust desde datos existentes con uno de estos métodos: `cards_created`, `cards_status`, `practice_successes` o `manual_checks`. El progreso SHALL ser un valor absoluto respecto del objetivo (p. ej. 37 de 100) y SHALL mostrar cómo se calculó (método, ámbito y fecha de inicio). El sistema SHALL NOT combinar el progreso de varias metas en una única cifra.

#### Scenario: Práctica con éxito
- **WHEN** una meta `practice_successes` (habilidad Speaking, objetivo 5) y el usuario tiene 3 intentos de Speaking correctos desde la fecha de inicio
- **THEN** el progreso es 3 de 5 y la explicación indica los criterios del cálculo

#### Scenario: Sin puntuación global
- **WHEN** el usuario abre la pantalla Metas
- **THEN** cada meta muestra su propio progreso y no existe una puntuación, nivel o porcentaje agregado de todas las metas

### Requirement: Manual checks
Para `manual_checks` el usuario SHALL poder registrar comprobaciones (fecha, nota, % de rúbrica opcional). Las comprobaciones SHALL ser inmutables; una corrección es una comprobación nueva que anula la anterior. El progreso cuenta comprobaciones no anuladas.

#### Scenario: Explicación de 5 minutos
- **WHEN** el usuario registra "Expliqué la caída de Roma en inglés, 5 min" en una meta manual con objetivo 1
- **THEN** la meta pasa a 1 de 1 y puede marcarse como lograda

### Requirement: Goal templates
El sistema SHALL ofrecer en una galería al menos seis plantillas por dominio inicial (Inglés, Historia, Retórica, Humor), medidas solo con los métodos existentes. "Añadir" SHALL crear la meta con los valores visibles en la plantilla y ofrecer deshacer; "Personalizar" SHALL abrir el formulario relleno sin guardar. Una plantilla SHALL NOT crear metas sin una acción del usuario.

#### Scenario: Plantilla de humor
- **WHEN** el usuario pulsa "Personalizar" en la plantilla "Crear 30 observaciones originales" en Humor
- **THEN** el formulario se rellena con método `cards_created` (tipo observación), objetivo 30, y no se guarda hasta confirmar

#### Scenario: Añadir con una pulsación
- **WHEN** el usuario pulsa "Añadir" en "Recordar 50 tarjetas de inglés"
- **THEN** la meta queda activa con objetivo 50 y su progreso actual, y puede deshacerse

#### Scenario: Deshacer
- **WHEN** el usuario pulsa "Deshacer" tras añadir una meta
- **THEN** la meta queda abandonada con su historial, porque las metas no se borran, y deja de verse entre las activas

#### Scenario: Meta ya activa
- **WHEN** el usuario ya tiene activa una meta creada con la misma plantilla
- **THEN** la galería la muestra como añadida y no crea otra

### Requirement: Goal history
Cada edición de una meta (campos, hitos, vínculos, estado) SHALL guardar una instantánea inmutable con la fecha. El historial SHALL poder consultarse.

#### Scenario: Cambio de objetivo
- **WHEN** el usuario cambia el objetivo de 100 a 150
- **THEN** el historial conserva la versión con 100 y la fecha del cambio

### Requirement: Non-punitive deadlines
Una meta con fecha límite SHALL mostrar el ritmo necesario (unidades por semana hasta la fecha) como información. Pasada la fecha sin lograrla, SHALL mostrarse "fecha pasada" con opción de ampliar la fecha, lograrla o abandonarla; SHALL NOT generar alertas repetidas ni penalizaciones.

#### Scenario: Fecha pasada
- **WHEN** una meta no lograda supera su fecha límite
- **THEN** se muestra neutral "fecha pasada" con las tres opciones y sin contador de retraso creciente

### Requirement: Topic goal templates
El sistema SHALL ofrecer una plantilla por cada tema de la ruta con tarjetas en la biblioteca y, en Historia, una por cada época, con objetivo igual al número de tarjetas que tiene ese tema.

#### Scenario: Tema en la biblioteca
- **WHEN** el usuario tiene las 10 tarjetas del tema "Verbos base"
- **THEN** la galería ofrece "Recordar todo el tema «Verbos base»" con objetivo 10

### Requirement: Topic goals include subtopics
Una meta limitada a un tema SHALL contar las tarjetas de ese tema y de todos sus subtemas, cada tarjeta una sola vez.

#### Scenario: Época completa
- **WHEN** el usuario añade "Recordar toda la época «Roma»" y sus tres etapas suman 12 tarjetas en la biblioteca, 5 de ellas recuperadas
- **THEN** la meta muestra 5 de 12

### Requirement: Goals about using count real uses
Una meta de tarjetas con estado mínimo "Aplicado" SHALL contar las tarjetas con al menos un uso real registrado y no anulado, sea cual sea su estado, y su explicación SHALL decir dónde se registra.

#### Scenario: Recordada pero sin usar
- **WHEN** la meta es "Usar 6 modismos" y un modismo está en Consolidando sin ningún uso registrado
- **THEN** la meta no lo cuenta hasta que el usuario registra una aplicación en su ficha

### Requirement: Created cards are the user's own
Los objetivos que miden tarjetas creadas SHALL contar solo las creadas por el usuario; importar temas incluidos en la app SHALL NOT hacerlos avanzar.

#### Scenario: Importar no es crear
- **WHEN** el objetivo es "Crear 30 observaciones originales" y el usuario importa un tema con 5 observaciones
- **THEN** el objetivo sigue en 0 de 30

### Requirement: Topic goals behind a selector
La galería SHALL listar solo las plantillas generales del dominio elegido. Las plantillas por tema y por época SHALL ofrecerse en un selector con un botón para añadir la elegida, con las mismas reglas de añadir y deshacer.

#### Scenario: Biblioteca completa
- **WHEN** el usuario tiene los 66 temas de Historia y abre los objetivos de Historia
- **THEN** ve las 6 plantillas generales y un selector con las épocas y los temas

#### Scenario: Añadir un tema
- **WHEN** elige "Roma" en el selector y pulsa Añadir
- **THEN** queda activo el objetivo "Recordar toda la época «Roma»" y puede deshacerlo
