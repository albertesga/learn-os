## 1. Dominio y backend
- [x] 1.1 `domain/lesson.rs`: composición por duración, mezcla de repasos y nuevas, reglas de repetición y primer día; tests por escenario y de determinismo.
- [x] 1.2 `domain/answer_check.rs`: normalización, significados alternativos y erratas; tests con respuestas reales del paquete de inicio.
- [x] 1.3 `db/lesson.rs` y comandos `get_today`, `start_lesson`, `finish_lesson`, `close_abandoned_lesson`, `add_path_module` y `check_answer`, con wrappers Zod; tests de límites diarios, atraso, duplicados y transacción.
- [x] 1.4 Registro de la sesión como `focus_session`, salida a mitad y cierre de sesión abandonada; subida automática de estado por evidencia; tests de tiempo de hoy y estados.

## 2. Sesión
- [x] 2.1 Pantalla completa de sesión: progreso, pasos, corrección, repetición de fallos y teclado; tests de componente.
- [x] 2.2 Paso Usa (frase, voz con temporizador) y resumen final; tests.

## 3. Recorrido
- [x] 3.1 Hoy: propuesta única, duración, otros dominios, descanso y "Ver plan completo"; tests.
- [x] 3.2 Aprender: camino visual por dominio, detalle de tema y "Empezar"; tests.
- [x] 3.3 Bienvenida de tres preguntas con valores por defecto y reanudación; tests, incluido un perfil ya existente.

## 4. Verificación
- [x] 4.1 Recorrido completo desde base vacía hasta fin de sesión con el backend real; `scripts/verify.sh`, `openspec validate --strict`, `spec-verifier` y `learning-evidence-reviewer`.
