## Why
Hasta ahora el "próximo repaso" se fija a mano y la cola de repaso de Focus solo lee esa fecha. La Fase 8 pide un motor que genere los repasos solo, use FSRS para el conocimiento declarativo, controle la carga diaria sin acumular un atraso infinito, guarde un historial inmutable por pregunta y solo marque una tarjeta como consolidada con evidencia suficiente.

Segundo cambio de la Fase 8; depende de `add-retrieval-prompts`.

## What Changes
- **FSRS integrado con la librería oficial** `fsrs` (fsrs-rs, crate 7.0.0, BSD-3-Clause, organización open-spaced-repetition) [FSRS], usando los parámetros por defecto de **FSRS-6**. Solo para preguntas con programador `fsrs` (conocimiento declarativo).
- **Repaso con Again / Hard / Good / Easy** (Otra vez / Difícil / Bien / Fácil), con atajos 1–4, respuesta rápida y detalle opcional (comentario, dificultad percibida, respuesta escrita). Se registra valoración y hora, y se mide el tiempo de respuesta.
- **Historial de repasos inmutable** por pregunta (`review_log`): tarjeta, pregunta, nº de intento, resultado, fecha, dificultad, tiempo, comentario, estado de memoria antes/después y próximo repaso. Corregir un repaso crea un registro nuevo que lo anula; nunca se modifica.
- **Repasos generados automáticamente**: cada pregunta FSRS nueva entra en la cola; tras cada repaso se programa el siguiente.
- **Gestión de carga**: máximo de repasos al día, máximo de minutos al día, ventanas preferidas, preguntas nuevas al día y prioridad (por tarjeta y por dominio). Si se acumulan: primero lo vencido importante, las nuevas se limitan o se pausan, se puede posponer y la app explica qué se ha dejado para otro día y por qué.
- **Estado de consolidación por evidencia**: política por tipo de contenido (configurable) sobre los estados de conocimiento; "Consolidado" solo con evidencia suficiente; recordar ≠ aplicar. Textos sin certeza científica.
- **Integración**: el "próximo repaso" de la tarjeta (Fase 2) pasa a calcularse desde sus preguntas (fijarlo a mano queda como "repasar en esta fecha"); la cola de repaso de Focus (Fase 5) usa la cola diaria del motor y sus valoraciones.
- Pantalla **Repaso** (cola de hoy, sesión de repaso, aplazados, ajustes) y detalle de memoria por pregunta en la tarjeta.

Fuera de alcance: optimizar parámetros FSRS con el historial propio (la librería lo permite; se propondrá cuando haya datos), notificaciones del sistema, sincronización, IA.

## Capabilities
### New Capabilities
- `review-engine`: programación FSRS, valoraciones, historial, carga y cola diaria, aplazamientos y estado de consolidación por pregunta.

### Modified Capabilities
- `focus-sessions`: la cola de repaso usa el motor.
- `knowledge-cards`: próximo repaso calculado y reglas de consolidación por estado de conocimiento.

## Impact
Dependencia nueva `fsrs = "=7.0.0"` (Rust; sin red, sin LLM). Migración 0022 (`review_settings`, `review_schedule`, `review_log`, `review_deferral`, `consolidation_policy`, prioridad en `knowledge_item`). `domain/review.rs`, `domain/review_queue.rs`, `domain/consolidation.rs`, `db/review.rs`, `db/focus.rs`, `db/knowledge.rs`. Frontend `src/features/review/`.

## Sensibilidad
- Datos/esquema: sí — tablas nuevas, historial append-only, cambio de semántica de `next_review_at`.
- Migraciones: sí — 0022.
- Permisos/capabilities: no.
- Seguridad (CSP, updater, secretos, privacidad): no (dependencia Rust nueva, sin red).
