# learning-capture Specification

## Purpose

Captura rápida de mínima fricción desde cualquier sección y bandeja de aprendizaje separada del conocimiento estructurado, donde las capturas se organizan, fusionan, posponen, archivan, eliminan o convierten en tarjetas revisadas por el usuario.

## Requirements

### Requirement: Quick capture everywhere
La app SHALL ofrecer una acción de captura rápida visible en todas las secciones y accesible con el atajo ⌘⇧K (Ctrl+Shift+K fuera de macOS) mientras la ventana tiene el foco. El formulario SHALL exigir solo el contenido; título, dominio y fuente SHALL ser opcionales; SHALL guardarse con ⌘↵ y confirmar sin salir de la sección actual.

#### Scenario: Captura en segundos
- **WHEN** el usuario, desde Practicar, pulsa ⌘⇧K, escribe "serendipity" y pulsa ⌘↵
- **THEN** la captura se guarda en la bandeja, el formulario se cierra y el usuario sigue en Practicar

#### Scenario: Contenido vacío
- **WHEN** el usuario intenta guardar sin contenido
- **THEN** el sistema no guarda y señala el campo contenido

### Requirement: Capture kinds
Cada captura SHALL tener uno de estos tipos: texto, vocabulario, idea, acontecimiento histórico, cita, técnica retórica, observación de humor, pregunta, URL, referencia de libro, referencia de vídeo, experiencia personal. El tipo por defecto SHALL ser texto. Las capturas de tipo URL y referencia de vídeo SHALL admitir URL (solo http/https) y las de vídeo una marca de tiempo opcional.

#### Scenario: Vídeo con marca
- **WHEN** el usuario captura una referencia de vídeo con URL de YouTube, marca 12:30 y una nota
- **THEN** la captura guarda URL, 750 segundos y la nota

### Requirement: Captures persist
Toda captura SHALL persistir en la base local con su fecha de creación y SHALL seguir disponible tras reiniciar la app.

#### Scenario: Reinicio
- **WHEN** el usuario guarda tres capturas y reinicia la app
- **THEN** la bandeja muestra las tres capturas

### Requirement: Learning inbox separated from knowledge
Las capturas pendientes SHALL mostrarse en una sección Bandeja separada de la Biblioteca, con contador de pendientes, ordenadas de más reciente a más antigua, indicando qué les falta (dominio, fuente, título). Las capturas no SHALL aparecer como tarjetas en la Biblioteca ni en la práctica.

#### Scenario: Separación
- **WHEN** el usuario tiene dos capturas pendientes y cinco tarjetas
- **THEN** la Bandeja muestra dos elementos y la Biblioteca cinco tarjetas

### Requirement: Inbox organization
Desde la bandeja el usuario SHALL poder editar contenido, título y tipo, asignar dominio, asignar una fuente existente o crear una nueva prefijada con la URL y la marca de la captura, y añadir ejemplos.

#### Scenario: Fuente desde la captura
- **WHEN** el usuario elige "Crear fuente" en una captura de vídeo con URL y marca 12:30
- **THEN** se crea una fuente de vídeo con esa URL y la marca 12:30, y la captura queda enlazada a ella

### Requirement: Postpone organization
El usuario SHALL poder posponer una captura, con fecha opcional. Las capturas pospuestas SHALL mostrarse en una pestaña aparte y volver a pendientes cuando llegue la fecha o el usuario las reactive.

#### Scenario: Posponer una semana
- **WHEN** el usuario pospone una captura hasta dentro de 7 días
- **THEN** sale de Pendientes, aparece en Pospuestas y vuelve a Pendientes pasada esa fecha

### Requirement: Convert capture to knowledge card
El usuario SHALL poder convertir una captura en una tarjeta mediante el editor de tarjeta prefijado con datos de la captura, que revisa antes de guardar. Una captura SHALL poder producir varias tarjetas; cada tarjeta SHALL conservar el vínculo con la captura y la captura SHALL pasar a Procesadas tras la primera. El sistema SHALL NOT añadir contenido que no esté en la captura.

#### Scenario: Vocabulario a tarjeta
- **WHEN** el usuario convierte la captura de vocabulario "serendipity" con dominio Inglés y guarda el editor
- **THEN** se crea una tarjeta Palabra titulada "serendipity", la captura pasa a Procesadas y la tarjeta muestra "Creada desde captura"

#### Scenario: Cancelar
- **WHEN** el usuario abre la conversión y cancela el editor
- **THEN** no se crea ninguna tarjeta y la captura sigue pendiente

#### Scenario: Conversión sin dominio
- **WHEN** la captura no tiene dominio
- **THEN** el editor exige elegir dominio antes de guardar

### Requirement: Prefilled card data
El editor prefijado SHALL usar título (o primera línea del contenido), dominio, tipo de tarjeta sugerido por el tipo de captura, contenido y notas en notas de la tarjeta, ejemplos y la fuente como referencia (con marca si existe).

#### Scenario: Prefijado de vídeo
- **WHEN** el usuario convierte una captura enlazada a un vídeo con marca 12:30
- **THEN** el editor muestra la referencia al vídeo con la marca 12:30 y el contenido en notas

### Requirement: Duplicate detection and merge
La bandeja SHALL señalar posibles duplicados entre capturas pendientes o pospuestas: misma URL normalizada, mismo título normalizado no vacío o mismo contenido normalizado (sin mayúsculas, acentos ni espacios repetidos). El usuario SHALL poder fusionar varias capturas en una elegida: la elegida conserva su contenido, recibe el contenido de las demás en sus notas, la unión de ejemplos y la fuente si no tenía; las demás pasan a estado Fusionada con referencia a la elegida, sin borrarse.

#### Scenario: Misma URL
- **WHEN** hay dos capturas con `https://youtu.be/abc` y `https://youtu.be/abc/`
- **THEN** la bandeja las marca como posibles duplicados

#### Scenario: Fusión
- **WHEN** el usuario fusiona B en A
- **THEN** A contiene el contenido de B en sus notas y B aparece como Fusionada en A

### Requirement: Archive and delete captures
El usuario SHALL poder archivar una captura (deja de estar pendiente y puede restaurarse) y eliminarla definitivamente tras confirmar. Una captura que haya producido tarjetas SHALL NOT poder eliminarse, solo archivarse, para conservar la procedencia.

#### Scenario: Eliminar captura sin tarjetas
- **WHEN** el usuario elimina una captura pendiente y confirma
- **THEN** la captura desaparece de la base

#### Scenario: Eliminar captura con tarjetas
- **WHEN** el usuario intenta eliminar una captura que produjo una tarjeta
- **THEN** el sistema lo impide y ofrece archivarla
