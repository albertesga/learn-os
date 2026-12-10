## Context
Reutiliza: tarjetas y evidencia (Fase 2), temas (`knowledge_topic`), registro de métodos y motor de ejercicios (Fase 3: `practice_method`, `exercise::generate`, `practice_attempt` inmutable con evidencia en la tarjeta), perfil (preferencia Focus, minutos semanales por dominio, ranking, disponibilidad diaria, `maxNewConcepts`) y el editor de tarjetas. No hay programador de repasos: la cola usa `knowledge_item.next_review_at` fijado a mano.

## Decisions
1. **Etapas y mapa etapa→método como datos** (0014): `focus_stage(key, label, description, weight, offers_methods, sort_order)` con `warm_up, input, understanding, retrieval, application, reflection` y pesos 2/3/2/3/3/1 (convención configurable). `focus_stage_method(stage_key, method_key, sort_order)`. Validación en Rust: calentamiento y recuperación solo admiten métodos con interacción `recall|cloze|choice|ordering`; input y reflexión no tienen métodos. Un dominio sin motor propio ve los métodos del motor genérico (como en la Fase 3).
2. **Método nuevo `en_grammar_practice`** (0014): interacción `structured`, tipos `grammar_rule` y `common_mistake`, dimensión nueva `en_grammar` (Gramática; no se mezcla con el vocabulario de `en_written`, ver skill `cefr-english`), rúbrica nueva `en_grammar_rubric` (regla con mis palabras, frases correctas, corrijo el error típico, contextos distintos). Evidencia `practical_heuristic` sin cita. Usa `params.fields` existentes; no requiere código de generación nuevo.
3. **Tablas** (0015):
   - `focus_session(id, domain_id, origin CHECK IN ('domain','topic','card','review_queue','objective','daily_plan'), topic_id NULL, item_id NULL, objective, planned_minutes CHECK 5..240, scope_item_ids_json, status CHECK IN ('active','paused','completed'), current_stage INTEGER, notes, difficulties, reflection, confidence NULL CHECK 1..5, active_seconds NULL, started_at, ended_at NULL, created_at)`. Trigger: UPDATE rechazado si `OLD.status = 'completed'`; DELETE siempre rechazado. Un índice único parcial garantiza una sola sesión con `status IN ('active','paused')`.
   - `focus_session_stage(session_id, position, stage_key, method_key NULL, planned_minutes ≥1, PRIMARY KEY(session_id, position))`: plan fijado al empezar; inmutable (triggers).
   - `focus_session_event(id, session_id, kind CHECK IN ('start','pause','resume','auto_pause','stage_start','stage_complete','stage_skip','complete'), position NULL, at)`: append-only.
   - `focus_session_attempt(session_id, attempt_id UNIQUE, position)`: append-only, enlace con `practice_attempt` (no se toca 0010).
   - `focus_session_item(session_id, item_id, role CHECK IN ('studied','created'), at, PRIMARY KEY(session_id,item_id,role))`: append-only.
   El ámbito se congela al empezar en `scope_item_ids_json` (tarjetas activas del origen, máx. 500) para que el registro no cambie si luego se reorganiza la biblioteca.
4. **Dominio puro `domain/focus.rs`** (tests unitarios): `allocate_minutes(total, stages, weights)` (mayores restos, mínimo 1, suma exacta); `active_seconds(events, now)` (suma de intervalos start/resume→pause/auto_pause/complete); `recovery_pause_at(last_event_at, remaining_planned)`; `stage_states(events, n)`; `daily_plan(input)`; `summarize(session, attempts, items)`; validaciones de duración, etapas y origen.
5. **Convenciones documentadas** (configurables como constantes en `domain/focus.rs`):
   - Recuperación tras cierre: al cargar una sesión `active` cuyo último evento es más antiguo que 5 min, se registra `auto_pause` en `min(ahora, último evento + minutos planificados restantes)`. Así una sesión olvidada no suma la noche.
   - Plan diario: dominio seleccionado con mayor `weeklyMinutes − minutos Focus dedicados en la semana actual de lunes a domingo según la zona local del equipo (solo sesiones terminadas)`; empate → menor `priorityRank`. Duración = preferencia Focus, limitada a los minutos disponibles hoy (día de disponibilidad) menos lo ya dedicado hoy (día local), con mínimo 5; si hoy no es día de estudio, se indica y se usa la preferencia. Etapas: Calentamiento si hay repasos vencidos; Input si hay tarjetas nuevas; Recuperación, Aplicación y Reflexión siempre. Métodos: el primero que ofrece el mapa para el dominio; el usuario puede cambiarlo antes de empezar o durante la etapa.
   - "Concepto nuevo": tarjeta del registro sin evidencia de práctica ni recuperación anterior a `started_at`, o creada en la sesión.
   - "Repaso completado": intento con interacción `recall|cloze|choice|ordering`; "tarea completada": cualquier otro intento.
   - "Aprendizaje demostrado": recuperaciones y reconocimientos acertados (y de ellos los demorados, según la regla de la Fase 3) y producciones con resultado acierto por rúbrica. Son resultados de intentos, autoevaluados salvo elección y ordenación (corrección automática); la UI lo indica. El tiempo nunca se combina con estas cifras.
   - Recuperación tras cierre: también se aplica antes de pausar o terminar (portátil dormido con la app abierta), y un intento guardado cuenta como actividad.
   Principio de recuperación antes de consultar: [ROEDIGER-KARPICKE-2006], [DUNLOSKY-2013]. El orden y los pesos de las etapas son convención del producto, no evidencia.
