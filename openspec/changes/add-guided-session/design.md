## Context
Las piezas existen (plan diario, ruta, cola de repaso, preguntas por estado, práctica, sesiones Focus), pero cada una es una pantalla con su configuración. Este cambio las encadena.

## Decisiones
- **Compositor puro** `domain/lesson.rs`: recibe la cola de hoy, las tarjetas nuevas de la ruta, los ajustes de repaso y una semilla, y devuelve los pasos. `db/lesson.rs` solo lee y le pasa los datos.
- **Tamaños** (convenciones del producto, constantes en un único sitio): 5 min = hasta 2 tarjetas nuevas; 12 min = 4; 20 min = 5. El resto del tiempo se llena con repasos, estimados con la mediana ya usada por la cola (20 s sin datos). El límite diario de preguntas nuevas (10) manda siempre.
- **Pasos y registro**

  | Paso | Pregunta | Se guarda como |
  |---|---|---|
  | Conoce | Ninguna | Tarjeta estudiada en la sesión; sin evidencia de recuerdo |
  | Reconoce | `recognition` si la tarjeta la tiene | Repaso; si no la tiene, calentamiento sin registro |
  | Recuerda | Primer día `meaning_recall`; después `form_recall` o `contextual_use` | Repaso |
  | Usa | Producción escrita u oral | Intento de práctica con rúbrica o `log_prompt_practice` |

- **Valoración**: acierto = Bien, fallo o "No lo sé" = Otra vez. Las respuestas abiertas ofrecen "No me salió", "A medias" y "Me salió" (Otra vez, Difícil, Bien). El usuario puede cambiarla, como ya exige el motor.
- **Tiempo**: la sesión se guarda como `focus_session` (origen `daily_plan` o `domain`), que es de donde salen el tiempo de hoy, el calendario y las analíticas. Así no hace falta esquema nuevo. Al salir se completa con el tiempo activo. Si queda una sesión abierta por un cierre inesperado, se completa al volver con el tiempo hasta el último evento. Una sesión a medida que el usuario pausó no se cierra sola: Hoy ofrece seguirla o terminarla.
- **Añadir tema**: usa la vista previa e importación existentes con la decisión por defecto (crear nuevas, enlazar duplicadas).
- **Bienvenida**: valores por defecto de cinco días de estudio de lunes a viernes, minutos semanales repartidos por orden de preferencia y formato Focus. Se guardan con `save_learning_profile`, con las validaciones actuales.
- **Lo que se conserva**: "Repasar" y "Sesión a medida" (Focus) siguen en Practicar para quien quiera control fino.

## Comandos IPC (Result<T, AppError>)
- `compose_lesson({ domainId?, moduleKey?, minutes, seed }) -> Lesson { domainId, moduleTitle, reason, newCards, reviews, steps[] }`. Solo lectura. Errores: `validation`, `not_found`.
- `check_answer({ promptId, given }) -> { verdict: correct|typo|wrong, expected, accepted[] }`. Solo lectura.
- `start_module({ domainId, moduleKey }) -> { created, linked }`. Transacción única.
- Guardado con `record_review`, `submit_practice_attempt`, `log_prompt_practice`, `start_focus_session` y `complete_focus_session`, ya existentes. No hacen falta permisos de capability nuevos.

## Supuestos
- Conoce, Reconoce, Recuerda y Usa es una secuencia del producto. Recuperar antes de ver la respuesta y espaciar tienen respaldo [DUNLOSKY-2013] [ROEDIGER-KARPICKE-2006]; el orden concreto, los tamaños y las duraciones son convenciones.
- Tolerancia de erratas (convención): distancia de edición 1 en respuestas de 5 a 8 letras y 2 a partir de 9; ninguna en más cortas.

## Riesgos
- Aceptar una errata que en realidad es otra palabra válida (por ejemplo "than" y "then"): si lo escrito coincide con otra tarjeta del usuario, cuenta como fallo.
- Marcar Bien por defecto puede alargar intervalos de algo que costó: el usuario puede bajar a Difícil desde el propio resultado.
