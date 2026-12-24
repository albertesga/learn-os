# learning-sources Specification

## Purpose

Fuentes de aprendizaje (libros, artículos, vídeos) como registros propios: citas literales, varias marcas de tiempo por vídeo, adjuntos de texto con origen declarado y enlaces a muchas tarjetas, sin descargar contenido con copyright; apertura en el navegador del sistema.

## Requirements

### Requirement: Learning sources
El usuario SHALL poder crear, editar y archivar fuentes de aprendizaje independientes de cualquier tarjeta, con tipo (libro, vídeo, artículo, web, podcast, curso, conversación, personal, otro), título obligatorio, autor, URL, editorial o canal, fecha de publicación, notas de fiabilidad, resumen con sus propias palabras, conceptos principales (lista) y notas personales. Las fuentes creadas en fases anteriores SHALL seguir disponibles con sus datos.

#### Scenario: Libro con resumen propio
- **WHEN** el usuario crea la fuente libro "SPQR" de Mary Beard con un resumen y los conceptos "res publica" y "cursus honorum"
- **THEN** la fuente se guarda y su ficha muestra autor, resumen y ambos conceptos

#### Scenario: Fuente existente
- **WHEN** se migra una base con una fuente creada en la Fase 2 desde una tarjeta
- **THEN** la fuente aparece en la sección Fuentes con sus datos originales y la tarjeta conserva su cita

### Requirement: Video sources
Una fuente de tipo vídeo SHALL admitir subtipo (YouTube, documental, conferencia o clase, charla, entrevista, otro), título, duración (`h:mm:ss`) e idioma opcionales, y exactamente una ubicación: una URL `http` o `https`, o un archivo local. SHALL rechazar URLs que no sean `http` o `https`. Los vídeos creados en la Fase 4 SHALL conservar sus datos.

#### Scenario: Documental
- **WHEN** el usuario crea un vídeo subtipo documental con URL https y título
- **THEN** se guarda como fuente de vídeo documental

#### Scenario: URL no web
- **WHEN** el usuario indica la URL `file:///etc/passwd`
- **THEN** el sistema rechaza el guardado indicando que solo se admiten enlaces web

#### Scenario: Entrevista
- **WHEN** el usuario crea un vídeo subtipo entrevista con URL https
- **THEN** se guarda y la ficha muestra "Entrevista"

#### Scenario: Vídeo de la Fase 4
- **WHEN** se migra una base con un vídeo charla con URL y dos marcas
- **THEN** el vídeo conserva subtipo, URL y marcas, y puede abrirse en el reproductor

### Requirement: Multiple video timestamps
Un vídeo SHALL admitir varias marcas de tiempo, cada una con segundos (introducibles como `h:mm:ss`, `mm:ss` o segundos), tipo (marca o capítulo), etiqueta y nota personal, ordenadas por tiempo. Un capítulo SHALL tener etiqueta no vacía. Las marcas SHALL ser inmutables y retirarlas SHALL archivarlas. Las marcas existentes SHALL migrarse como tipo marca.

#### Scenario: Tres marcas
- **WHEN** el usuario añade 1:02:03, 12:30 y 45 al mismo vídeo
- **THEN** la ficha muestra 0:45, 12:30 y 1:02:03 en ese orden, guardadas como 45, 750 y 3723 segundos

#### Scenario: Marca inválida
- **WHEN** el usuario introduce "12:75"
- **THEN** el sistema rechaza la marca

#### Scenario: Capítulo sin título
- **WHEN** el usuario crea un capítulo en 4:00 sin título
- **THEN** el sistema lo rechaza

### Requirement: Source excerpts
El usuario SHALL poder guardar en una fuente citas literales aportadas por él, con capítulo, página y nota. Una cita de vídeo SHALL poder tener además tiempo de inicio y fin y la transcripción de la que procede. El texto y los tiempos de la cita SHALL ser inmutables; retirarla SHALL archivarla.

#### Scenario: Cita con capítulo y página
- **WHEN** el usuario guarda una cita del capítulo 3, página 112
- **THEN** la cita aparece en la ficha con capítulo y página y no se puede editar su texto

#### Scenario: Cita de vídeo con tiempo
- **WHEN** se crea una cita desde la transcripción entre 12:30 y 12:52
- **THEN** la ficha muestra la cita con 12:30–12:52 y permite abrir el vídeo en 12:30

