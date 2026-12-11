# integration-adapters Specification

## Purpose

Contratos modulares para futuras integraciones (solo interfaces): fuentes oficiales, sin scraping ni descargas con copyright, credenciales en el llavero, ingestión solo a la bandeja y documentación de la sincronización local-first opcional.

## Requirements

### Requirement: Modular adapter contracts
El sistema SHALL definir contratos modulares para captura de navegador, referencias de YouTube, apps de lectura, notas de e-books, calendario, dispositivos móviles y fuentes de audio, cada uno con un manifiesto de capacidades. Ningún adaptador real SHALL incluirse ni activarse por defecto.

#### Scenario: Sin adaptadores
- **WHEN** la app arranca con configuración por defecto
- **THEN** el registro está vacío y no hay actividad de red de integraciones

### Requirement: Official sources only
El registro SHALL rechazar adaptadores cuya fuente no sea una API oficial documentada, una exportación del usuario o un archivo local. Los adaptadores SHALL NOT hacer scraping no oficial ni descargar contenido con copyright sin autorización; para vídeo y web solo SHALL guardarse la referencia (URL, título, marcas de tiempo).

#### Scenario: Manifiesto no oficial
- **WHEN** se registra un adaptador con fuente "scraping"
- **THEN** el registro lo rechaza con un error de validación

### Requirement: Safe ingestion
Lo que entre por un adaptador SHALL pasar por la bandeja de captura para decisión del usuario y SHALL NOT sobrescribir conocimiento ni historial.

#### Scenario: Elemento repetido
- **WHEN** un adaptador entrega un elemento que ya está en la bandeja
- **THEN** se crea como nueva captura marcada como posible duplicado por la detección de la bandeja y no se modifica ninguna tarjeta

### Requirement: Credentials and network declaration
Un adaptador que use red SHALL declararlo; sus credenciales SHALL guardarse solo en el llavero del sistema y SHALL excluirse de exportaciones y copias.

#### Scenario: Credencial en claro
- **WHEN** un manifiesto declara credenciales fuera del llavero
- **THEN** el registro lo rechaza

### Requirement: Optional local-first synchronization research
El proyecto SHALL documentar una arquitectura de sincronización local-first opcional en `docs/architecture/local-first-sync.md`, sin implementarla. La sincronización SHALL ser opcional y el aprendizaje principal SHALL NOT requerir cuenta, suscripción ni LLM externo.

#### Scenario: Documento
- **WHEN** se revisa el repositorio
- **THEN** existe el documento con alternativas, riesgos y la bibliografía referenciada del registro de fuentes
