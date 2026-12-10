## Diseño
- `report_snapshot(id, kind monthly|yearly, period_start, period_end, tz, generated_at, schema_version, payload_json)`; sin UPDATE ni DELETE (triggers, como el resto del historial). `milestone(id, date, title, domain_key NULL, note, created_at)`; correcciones = fila nueva con `supersedes_id`.
- Cada sección del informe agrupa sus cifras en **consumo / recuerdo / aplicación** y muestra n y limitaciones heredadas del cambio de analítica. Sin puntuación global.
- **Planificado vs completado**: la sección de actividad y metas muestra ambas cifras; las metas no cumplidas no se ocultan.
- **Áreas que requieren atención** (reglas, convenciones del producto): repasos vencidos > umbral; dominio sin actividad en el periodo; tarjetas con lapsos repetidos; metas sin avance; recuerdo con n insuficiente ("faltan datos", no "malo").
- **Sugerencias**: plantillas de texto por regla (p. ej. "Hay 25 repasos vencidos: dedica una sesión corta a repaso"). Cada sugerencia enlaza la regla y los datos; no se presenta como evidencia científica salvo cita del registro (p. ej. recuperación y espaciado: [DUNLOSKY-2013], [CEPEDA-2006]).
- **Hitos automáticos**: primera tarjeta consolidada de un dominio, primer uso aplicado, meta alcanzada, primera sesión de cada tipo; los manuales los crea el usuario.
- Comandos: `report_generate(kind, period_start, tz) -> ReportDto`, `report_list() -> Vec<ReportSummaryDto>`, `report_get(id)`, `milestone_create/list`. Sin capabilities nuevas.

## Supuestos
- Mes natural en zona local; año natural.
- Un informe con datos insuficientes lo declara en la sección en vez de omitirla.