### Requirement: Text attachments with declared origin
El usuario SHALL poder adjuntar a una fuente textos (transcripción, apuntes, índice, otro) indicando su origen: aportado por el usuario, fuente lícita accesible (con URL obligatoria) o API o integración oficial. La app SHALL NOT obtener transcripciones automáticamente ni afirmar que un vídeo tiene transcripción disponible; si un vídeo no tiene transcripción adjunta SHALL mostrar que no hay ninguna y que puede pegarse.

#### Scenario: Transcripción pegada
- **WHEN** el usuario pega una transcripción con origen "aportada por el usuario"
- **THEN** se guarda como adjunto con ese origen y la fecha

#### Scenario: Fuente lícita sin URL
- **WHEN** el usuario declara origen "fuente lícita" sin indicar URL
- **THEN** el sistema rechaza el adjunto

#### Scenario: Vídeo sin transcripción
- **WHEN** el usuario abre un vídeo sin adjuntos de transcripción
- **THEN** la ficha indica "Sin transcripción" y ofrece pegar una, sin intentar descargarla

### Requirement: No copyrighted media storage
La app SHALL guardar de los vídeos y artículos solo metadatos, URL, marcas, citas y textos aportados por el usuario, y SHALL NOT descargar ni almacenar el contenido de vídeo o audio.

#### Scenario: Guardar vídeo
- **WHEN** el usuario guarda una fuente de vídeo con URL
- **THEN** no se realiza ninguna petición de red y solo se guarda el texto de la URL

### Requirement: Open in system browser
El usuario SHALL poder abrir la URL de una fuente en el navegador del sistema. Para vídeos de YouTube SHALL poder abrirla en una marca de tiempo concreta; para otras plataformas SHALL abrir la URL sin marca e indicar el minuto para buscarlo a mano. La webview SHALL NOT cargar contenido remoto.

#### Scenario: YouTube en una marca
- **WHEN** el usuario abre la marca 12:30 de `https://www.youtube.com/watch?v=abc`
- **THEN** el navegador del sistema abre la URL con `t=750s`

#### Scenario: Otra plataforma
- **WHEN** el usuario abre una marca de un vídeo de otra plataforma
- **THEN** se abre la URL original y la app muestra "Ve al minuto 12:30"

### Requirement: Sources linked to many cards
Una fuente SHALL poder enlazarse con muchas tarjetas, y cada enlace SHALL poder apuntar opcionalmente a una cita o a una marca de tiempo de esa misma fuente. La ficha de la fuente SHALL listar sus tarjetas enlazadas y la ficha de la tarjeta SHALL mostrar la cita o marca enlazada. Retirar un enlace SHALL conservarlo en el historial.

#### Scenario: Una fuente, varias tarjetas
- **WHEN** el usuario enlaza el documental con tres tarjetas, una de ellas a la marca 12:30
- **THEN** la ficha del documental lista las tres tarjetas y la tarjeta enlazada muestra la marca 12:30

#### Scenario: Marca de otra fuente
- **WHEN** un enlace apunta a una marca que pertenece a otra fuente
- **THEN** el sistema rechaza el enlace

#### Scenario: Historial de tarjetas existentes
- **WHEN** se aplica la migración sobre una base con citas de la Fase 2, incluidas citas retiradas
- **THEN** todas las citas conservan sus datos y su estado de retirada

### Requirement: Local video file reference
Un vídeo local SHALL elegirse en el diálogo nativo del sistema y guardarse solo como ruta absoluta, sin copiar, mover ni modificar el archivo. La extensión SHALL ser mp4, m4v, mov o webm.

#### Scenario: Archivo local
- **WHEN** el usuario elige `/Users/t/Clases/retorica.mp4` en el diálogo
- **THEN** la fuente guarda solo esa ruta y el archivo no se copia ni modifica

#### Scenario: Archivo no de vídeo
- **WHEN** el usuario elige un archivo `.pdf` como vídeo local
- **THEN** el sistema lo rechaza indicando las extensiones admitidas

### Requirement: Own sources apart from bundled ones
La pantalla Fuentes SHALL separar las fuentes del usuario de las que llegaron con las tarjetas incluidas, y SHALL abrirse en las del usuario. Una fuente incluida SHALL pasar a las del usuario cuando este la cite en una tarjeta propia o le añada resumen, notas, citas, marcas o textos.

#### Scenario: Solo contenido incluido
- **WHEN** el usuario ha añadido temas del camino pero ninguna fuente
- **THEN** "Tuyas" está vacía con un botón para añadir una fuente y "Incluidas" lista las páginas citadas

#### Scenario: Fuente trabajada
- **WHEN** el usuario escribe un resumen en una fuente incluida
- **THEN** la fuente aparece en "Tuyas"
