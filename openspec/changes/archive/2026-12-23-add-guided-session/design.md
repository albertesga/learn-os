## Context
Las piezas existen (plan diario, ruta, cola de repaso, preguntas por estado, práctica, sesiones Focus), pero cada una es una pantalla con su configuración. Este cambio las encadena.

## Decisiones
- **Compositor puro** `domain/lesson.rs`: recibe la cola de hoy, las tarjetas nuevas de la ruta, los ajustes de repaso y una semilla, y devuelve los pasos. `db/lesson.rs` solo lee y le pasa los datos.
- **Tamaños** (convenciones del producto, constantes en un único sitio): 5 min = hasta 2 tarjetas nuevas; 12 min = 4; 20 min = 5. El resto del tiempo se llena con repasos, estimados con la mediana ya usada por la cola (20 s sin datos). Los límites diarios (10 preguntas nuevas, 100 repasos, 30 min) mandan siempre: las nuevas solo ocupan lo que dejan los repasos vencidos.
- **Sin nada pendiente**: la sesión pregunta de memoria tarjetas ya estudiadas, sin registrar repasos; la producción final sí se guarda como práctica. Las tarjetas que el límite deja para mañana no se enseñan.
- **Pasos y registro**

  | Paso | Pregunta | Se guarda como |
  |---|---|---|
  | Conoce | Ninguna | Tarjeta estudiada en la sesión; sin evidencia de recuerdo |
  | Reconoce | `recognition` si la tarjeta la tiene | Repaso; si no la tiene, calentamiento sin registro |
  | Recuerda | Primer día `meaning_recall`; después `form_recall` o `contextual_use` | Repaso |
  | Usa | Producción escrita (dos frases o ejemplos, tres remates), oral u ordenar una línea del tiempo | Intento de práctica con rúbrica o `log_prompt_practice` |

- **Valoración**: acierto = Bien, fallo o "No lo sé" = Otra vez. Las respuestas abiertas ofrecen "No me salió", "A medias" y "Me salió" (Otra vez, Difícil, Bien). El usuario puede cambiarla, como ya exige el motor.
- **Tiempo**: la sesión se guarda como `focus_session` (origen `daily_plan` o `domain`), que es de donde salen el tiempo de hoy, el calendario y las analíticas. Así no hace falta esquema nuevo. Al salir se completa con el tiempo activo. Si queda una sesión abierta por un cierre inesperado, se completa al volver con el tiempo hasta el último evento. Una sesión a medida que el usuario pausó no se cierra sola: Hoy ofrece seguirla o terminarla.
- **Añadir tema**: usa la vista previa e importación existentes con la decisión por defecto (crear nuevas, enlazar duplicadas).
- **Bienvenida**: valores por defecto de cinco días de estudio de lunes a viernes, minutos semanales repartidos por orden de preferencia y formato Focus. Se guardan con `save_learning_profile`, con las validaciones actuales.
- **Lo que se conserva**: "Repasar" y "Sesión a medida" (Focus) siguen en Practicar para quien quiera control fino.

## Comandos IPC (Result<T, AppError>)
- `get_today({ utcOffsetMinutes }) -> Today { status, suggestedDomainId, reason, defaultMinutes, spentMinutes, domains[] }`. Cada dominio trae su tema, las tarjetas que se añadirían y, por duración, cuántas nuevas y repasos. Solo lectura.
- `start_lesson({ domainId, moduleKey?, minutes, seed, audio }) -> LessonRun { sessionId, title, addedCards, note, steps[] }`. Añade el tema si hace falta, compone y abre la sesión de estudio.
- `finish_lesson({ sessionId }) -> LessonSummary`. Cierra la sesión y resume. Repetirlo no cambia nada.
- `close_abandoned_lesson() -> bool`. Al abrir la app: cierra solo una sesión guiada sin terminar; las sesiones a medida no se tocan.
- `add_path_module({ domainId, moduleKey }) -> { created, linked }`. Transacción única; repetirlo no hace nada.
- `check_answer({ itemId, accepted[], given }) -> correct | typo | wrong`. Solo lectura.
- Guardado con `record_review`, `submit_practice_attempt` y `log_prompt_practice`, ya existentes. No hacen falta permisos de capability nuevos.

## Decisión: estado de la tarjeta
Hasta ahora el estado solo cambiaba a mano, así que una meta como "Recordar 50 tarjetas" no avanzaba al estudiar. Un acierto registrado sube la tarjeta al estado más alto que respalda su evidencia, con las reglas que ya existían. Una bajada (del usuario o por fallo tras consolidar) se respeta: después solo sube el usuario. Para subir se descartan los aciertos con la respuesta a la vista (reconocimiento y ordenar), también al contar días distintos. Al repasar una línea del tiempo solo puntúa el lugar de la tarjeta preguntada.

## Supuestos
- Conoce, Reconoce, Recuerda y Usa es una secuencia del producto. Recuperar antes de ver la respuesta y espaciar tienen respaldo [DUNLOSKY-2013] [ROEDIGER-KARPICKE-2006]; el orden concreto, los tamaños y las duraciones son convenciones.
- Tolerancia de erratas (convención): por palabra, distancia de edición 1 de 5 a 8 letras y 2 a partir de 9; ninguna en palabras más cortas, cifras o números romanos, y 2 como máximo en toda la respuesta. Los espacios de más o de menos se perdonan.
- Las comas separan significados solo fuera de frases con puntuación propia; " / " separa siempre.

## Riesgos
- Aceptar una errata que en realidad es otra palabra válida (por ejemplo "than" y "then"): si lo escrito coincide con otra tarjeta del usuario, cuenta como fallo; en el resto, el usuario puede responder "No era eso".
- La última pareja de Emparejar sale por eliminación: por eso ese formato solo da evidencia de reconocimiento.
- Marcar Bien por defecto puede alargar intervalos de algo que costó: el usuario puede bajar a Difícil desde el propio resultado.
