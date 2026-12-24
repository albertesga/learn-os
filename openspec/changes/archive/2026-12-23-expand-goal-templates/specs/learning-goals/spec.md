## MODIFIED Requirements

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

## ADDED Requirements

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
