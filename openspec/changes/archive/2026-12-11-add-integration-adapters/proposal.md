## Why
Cuarto cambio de la Fase 10: preparar integraciones futuras (captura desde navegador, referencias de YouTube, apps de lectura, notas de e-books, calendario, móvil, fuentes de audio) como **interfaces modulares**, sin implementar conectores, sin scraping y sin descargar material con copyright. Además, investigar (sin implementar) una arquitectura de sincronización local-first opcional entre escritorio y móvil.

## What Changes
- `domain/integration/`: traits y tipos (`CaptureAdapter`, `ReferenceAdapter`, `NotesImportAdapter`, `CalendarAdapter`, `AudioSourceAdapter`, `DeviceSyncAdapter`) y un registro con **manifiesto de capacidades** (qué datos lee/escribe, si usa red, si requiere credencial, licencia/uso permitido). Todos desactivados por defecto; ninguno incluido.
- Reglas de política en código: un adaptador debe declarar fuente oficial (API documentada, exportación del usuario o archivo local); lo que entra pasa por la **bandeja de captura** (Fase 4) y nunca sobrescribe conocimiento ni historial; sin descarga de contenido protegido (solo referencia: URL, título, marcas de tiempo).
- Pruebas con un adaptador de ejemplo en memoria (fixture) que demuestran el contrato.
- Documento `docs/architecture/local-first-sync.md`: investigación de sincronización opcional (no se implementa).
- Bibliografía: KLEPPMANN-2019 en `sources.md`.

Fuera de alcance: cualquier conector real, red, UI de integraciones, sincronización.

## Capabilities
### New Capabilities
- `integration-adapters`

## Sensibilidad
- Datos/esquema: no — sin tablas (el registro es código; la activación futura sería otro cambio).
- Migraciones: no.
- Permisos/capabilities: no — sin permisos nuevos.
- Seguridad (CSP, updater, secretos, privacidad): sí — política de credenciales, red y copyright codificada en el contrato.
