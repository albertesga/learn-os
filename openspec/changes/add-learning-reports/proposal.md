## Why
Segundo cambio de la Fase 10: informes mensual y anual y línea de tiempo de hitos, reflejando registros reales y distinguiendo consumo, recuerdo y aplicación.

## What Changes
- Generador de informes en `domain/reports/` (puro) sobre las consultas del cambio `add-learning-analytics`.
- **Informe mensual** con 10 secciones: actividad, tiempo por dominio, conceptos aprendidos, conocimiento retenido, repasos completados, habilidades practicadas, nuevas aplicaciones, progreso hacia metas, áreas que requieren atención y sugerencias.
- **Informe anual**: crecimiento del conocimiento, mayores logros de retención, progresión en Inglés (autoevaluaciones, sin inferir nivel), desarrollo de Historia, práctica retórica, portafolio de Humor, conexiones más importantes y metas a largo plazo alcanzadas.
- **Línea de tiempo** cronológica de hitos de conocimiento y personales (derivados de registros + hitos manuales del usuario).
- Sugerencias **deterministas por reglas** (sin IA), siempre con la regla y los datos que las originan.
- Informes guardados como **instantáneas inmutables** (se pueden regenerar; la regeneración crea otra instantánea).
- Vista previa e impresión a PDF desde la UI; export en el cambio 3.

Fuera de alcance: exportación a archivo (cambio 3), IA generativa.

## Capabilities
### New Capabilities
- `learning-reports`

## Sensibilidad
- Datos/esquema: sí — tablas `report_snapshot` (append-only) y `milestone` (hitos manuales).
- Migraciones: sí — una migración (número tras Fases 9 y 7).
- Permisos/capabilities: no.
- Seguridad (CSP, updater, secretos, privacidad): no — datos locales; sin envío.
