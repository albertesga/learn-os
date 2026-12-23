## Context
`practice_method.interaction` está cerrado por esquema y los métodos son filas sembradas. Crear metodologías nuevas exigiría una migración que no aporta nada al usuario: un formato es otra manera de presentar una pregunta que la tarjeta ya tiene.

## Decisiones
- **Formato = código**, en `domain/exercise_format.rs`: clave, dominio, datos necesarios, estado y método equivalente.

  | Formato | Dominio | Necesita | Estado | Si no hay pregunta disponible |
  |---|---|---|---|---|
  | Emparejar | cualquiera | 4 tarjetas con definición | recognition | calentamiento |
  | Escucha y elige | Inglés | significado, voz | recognition | calentamiento |
  | Dictado | Inglés | ejemplo, voz | ninguno | calentamiento |
  | Ordena la frase | Inglés | ejemplo de 4 a 12 palabras | ninguno | calentamiento |
  | Escribe la traducción | Inglés | significado | meaning_recall o form_recall | `en_meaning_recall`, `en_form_recall` |
  | ¿En qué siglo? | Historia | fecha no disputada | ninguno | calentamiento |
  | Pistas | Historia | 4 personajes o hechos | ninguno | calentamiento |
  | ¿Qué fue antes? | Historia | 2 fechas sin solape | ninguno | calentamiento |
  | Línea del tiempo | Historia | 3 fechas | contextual_use | `hi_timeline` |
  | Caza el recurso | Retórica | ejemplo y 3 distractores | recognition | calentamiento |
  | Verdadero o falso | Retórica, Historia | 2 definiciones del mismo tipo | ninguno | calentamiento |
  | Argumento de un minuto | Retórica | nada | producción | `rh_one_minute` |
  | ¿Qué técnica es? | Humor | ejemplo y 3 distractores | recognition | calentamiento |
  | Tres remates | Humor | una técnica | producción | `ge_example_generation` |

- **Verdadero o falso** empareja el título de una tarjeta con su definición o con la de otra del mismo tipo; al corregir se muestra siempre la definición real, para no dejar fijada la falsa.
- **Tres remates** se guarda como `ge_example_generation` sobre la tarjeta de la técnica, con su rúbrica en palabras del ejercicio: `hu_punchlines` exige una tarjeta de premisa y aquí la premisa la pone la app.
- **Tarjetas sin estudiar**: en la galería salen como calentamiento; su primera pregunta registrada llega después de leerlas en Conoce.
- **Fechas**: "¿En qué siglo?" solo pregunta si todo el margen de la fecha cae en un siglo y el título no lo dice.
- **Rondas** de 8 preguntas en la galería (2 tableros, 3 líneas del tiempo o una producción). En la sesión guiada, el compositor rota los formatos disponibles y no repite el mismo dos veces seguidas.
- **Voz**: `speechSynthesis` con `voice.localService === true` e idioma `en-*`. Se comprueba al arrancar; la lista puede llegar tarde, así que se escucha `voiceschanged`.
- **Sin arrastrar**: ordenar y emparejar funcionan por pulsación, también en ratón.
- **Componente común** de ronda (cabecera, corrección, seguir) compartido con la sesión guiada.

## Comandos IPC (Result<T, AppError>)
- `list_exercise_formats() -> [{ key, domainId, available, missing? }]`. Solo lectura.
- `compose_round({ format, domainId, count, seed }) -> Round { steps[] }`. Solo lectura. Errores: `validation`, `not_found`.
Guardado con los comandos existentes. No hacen falta permisos de capability nuevos.

## Supuestos
- Los formatos cerrados sirven para variar y calentar; no se afirma que enseñen más que recordar sin ayuda. La app no mezcla su evidencia con la de recuerdo o producción: es una decisión del producto.
- El número de opciones (4) y de preguntas por ronda son convenciones.

## Riesgos
- La voz del sistema en la webview de macOS no se puede probar en este entorno: queda como comprobación manual y los formatos se ocultan si no hay voz.
- Definiciones largas en tarjetas pequeñas: se recortan por frase completa, nunca a mitad de palabra.
