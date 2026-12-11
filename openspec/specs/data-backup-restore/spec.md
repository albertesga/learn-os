# data-backup-restore Specification

## Purpose

Exportación en JSON, CSV y Markdown, copia de seguridad completa verificable y restauración validada que nunca mezcla ni pierde históricos.

## Requirements

### Requirement: Multi-format export
El sistema SHALL exportar JSON, CSV, Markdown y PDF. El JSON y el CSV SHALL incluir tarjetas, fuentes, relaciones, repasos, referencias de vídeo, sesiones de aprendizaje, metas e historial de evaluaciones, y metadatos de audio. Los repasos y el historial SHALL exportarse completos, sin resumir. Las exportaciones SHALL ser de lectura; la restauración se hace con la copia de seguridad.

#### Scenario: CSV de repasos
- **WHEN** el usuario exporta repasos a CSV
- **THEN** cada repaso del log aparece con fecha ISO UTC, tarjeta y resultado

#### Scenario: PDF de informe
- **WHEN** el usuario elige exportar un informe a PDF
- **THEN** se abre el diálogo de impresión del sistema con el informe y puede guardarlo como PDF

### Requirement: Complete backup
El sistema SHALL crear una copia completa en un único archivo con manifiesto (versión de formato, versión de esquema, fecha, archivos con SHA-256), una instantánea consistente de la base de datos y los archivos de audio, sin detener la app.

#### Scenario: Copia con la app abierta
- **WHEN** se crea una copia mientras hay una sesión en curso
- **THEN** la copia contiene una base de datos consistente y su manifiesto verifica

### Requirement: Validated restoration
Restaurar SHALL validar el manifiesto, los hashes, la versión de esquema y `integrity_check` antes de tocar los datos actuales; SHALL crear una copia previa automática y SHALL intercambiar los datos de forma atómica. Si falla antes del intercambio, los datos actuales SHALL permanecer intactos. La restauración SHALL NOT fusionar ni sobrescribir parcialmente.

#### Scenario: Ida y vuelta
- **WHEN** se crea una copia, se modifican datos y se restaura
- **THEN** cada tabla recupera exactamente sus filas y los hashes del audio coinciden

#### Scenario: Archivo corrupto
- **WHEN** un archivo de la copia no coincide con su hash
- **THEN** se rechaza la restauración con un mensaje claro y los datos actuales no cambian

#### Scenario: Esquema futuro
- **WHEN** la copia viene de una versión de esquema posterior
- **THEN** se rechaza indicando que hay que actualizar la app

#### Scenario: Copia previa
- **WHEN** la restauración tiene éxito
- **THEN** existe una copia previa de los datos anteriores recuperable por el usuario

### Requirement: Historical preservation
Exportar, copiar y restaurar SHALL conservar los registros históricos (repasos, evidencias, versiones) sin modificar fechas ni resultados originales.

#### Scenario: Fechas originales
- **WHEN** se restaura una copia
- **THEN** las fechas de creación y de repaso son las originales

### Requirement: Offline operation
Exportación, copia y restauración SHALL funcionar sin red ni servicios externos.

#### Scenario: Sin conexión
- **WHEN** no hay red
- **THEN** todas las operaciones funcionan igual

### Requirement: Safe file access
La app SHALL leer y escribir solo las rutas elegidas por el usuario en diálogos nativos y SHALL NOT conceder permisos de sistema de archivos a la webview.

#### Scenario: Ruta
- **WHEN** el frontend intenta pasar una ruta propia a un comando de exportación
- **THEN** el comando la rechaza