6. **Ejercicios con ámbito**: `exercise::generate` recibe un `focus: Option<&[i64]>` que restringe solo la elección de tarjetas principales; los distractores siguen saliendo del pool del dominio. `GenerateInput` añade `focusSessionId?`; el repositorio lee el ámbito de la sesión. `AttemptInput` añade `focusSessionId?` y `stagePosition?`; el intento y su enlace se insertan en la misma transacción (rechazado si la sesión no está activa).
7. **IPC** (todos `async`, `Result<T, AppError>`; errores `validation` con issues, `notFound`, `conflict` para sesión ya abierta o sesión cerrada). Sin permisos nuevos:
   - `get_focus_setup({ domainId }) -> FocusSetup` (etapas con métodos ofrecidos, preferencias, duraciones, nº de repasos vencidos y tarjetas nuevas).
   - `get_focus_daily_plan() -> DailyPlan | { status: 'unavailable', reason }`.
   - `preview_focus_plan(FocusStartInput) -> PlannedStage[]` (reparto y validación sin guardar).
   - `start_focus_session(FocusStartInput) -> FocusSessionDetail`.
   - `get_open_focus_session() -> FocusSessionDetail | null` (aplica la recuperación tras cierre).
   - `record_focus_event({ sessionId, kind, position? }) -> FocusSessionDetail` (pause, resume, stage_start, stage_complete, stage_skip; transiciones validadas en Rust).
   - `save_focus_notes({ sessionId, notes }) -> ()`.
   - `list_focus_scope_items({ sessionId }) -> ScopeItem[]` (nuevas primero, límite de nuevas del perfil).
   - `mark_focus_item({ sessionId, itemId, role }) -> ()`.
   - `complete_focus_session({ sessionId, difficulties, reflection, confidence? }) -> FocusSessionDetail`.
   - `get_focus_session({ sessionId }) -> FocusSessionDetail` y `list_focus_sessions({ domainId?, limit }) -> FocusSessionSummary[]`.
   - `list_review_queue({ domainId }) -> ReviewQueueItem[]`.
   - Cambios: `generate_exercise` y `submit_practice_attempt` aceptan `focusSessionId` opcional.
8. **UI** `src/features/focus/`: `FocusHome` (plan diario, reanudar sesión abierta, formulario de inicio con origen/dominio/tema/tarjeta/objetivo, duración y etapas, historial), `FocusSessionView` a pantalla completa dentro de la ventana (el shell no se renderiza), con `StageProgress`, `SessionTimer` (tiempo derivado: el backend devuelve `activeSeconds` y `runningSince`; el cliente solo suma el segundo en curso para mostrarlo), panel por etapa (`ExerciseRunner` con contexto de sesión; `InputStage` con lista de tarjetas y "Nueva tarjeta" que abre `CardEditor`; `ReflectionStage`), `Notes` y `FocusSummary` con las dos columnas "Tiempo dedicado" / "Aprendizaje demostrado". Sección "Focus" en la navegación y botón "Sesión Focus" en la ficha de tarjeta. Sin animaciones (`transition` ni `animate-*`).

## Supuestos
- "Modo sin distracciones" = vista dentro de la ventana sin navegación ni captura rápida; la pantalla completa del sistema queda fuera (requiere permiso de ventana).
- La confianza es global por sesión (1-5) y es autopercibida.
- Marcar como estudiada no crea evidencia (leer no es practicar), coherente con los estados basados en evidencia.
- Las plantillas `session_template` de la Fase 3 se mantienen en el registro, sin uso en Focus por ahora.
- Las tarjetas creadas en sesión usan el editor normal y su comando; después se enlazan con `mark_focus_item(role='created')`.
- Al completar o saltar la etapa en curso, el backend inicia la siguiente etapa pendiente (un solo evento del usuario). Al empezar la sesión se inicia la primera etapa.
- "Cambiar de método" durante una etapa es una elección de la interfaz: el plan guardado no cambia, pero cada intento registra el método realmente usado.
- La etapa Reflexión muestra el mismo formulario que el cierre (qué costó, reflexión, confianza); guardarlo termina la sesión.
- Al terminar antes, la etapa en curso se muestra como "Sin terminar" y las pendientes como "No realizada".
- Una tarjeta creada en la sesión se añade a su ámbito para poder practicarla en etapas posteriores; si se crea en otro dominio, no se enlaza y se avisa.
- Sin animaciones propias; el botón compartido conserva su transición de color al pasar el ratón.
- El modo sin distracciones desmonta la cabecera (navegación y captura rápida, incluido su atajo) sin desmontar la sesión.

## Risks / Trade-offs
- Ámbitos pequeños dan ejercicios insuficientes → mensajes de qué falta y opción de saltar o cambiar de método.
- La recuperación tras cierre es una aproximación; se documenta y el tiempo dedicado se etiqueta como tal.
