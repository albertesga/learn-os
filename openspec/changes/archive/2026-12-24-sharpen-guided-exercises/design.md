## Context
La composición es pura y determinista (`domain/lesson.rs`); `db/lesson.rs` le entrega las tarjetas en el orden del camino y las preguntas disponibles hoy. Las preguntas propias ya existen como preguntas de recuerdo sin plantilla.

## Decisions
- **Pregunta del primer día**: si la tarjeta no se responde escribiendo inglés y tiene preguntas propias, se usa una de ellas, elegida por el id de la tarjeta. Así, cuatro tarjetas nuevas no reciben cuatro preguntas iguales y el resultado sigue siendo determinista. Las demás llegan otros días, una por sesión. El inglés que se escribe conserva la traducción, que se corrige sola.
- **La genérica no se pierde**: sigue en Repasar y es la pregunta de las tarjetas sin preguntas propias. Si ya tiene repasos, sus repasos continúan.
- **Cercanía**: distancia en el orden del camino, con las 12 tarjetas más próximas del mismo tipo (convención). El orden del camino agrupa por tema y época, de modo que lo cercano es lo que se puede confundir.
- **Conocida** = tiene algún repaso registrado o es nueva de esta sesión. La línea de tiempo de Usa se monta solo con hechos conocidos y, si no llegan a tres, la fase pide frases propias; en la galería, una línea con hechos sin estudiar es calentamiento y no se guarda. El intento es evidencia de todas sus tarjetas, y no puede serlo de una que no se ha visto.
- **Turnos**: las preguntas nuevas de tarjetas de otros días se reparten por estado de conocimiento, una de cada por vuelta.
- **Supuesto**: no se añaden preguntas al límite diario; cambia cuáles se eligen.

## Fuentes
- Recuperación activa: `[ROEDIGER-KARPICKE-2006]`, con sus límites. Variar los formatos y elegir distractores cercanos son convenciones de diseño, no datos de ese estudio.

## Risks
- Dos tarjetas cercanas pueden parecerse demasiado: se mantiene la regla de no ofrecer opciones que compartan significado con la correcta.
