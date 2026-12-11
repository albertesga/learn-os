## ADDED Requirements

### Requirement: Local-first and no automatic sharing
Los registros de aprendizaje y las grabaciones SHALL almacenarse localmente por defecto. La app SHALL NOT enviar datos a ningún servicio ni compartirlos automáticamente.

#### Scenario: Sin red
- **WHEN** se inspecciona la actividad de red de la app durante el uso normal
- **THEN** no hay conexiones de datos del usuario

### Requirement: Explicit recording permission
Toda grabación de audio SHALL requerir permiso explícito del usuario para esa sesión, registrado como evento, y SHALL poder revocarse.

#### Scenario: Sin permiso
- **WHEN** el usuario no concede el permiso
- **THEN** la sesión continúa sin grabar

### Requirement: Audio export and deletion
Los audios SHALL poder exportarse y borrarse por grabación, por sesión o en su totalidad. Borrar SHALL eliminar el archivo y conservar la fila con `deleted_at` y sin ruta de archivo accesible.

#### Scenario: Borrar una grabación
- **WHEN** el usuario borra una grabación
- **THEN** el archivo ya no existe en disco y el historial conserva su metadato con la fecha de borrado

### Requirement: Data deletion
El usuario SHALL poder borrar datos por alcance (audio, un dominio, todos los datos) con confirmación escrita; el borrado total SHALL ofrecer antes una copia. Cada borrado SHALL registrarse sin contenido en `privacy_event`.

#### Scenario: Borrado total
- **WHEN** el usuario confirma el borrado total
- **THEN** no quedan datos de aprendizaje ni audio, y existe solo el registro del evento de borrado

### Requirement: Transcription provenance
Cada transcripción SHALL mostrar su procedencia (manual, importada o automática con motor y versión) y las versiones SHALL conservarse.

#### Scenario: Transcripción editada
- **WHEN** el usuario corrige una transcripción automática
- **THEN** se conserva la original con su procedencia y la nueva como versión manual

### Requirement: Credentials
El núcleo SHALL NOT almacenar credenciales; cualquier credencial futura SHALL guardarse en el llavero del sistema y SHALL excluirse de exportaciones y copias.

#### Scenario: Exportación
- **WHEN** se exporta o se crea una copia
- **THEN** no contienen credenciales ni tokens
