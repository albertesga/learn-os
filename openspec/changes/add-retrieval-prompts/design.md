## Context
Fase 2 guarda `knowledge_question` (pregunta/tarea) sin estado propio. La Fase 3 tiene métodos por dimensión de capacidad (`practice_method.dimension_key`), pero el progreso se registra por tarjeta (`knowledge_evidence`). La Fase 8 necesita una unidad más fina: la pregunta, con su estado de conocimiento.

## Goals / Non-Goals
- Unidad de memoria = pregunta de recuperación; la tarjeta agrega.
- Plantillas en datos, generación pura en Rust y testeable.
- No: programar (cambio 2), corregir respuestas libres automáticamente, IA.

## Decisions
### Esquema (migración 0021)
| Tabla | Columnas clave | Notas |
|---|---|---|
| `retrieval_prompt_template` | `key` PK, `domain_id` NULL (= genérica), `card_type_keys_json` NULL (= todos los tipos del dominio), `knowledge_state`, `question_type`, `prompt_pattern` (p. ej. `¿Qué significa «{title}»?`), `answer_refs_json`, `requires_json` (campos o `@cloze`, `@distractors:N`, `@timeline_peers:N`, `@related:N`), `scheduler`, `sort_order`, `archived_at` | Semilla ~30 plantillas; sin borrado |
| `retrieval_prompt` | `id`, `uid`, `item_id` FK, `template_key` NULL, `legacy_question_id` NULL, `knowledge_state`, `question_type`, `prompt`, `answer`, `options_json`, `context_json` (frase con hueco, acontecimientos de cronología, partes del argumento), `scheduler`, `user_edited` 0/1, `needs_review` 0/1, `created_at`, `updated_at`, `archived_at` | `UNIQUE(item_id, template_key)`; sin borrado (trigger) |
CHECKs con los 7 estados (`recognition`, `meaning_recall`, `form_recall`, `contextual_use`, `written_production`, `spoken_production`, `delayed_application`), los 10 tipos (`free_recall`, `short_answer`, `multiple_choice`, `cloze`, `reverse_recall`, `explanation`, `comparison`, `timeline_reconstruction`, `argument_reconstruction`, `example_creation`) y la regla de programador: `CHECK (scheduler <> 'fsrs' OR knowledge_state IN ('recognition','meaning_recall','form_recall','contextual_use'))`.
Migración de datos: `INSERT INTO retrieval_prompt … SELECT … FROM knowledge_question WHERE kind = 'question'` (recuerdo libre / meaning_recall / fsrs, `legacy_question_id`). Las tareas de práctica (`practice_task`) siguen como están. **Ajuste en la implementación:** el editor de tarjeta sigue escribiendo `knowledge_question` (las versiones, la importación y la búsqueda de la Fase 2 no cambian) y cada pregunta activa se **refleja** como pregunta de recuperación (`legacy_question_id`); quitarla del editor archiva su pregunta de recuperación, y no se puede archivar desde el panel de preguntas. Las preguntas añadidas desde el panel son propias de `retrieval_prompt` (origen "user").

### Plantillas iniciales (resumen)
- Inglés (palabra, expresión, idiom, phrasal verb, colocación): significado (meaning_recall/short_answer), "¿Cómo se dice…?" desde la traducción o definición (form_recall/reverse_recall), huecos con un ejemplo que contenga el título (contextual_use/cloze), opción múltiple (recognition), frase escrita propia (written_production/example_creation, `skill`), frase oral propia (spoken_production/example_creation, `skill`), aplicación diferida (`none`).
- Inglés (regla gramatical, error común): explicación de la regla, corregir la frase del error común (contextual_use).
- Historia: respuesta corta (qué fue / quién fue), recuerdo inverso desde la definición, cronología (el hecho con fecha + 2 más con fecha, primero relacionados y luego otros del dominio, determinista; estado «Uso en contexto»), explicación de causas y consecuencias (si `explanation` no está vacía), comparación con una tarjeta relacionada.
- Retórica: explicar la técnica/falacia, identificarla en un ejemplo (opción múltiple), reconstruir el argumento (argumento/tesis: tesis, razones, garantía) [TOULMIN-1958], crear un ejemplo propio (`skill`).
- Humor: explicar la técnica, crear ejemplos (`skill`).
- Genéricas: recuerdo libre del título y recuerdo inverso de la definición.
El estado y tipo de cada plantilla es una decisión de producto, no un resultado científico; el principio de separar significado y forma sigue a [WEBB-2020].

### Dominio puro
`domain/retrieval_prompt.rs`: `generate(card: &CardSnapshot, templates: &[Template], peers: &[PeerCard], seed) -> Vec<PromptDraft>`; `cloze_from_examples`, `pick_distractors` (determinista con semilla = id de tarjeta), `scheduler_allowed(state, scheduler)`. El repositorio aplica: inserta las que faltan, no toca las `user_edited`, marca `needs_review` si la condición deja de cumplirse.

### IPC
| Comando | Entrada | Salida | Errores |
|---|---|---|---|
| `list_retrieval_prompts` | `item_id` | `RetrievalPrompt[]` | NotFound |
| `create_retrieval_prompt` | `item_id`, estado, tipo, enunciado, respuesta, opciones? | `RetrievalPrompt` | Validation |
| `update_retrieval_prompt` | `id`, campos | `RetrievalPrompt` | Validation, NotFound |
| `archive_retrieval_prompt` | `id` | `()` | NotFound |
| `regenerate_retrieval_prompts` | `item_id` | `RetrievalPrompt[]` | NotFound |
| `list_prompt_templates` | `domain_id?` | `PromptTemplate[]` | — |
La creación/edición de tarjeta llama a la generación en la misma transacción. Sin permisos nuevos (comandos propios, capability `main` sin cambios).

## Risks / Trade-offs
- Demasiadas preguntas por tarjeta → carga de repaso alta. Mitigación: las preguntas nuevas entran limitadas por día (cambio 2) y el usuario puede archivar.
- Huecos con detección ingenua (coincidencia sin mayúsculas, sin flexión): una frase con "made ends meet" no genera hueco. Supuesto aceptado.

## Supuestos
- La plantilla de cronología cae en «Uso en contexto» (no hay un estado de conocimiento cronológico entre los 7 pedidos).
- Las preguntas generadas con datos que ya no existen se marcan «requiere revisión»; las opciones de opción múltiple se fijan al generar.
- Al actualizar, las tarjetas existentes reciben sus preguntas en un rellenado único al abrir la app (`app_meta.retrieval_prompts_backfill`).
- Mínimo 3 distractores para opción múltiple: convención configurable.
- La traducción para "¿Cómo se dice…?" sale de `type_fields_json.translation` o, si no hay, de `short_definition`.
- Preguntas de la Fase 2 migran como meaning_recall/free_recall; el usuario puede cambiarles el estado.
