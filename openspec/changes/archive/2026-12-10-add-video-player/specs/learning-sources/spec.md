## ADDED Requirements

### Requirement: Local video file reference
Un vídeo local SHALL elegirse en el diálogo nativo del sistema y guardarse solo como ruta absoluta, sin copiar, mover ni modificar el archivo. La extensión SHALL ser mp4, m4v, mov o webm.

#### Scenario: Archivo local
- **WHEN** el usuario elige `/Users/t/Clases/retorica.mp4` en el diálogo
- **THEN** la fuente guarda solo esa ruta y el archivo no se copia ni modifica

#### Scenario: Archivo no de vídeo
- **WHEN** el usuario elige un archivo `.pdf` como vídeo local
- **THEN** el sistema lo rechaza indicando las extensiones admitidas

## MODIFIED Requirements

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
