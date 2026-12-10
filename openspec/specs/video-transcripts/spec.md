# video-transcripts Specification

## Purpose
Guardar transcripciones aportadas por el usuario con hablante, tiempo y sección, y convertir extractos en propuestas de tarjeta sin inventar texto.

## Requirements

### Requirement: Transcript input
El usuario SHALL poder añadir una transcripción a un vídeo pegando texto o importando un archivo `.srt`, `.vtt` o `.txt` elegido en el diálogo nativo, declarando su origen (aportada por el usuario, fuente lícita con URL, API o integración oficial). El archivo SHALL leerse desde el backend, ser UTF-8 y no superar 2 MB. La transcripción SHALL guardarse como adjunto de tipo transcripción con su texto original íntegro.

#### Scenario: Pegar transcripción
- **WHEN** el usuario pega una transcripción con origen "aportada por el usuario"
- **THEN** se guarda el texto íntegro como adjunto y se muestran sus segmentos

#### Scenario: Importar SRT
- **WHEN** el usuario importa un `.srt` de 3 bloques
- **THEN** se crean 3 segmentos con su inicio y fin

#### Scenario: Archivo demasiado grande
- **WHEN** el usuario importa un archivo de 3 MB
- **THEN** el sistema lo rechaza sin guardar nada

### Requirement: Deterministic segmentation
El sistema SHALL dividir la transcripción en segmentos sin LLM: bloques SRT, cues WebVTT (hablante de `<v Nombre>`) y, en texto plano, una línea por segmento con marca inicial opcional (`[h:mm:ss]`, `h:mm:ss`, `mm:ss`) y prefijo de hablante opcional (`Nombre:`). El fin de un segmento de texto plano SHALL ser el inicio del siguiente con tiempo; las líneas sin marca SHALL quedar sin tiempo.

#### Scenario: Texto con hablantes
- **WHEN** el texto es "[0:05] Ana: Hola\n[0:09] Luis: ¿Qué tal?"
- **THEN** hay dos segmentos: 0:05–0:09 de Ana y desde 0:09 de Luis

#### Scenario: Líneas sin marca
- **WHEN** una línea no tiene marca de tiempo
- **THEN** su segmento queda sin tiempo y no se le asigna uno estimado

#### Scenario: Sección por encabezado
- **WHEN** el texto contiene "# Causas" antes de dos líneas
- **THEN** ambos segmentos tienen la sección "Causas"

### Requirement: Transcript sections
Una línea `# Título` SHALL fijar la sección de los segmentos siguientes; si no hay encabezados, la sección SHALL ser el capítulo del vídeo vigente en el inicio del segmento al importar.

#### Scenario: Sección por capítulo
- **WHEN** no hay encabezados y el vídeo tiene el capítulo "Causas" desde 4:00
- **THEN** un segmento que empieza en 5:10 tiene la sección "Causas"

### Requirement: No fabricated transcript content
La app SHALL NOT generar, completar, traducir ni descargar texto de transcripción. Los huecos de tiempo de más de 30 segundos entre segmentos consecutivos con tiempo SHALL mostrarse como "Sin transcripción" en la vista, sin crear segmentos. La app SHALL NOT afirmar que un vídeo tiene transcripción oficial disponible.

#### Scenario: Hueco
- **WHEN** un segmento termina en 2:00 y el siguiente empieza en 3:10
- **THEN** la vista muestra "Sin transcripción (2:00–3:10)" y no existe ningún segmento en ese tramo

### Requirement: Transcript immutability
El texto, los segmentos y el origen de una transcripción SHALL ser inmutables. Retirarla SHALL archivar el adjunto y ocultar sus segmentos, conservándolos.

#### Scenario: Retirar
- **WHEN** el usuario retira una transcripción con citas creadas desde ella
- **THEN** la transcripción deja de mostrarse y las citas y tarjetas conservan su texto y tiempo

### Requirement: Player synchronization
Con el reproductor abierto, la app SHALL resaltar el último segmento con inicio ≤ posición actual y, al pulsar un segmento con tiempo, SHALL saltar a su inicio. Los segmentos sin tiempo SHALL mostrarse sin salto.

#### Scenario: Resaltar
- **WHEN** la posición es 0:07 y hay segmentos en 0:05 y 0:09
- **THEN** se resalta el segmento de 0:05

### Requirement: Transcript excerpts to card candidates
El usuario SHALL poder seleccionar uno o varios segmentos contiguos y convertirlos en una cita literal de la fuente (texto exacto de los segmentos unidos, inicio del primero, fin del último, sección y transcripción de origen) y en una propuesta de tarjeta pendiente con origen en esa cita. Ninguna tarjeta SHALL crearse sin la aprobación del usuario (requisito "Approval required for every structured item"); la tarjeta aprobada SHALL quedar enlazada a la fuente y a la cita.

#### Scenario: Fragmento a tarjeta
- **WHEN** el usuario selecciona los segmentos de 12:30 y 12:41, elige "Crear propuesta" y la aprueba como Inglés/Expresión
- **THEN** existe una cita con el texto exacto y 12:30–12:52, y una tarjeta enlazada al vídeo y a esa cita

#### Scenario: Segmentos no contiguos
- **WHEN** el usuario selecciona segmentos no contiguos
- **THEN** el sistema rechaza la selección
