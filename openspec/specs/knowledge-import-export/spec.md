# knowledge-import-export Specification

## Purpose

Importación de tarjetas desde Markdown, CSV y JSON con vista previa, detección de duplicados y conservación del original, y exportación JSON con historial.

## Requirements

### Requirement: Import preview
Toda importación SHALL mostrar una vista previa antes de escribir nada: número de tarjetas detectadas, errores (con línea o fila), avisos y duplicados, con la decisión por tarjeta (crear u omitir). Confirmar SHALL importar todo en una sola transacción; cancelar SHALL no dejar rastro.

#### Scenario: Archivo con errores
- **WHEN** un CSV tiene 10 filas y 2 sin título
- **THEN** la vista previa muestra 8 tarjetas válidas y 2 errores con su número de fila, y se pueden importar las 8

#### Scenario: Cancelar
- **WHEN** el usuario cancela en la vista previa
- **THEN** no se crea ninguna tarjeta ni registro de importación

### Requirement: Markdown import
El sistema SHALL importar archivos Markdown donde cada tarjeta empieza con un encabezado `# Título`, seguido opcionalmente de líneas `clave: valor` (dominio, tipo, subcategoría, etiquetas, estado de origen, fuente, autor, url, página, minuto) y de secciones `## Sección` asociadas a campos (definición, explicación, mi explicación, ejemplos, contexto, notas, preguntas y campos del tipo). Las secciones no reconocidas SHALL conservarse en notas con su encabezado.

#### Scenario: Dos tarjetas en un archivo
- **WHEN** el archivo tiene dos encabezados `#` con secciones "Definición" y "Ejemplos" en lista
- **THEN** se detectan dos tarjetas con definición y ejemplos separados

#### Scenario: Sección desconocida
- **WHEN** una tarjeta tiene la sección "## Curiosidades"
- **THEN** su contenido se guarda en notas precedido de "Curiosidades"

### Requirement: CSV import
El sistema SHALL importar CSV (RFC 4180, UTF-8, separador coma o punto y coma detectado) con fila de cabecera. La columna `title` SHALL ser obligatoria; el resto de columnas generales, de fuente y `field:<clave>` para campos del tipo SHALL ser opcionales. Las listas SHALL separarse con `|`. Las columnas desconocidas SHALL conservarse en notas.

#### Scenario: Campos del tipo
- **WHEN** el CSV tiene `title,domain,type,field:spanish_meaning` con "break the ice,english,idiom,romper el hielo"
- **THEN** se crea un idiom de Inglés con su significado en español

### Requirement: JSON import and export
El sistema SHALL exportar la biblioteca (o el resultado de una búsqueda) a un archivo JSON con formato `learn-os.knowledge` versión 1 que incluya tarjetas, tipos personalizados, fuentes, ejemplos, preguntas, etiquetas, temas, colecciones, versiones, evidencias, aplicaciones e historial de estados. Ese formato SHALL poder importarse; las evidencias y aplicaciones SHALL importarse con sus fechas originales.

#### Scenario: Ida y vuelta
- **WHEN** el usuario exporta su biblioteca y la importa en una base vacía
- **THEN** las tarjetas, fuentes, evidencias y aplicaciones coinciden con las originales

#### Scenario: Versión no soportada
- **WHEN** el JSON declara una versión de formato desconocida
- **THEN** el sistema rechaza el archivo con un mensaje claro

### Requirement: Imported status integrity
El estado de una tarjeta importada SHALL recalcularse con la evidencia importada: si el estado de origen no está respaldado, se SHALL asignar el estado más alto que la evidencia permita y avisar en la vista previa. Nunca SHALL llegarse a Consolidado solo por declararlo en el archivo.

#### Scenario: Estado sin evidencia
- **WHEN** un Markdown declara `estado: consolidado` sin evidencias
- **THEN** la tarjeta se importa como Capturado (o En comprensión si trae explicación propia) y la vista previa lo avisa

### Requirement: Duplicate detection
El sistema SHALL detectar duplicados comparando título normalizado (sin mayúsculas, acentos ni espacios repetidos), dominio y tipo. Coincidencia exacta SHALL marcarse "duplicado" (por defecto, omitir); mismo título normalizado con otro dominio o tipo SHALL marcarse "posible duplicado" (por defecto, crear). También SHALL detectar duplicados dentro del propio archivo. Al crear una tarjeta a mano SHALL avisarse de duplicados sin impedir guardar.

#### Scenario: Duplicado exacto
- **WHEN** se importa "Break the  Ice" (Inglés, idiom) y ya existe "break the ice" (Inglés, idiom)
- **THEN** la vista previa la marca como duplicado y propone omitirla

#### Scenario: Aviso manual
- **WHEN** el usuario escribe un título que ya existe en el mismo dominio y tipo
- **THEN** el editor muestra un aviso con enlace a la tarjeta existente y permite guardar igualmente

### Requirement: Original source preservation
Cada importación SHALL conservar de forma inmutable el nombre del archivo, el formato, la fecha, el contenido original y el registro bruto de cada tarjeta con su resultado (creada, omitida, error). Las tarjetas importadas SHALL mantener en sus referencias la fuente original indicada en el archivo, y su versión 1 SHALL quedar marcada como importada con enlace a la importación.

#### Scenario: Ver el original
- **WHEN** el usuario abre el historial de una tarjeta importada
- **THEN** ve que procede de la importación del archivo X en la fecha Y y puede ver el registro original

### Requirement: Safe file access
La app SHALL leer solo el archivo elegido por el usuario en el diálogo nativo (texto UTF-8, máximo 10 MB) y escribir solo en la ruta elegida en el diálogo de guardar. La webview SHALL NOT recibir permisos de sistema de archivos ni de diálogo.

#### Scenario: Archivo demasiado grande
- **WHEN** el usuario elige un archivo de 50 MB
- **THEN** el sistema lo rechaza sin leerlo entero y lo explica
