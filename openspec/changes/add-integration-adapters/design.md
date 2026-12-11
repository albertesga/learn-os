## Contrato
`AdapterManifest { id, kind, version, official_source: OfficialSource(Api|UserExport|LocalFile), network: bool, credentials: None|OsKeychain, reads: Vec<DataScope>, writes: Vec<DataScope>, content_policy: ReferenceOnly|UserOwnedContent }`. El registro rechaza manifiestos con `network && credentials == None` ambiguos, fuentes no oficiales y `writes` fuera de la bandeja de captura. Un adaptador entrega `CaptureItem` (título, URL/ref, texto del usuario, marca de tiempo, origen) a la bandeja; el usuario decide.

## Adaptadores previstos (solo interfaces)
Captura de navegador (extensión propia o *share* manual), referencias de YouTube (URL + metadatos de la API oficial de YouTube o los que aporte el usuario; **sin descargar vídeo ni scraping**), apps de lectura y notas de e-books (importación de exportaciones del usuario: Markdown/HTML/JSON), calendario (ICS/CalDAV oficial o archivo), móvil (paquete de sincronización), fuentes de audio (archivos locales del usuario).

## Investigación de sincronización local-first (resumen; detalle en docs)
Marco: [KLEPPMANN-2019] (ideales local-first: trabajo offline, multi-dispositivo, privacidad, conservación, control del usuario).
Propuesta a evaluar, no implementar:
1. **Registro de eventos append-only** por dispositivo (los repasos, evidencias, intentos y versiones ya son históricos inmutables → se fusionan por unión sin conflicto).
2. **Identificadores globales** (UUID/ULID) y `device_id` en cada evento; el esquema actual posiblemente usa enteros autoincrementales → migración futura sensible (`TODO(verify)` en el código actual).
3. **Reloj lógico híbrido** para ordenar eventos; entidades editables (tarjetas) con versiones y resolución visible por el usuario, sin pérdida silenciosa.
4. **Transporte opcional sin servidor propio**: carpeta intercambiada por el usuario (iCloud Drive/Syncthing/AirDrop) con paquetes firmados y cifrados con clave local; alternativa P2P en LAN. Sin cuenta ni suscripción; sin LLM.
5. **Móvil**: ligero (Walk & Talk, audio, captura rápida, repaso, historial de sesiones, tarjetas ligeras); escritorio sigue siendo la interfaz principal de gestión y analítica. Plataforma móvil pospuesta (Fase 7).
6. Riesgos: audio grande (sincronización selectiva), borrado propagado (tombstones y `privacy_event`), versiones de esquema distintas.

## Supuestos
- Ningún adaptador se activa sin acción explícita del usuario y OK de su manifiesto.
