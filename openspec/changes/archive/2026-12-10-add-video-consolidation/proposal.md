## Why
Lo que se anota durante un vídeo se pierde si no se consolida: hay que decidir qué conceptos son los principales, qué preguntas quedan, qué tarjetas crear, qué hay que verificar y cuándo repasarlo. La Fase 6 pide una interfaz final de consolidación en la que el usuario confirme cada tarjeta.

Cuarto y último cambio de la Fase 6 (depende de `add-active-video-sessions`).

## What Changes
- **Pantalla de consolidación** al terminar una sesión (y reabrible desde el historial): conceptos principales, preguntas clave, notas originales, tarjetas a crear, elementos a verificar y repaso de seguimiento.
- **Conceptos principales**: propuestos desde las notas de tipo concepto; los confirmados se añaden a los conceptos de la fuente (sin duplicar).
- **Tarjetas a crear**: propuestas deterministas desde conceptos, preguntas, elementos de actividades (vocabulario, expresiones, personas, acontecimientos, línea temporal) y marcas con etiqueta de la sesión, con dominio y tipo sugeridos. Usan las propuestas de la Fase 4: ninguna tarjeta se crea sin aprobarla en el editor; la tarjeta queda enlazada a la fuente (y a la marca o cita de origen).
- **Elementos a verificar**: notas "a verificar" y elementos de "Verificación de fuentes"; se pueden marcar como verificados (una vez) o dejar pendientes.
- **Repaso de seguimiento**: fecha (mañana, 3 días, 1 semana o personalizada; convención); la sección Vídeo lista los vencidos. El seguimiento pide responder las preguntas clave de memoria antes de mostrar las notas, y ofrece practicar (Fase 3) las tarjetas creadas desde el vídeo.
- **Historial de sesiones de vídeo** por fuente y global, con "Tiempo dedicado" separado de lo producido (notas, actividades, tarjetas creadas), sin puntuación combinada.
- **Plan diario (Fase 5)**: los minutos de sesiones de vídeo cuentan como tiempo semanal del dominio.

Fuera de alcance: programador automático de repasos, notificaciones del sistema, IA.

## Capabilities
### New Capabilities
- `video-consolidation`: consolidación, propuestas de tarjetas, verificación, seguimiento e historial de sesiones de vídeo.

### Modified Capabilities
- `focus-sessions`: requisito nuevo, el plan diario suma el tiempo de sesiones de vídeo.

## Impact
Migración 0020 (`video_follow_up`; permiso de fijar `verified_at`). `domain/video_consolidation.rs`, `db/video_sessions.rs`, `db/extraction.rs` (propuestas con origen de vídeo), `db/focus.rs` (tiempo semanal). Frontend: pantalla de consolidación, seguimiento e historial en `src/features/video/`.

## Sensibilidad
- Datos/esquema: sí — tabla `video_follow_up`; propuestas nuevas en `extraction_candidate`; conceptos añadidos a la fuente.
- Migraciones: sí — 0020.
- Permisos/capabilities: no.
- Seguridad (CSP, updater, secretos, privacidad): no.
