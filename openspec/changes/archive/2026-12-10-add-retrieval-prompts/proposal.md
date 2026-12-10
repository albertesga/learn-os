## Why
Hoy una tarjeta tiene un único "próximo repaso" y su progreso es global. Pero reconocer "to make ends meet" no implica poder decirlo ni usarlo en una frase propia: el significado y la forma se aprenden y se olvidan por separado [WEBB-2020]. La Fase 8 pide memoria **por pregunta** y estados de conocimiento distintos.

Primer cambio de la Fase 8 (motor de repaso). Los siguientes (`add-review-scheduler`, `add-skill-practice-scheduler`) programan estas preguntas.

## What Changes
- **Preguntas de recuperación** (`retrieval_prompt`): una tarjeta tiene varias, cada una con su **estado de conocimiento** (reconocimiento, recuerdo de significado, recuerdo de forma, uso en contexto, producción escrita, producción oral, aplicación diferida), su **tipo de pregunta** (recuerdo libre, respuesta corta, opción múltiple, huecos, recuerdo inverso, explicación, comparación, reconstrucción de cronología, reconstrucción de argumento, creación de ejemplos) y su **programador** (`fsrs`, `skill` o `none`).
- **Plantillas por tipo de tarjeta** como datos: generan sin LLM las preguntas por defecto de cada tarjeta desde sus campos (p. ej., expresión inglesa → significado, "¿cómo se dice…?", huecos con un ejemplo propio, frase escrita, frase oral). Solo se genera una pregunta si la tarjeta tiene los datos que necesita (p. ej., huecos solo si un ejemplo contiene la expresión).
- **Generación automática e idempotente** al crear o editar una tarjeta; el usuario puede editar, archivar o añadir preguntas propias.
- Las **preguntas existentes** de la Fase 2 (`knowledge_question` de tipo pregunta) pasan a ser preguntas de recuperación de recuerdo libre.
- La tarjeta muestra sus preguntas agrupadas por estado de conocimiento.

Fuera de alcance: programar repasos (cambio 2), habilidades productivas (cambio 3), corrección automática de respuestas libres, IA.

## Capabilities
### New Capabilities
- `retrieval-prompts`: preguntas de recuperación por tarjeta, estados de conocimiento, tipos de pregunta y plantillas.

### Modified Capabilities
- `knowledge-cards`: las preguntas de la tarjeta se convierten en preguntas de recuperación.

## Impact
Migración 0021 (`retrieval_prompt`, `retrieval_prompt_template` + semilla). `domain/retrieval_prompt.rs` (generación pura), `db/retrieval_prompts.rs`, comandos IPC nuevos, `src/features/knowledge/` (sección de preguntas). Conflicto posible con la Fase 7 (también usa 0021/0022): se renumerará la que se mergee después.

## Sensibilidad
- Datos/esquema: sí — tablas nuevas y conversión de `knowledge_question` en preguntas de recuperación.
- Migraciones: sí — 0021.
- Permisos/capabilities: no.
- Seguridad (CSP, updater, secretos, privacidad): no.
