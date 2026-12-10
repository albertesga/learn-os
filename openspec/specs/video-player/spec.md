# video-player Specification

## Purpose
Reproducir vídeos guardados (YouTube y archivo local) dentro de la app o fuera de ella, con marcas, capítulos y metadatos, sin descargar ni copiar el vídeo.

## Requirements

### Requirement: Embedded YouTube player
Para un vídeo de YouTube la app SHALL ofrecer un reproductor embebido usando solo el iframe oficial `https://www.youtube-nocookie.com/embed/<id>`, con controles nativos, atributo `sandbox` y `referrerpolicy="strict-origin-when-cross-origin"`, cargado solo al abrir el reproductor y con inicio en una marca mediante `start`. La app SHALL NOT cargar scripts remotos. Si no se puede extraer el identificador, SHALL ofrecer solo la apertura externa.

#### Scenario: Vídeo de YouTube
- **WHEN** el usuario abre el reproductor de `https://www.youtube.com/watch?v=abc123DEF45`
- **THEN** se muestra un iframe de `https://www.youtube-nocookie.com/embed/abc123DEF45` con sandbox y el botón "Abrir en el navegador"

#### Scenario: Saltar a una marca
- **WHEN** el usuario pulsa la marca 12:30 en el reproductor de YouTube
- **THEN** el iframe se recarga con `start=750`

#### Scenario: El reproductor no carga
- **WHEN** YouTube muestra un error en el iframe (por ejemplo, por restricciones del propietario)
- **THEN** el botón "Abrir en el navegador" sigue visible y abre la URL en la posición del reloj de visionado

### Requirement: Embedded local video player
Para una fuente de vídeo local, la app SHALL reproducir el archivo en un `<video>` HTML5 mediante el protocolo `asset`. El ámbito del protocolo SHALL estar vacío al arrancar y el backend SHALL autorizar solo el archivo de esa fuente, después de comprobar que existe y que su extensión es de vídeo admitida (mp4, m4v, mov, webm). La app SHALL NOT copiar, mover ni modificar el archivo. Si el archivo ya no existe, SHALL indicarlo, conservar la ruta y permitir elegir otro archivo.

#### Scenario: Reproducir un archivo local
- **WHEN** el usuario abre el reproductor de un vídeo local existente `/Users/t/Clases/retorica.mp4`
- **THEN** el vídeo se reproduce en la app y el backend ha autorizado solo esa ruta

#### Scenario: Archivo no autorizado
- **WHEN** la webview pide por `asset:` un archivo que no es el de una fuente abierta
- **THEN** la petición se rechaza

#### Scenario: Archivo movido
- **WHEN** el archivo de una fuente local ya no existe
- **THEN** la app muestra "No se encuentra el archivo", conserva la ruta guardada y ofrece "Elegir otro archivo"

### Requirement: External opening
Todo vídeo SHALL poder abrirse fuera de la app: las URLs web en el navegador del sistema (YouTube en la posición actual con `t=`) y los archivos locales en la app predeterminada del sistema. La apertura SHALL hacerse desde el backend tras revalidar la URL o la ruta.

#### Scenario: Abrir local en la app del sistema
- **WHEN** el usuario pulsa "Abrir con la app del sistema" en un vídeo local
- **THEN** el sistema abre el archivo con su app predeterminada

### Requirement: Viewing clock
Para vídeos que no se reproducen embebidos (otras plataformas o abiertos fuera), la app SHALL ofrecer un reloj de visionado que el usuario inicia, pausa y ajusta a la posición del vídeo (`h:mm:ss`), y que se usa como posición actual para capturar marcas.

#### Scenario: Vídeo de otra plataforma
- **WHEN** el usuario abre un vídeo de Vimeo, inicia el reloj y lo ajusta a 3:00
- **THEN** tras 30 segundos la posición actual es 3:30 y "Marcar" propone 3:30

### Requirement: Playback controls
El reproductor local SHALL ofrecer reproducir/pausar, retroceder y avanzar 10 segundos, velocidad (0,75×, 1×, 1,25×, 1,5×, 2×) y saltar a una marca o capítulo. El reproductor de YouTube SHALL usar los controles nativos del iframe y saltar a marcas recargándolo. El reloj de visionado SHALL ofrecer iniciar, pausar y ajustar.

#### Scenario: Retroceder
- **WHEN** el vídeo local está en 2:05 y el usuario pulsa "−10 s"
- **THEN** la posición pasa a 1:55

### Requirement: Timestamp capture
El usuario SHALL poder capturar una marca en la posición actual (posición real del vídeo local; reloj de visionado en YouTube y externos), editar el tiempo, etiqueta y nota antes de guardar, y guardar varias marcas por vídeo. Las marcas SHALL guardarse con las reglas de la Fase 4 (segundos, inmutables, retirar = archivar).

#### Scenario: Tres marcas durante el visionado
- **WHEN** el usuario pulsa "Marcar" en 1:10, 5:42 y 9:03 y guarda cada una
- **THEN** la fuente tiene tres marcas en orden y ninguna copia del vídeo

### Requirement: Chapter markers
El usuario SHALL poder crear marcas de tipo capítulo (tiempo y título). La app SHALL listar los capítulos en orden, mostrar el capítulo en el que está la posición actual (el último capítulo con inicio ≤ posición) y permitir saltar a cada uno.

#### Scenario: Capítulo actual
- **WHEN** hay capítulos en 0:00 "Intro", 4:00 "Causas" y 11:00 "Consecuencias" y la posición es 6:30
- **THEN** el capítulo actual es "Causas"

#### Scenario: Antes del primer capítulo
- **WHEN** el primer capítulo empieza en 2:00 y la posición es 1:00
- **THEN** no hay capítulo actual

### Requirement: Source metadata panel
Junto al reproductor la app SHALL mostrar los metadatos de la fuente: título, subtipo, autor o canal, fecha de publicación, duración, idioma, URL o ruta local, notas de fiabilidad y conceptos principales.

#### Scenario: Metadatos
- **WHEN** el usuario abre el reproductor de una conferencia con autor y duración 1:05:00
- **THEN** el panel muestra el subtipo "Conferencia o clase", el autor y la duración 1:05:00
