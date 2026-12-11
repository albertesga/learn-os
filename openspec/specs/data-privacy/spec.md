# data-privacy Specification

## Purpose

Privacidad local-first: sin compartir automático, borrado de audio y de todos los datos con confirmación, sin credenciales en exportaciones.

## Requirements

### Requirement: Local-first and no automatic sharing
Los registros de aprendizaje y las grabaciones SHALL almacenarse localmente por defecto. La app SHALL NOT enviar datos a ningún servicio ni compartirlos automáticamente.

#### Scenario: Sin red
- **WHEN** se inspecciona la actividad de red de la app durante el uso normal
- **THEN** no hay conexiones de datos del usuario

### Requirement: Audio export and deletion
Los audios SHALL guardarse solo en la carpeta local de la app, SHALL incluirse en las exportaciones completas (copia de seguridad) y SHALL poder borrarse todos a la vez con confirmación escrita. El borrado por grabación o por sesión corresponde a la gestión de audio de la Fase 7.

#### Scenario: Borrar todo el audio
- **WHEN** el usuario confirma «BORRAR AUDIO»
- **THEN** no queda ningún archivo de audio en disco, los datos de aprendizaje siguen intactos y se registra un evento sin contenido

### Requirement: Data deletion
El usuario SHALL poder borrar todos los datos de aprendizaje con confirmación escrita («BORRAR TODO»), con la opción de guardar antes una copia de seguridad. Cada borrado SHALL registrarse sin contenido en `data_event`. El borrado por dominio no se ofrece: el historial es append-only y las relaciones entre dominios lo impiden sin dejar referencias rotas.

#### Scenario: Borrado total
- **WHEN** el usuario confirma el borrado total
- **THEN** no quedan datos de aprendizaje ni audio, y existe solo el registro del evento de borrado

### Requirement: Credentials
El núcleo SHALL NOT almacenar credenciales; cualquier credencial futura SHALL guardarse en el llavero del sistema y SHALL excluirse de exportaciones y copias.

#### Scenario: Exportación
- **WHEN** se exporta o se crea una copia
- **THEN** no contienen credenciales ni tokens
