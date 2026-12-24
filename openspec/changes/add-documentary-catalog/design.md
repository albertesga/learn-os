## Context
Las sesiones de vídeo ya guardan notas, pausas, actividades y consolidación. Falta contenido: el usuario tiene que traer cada enlace.

## Decisions
- **Catálogo en el binario** (`starter-pack/documentaries.json`), junto al paquete de temas. `domain/documentary.rs` lo lee y lo valida con las claves de los temas; un comando de solo lectura lo entrega.
- **Sin capa de datos nueva**: guardar la fuente y empezar la sesión usan `create_video_source` y `start_video_session`. Se reconoce un documental ya guardado por su enlace exacto.
- **Selección**: solo vídeos subidos por su autor, productora o institución. Se comprueba uno a uno que existen, su título, su canal y su duración, y la fecha queda en el archivo. Un vídeo resubido por terceros queda fuera aunque sea bueno.
- **Preguntas guía**: salen de la descripción oficial del vídeo y del tema, y van como objetivo de la sesión. Ver con una pregunta en mente es la idea de las actividades de predicción ya especificadas; aquí es una ayuda, no una medida.
- **Navegador primero en vídeos de YouTube**: YouTube exige `Referer` y hay informes de que WKWebView no lo envía desde un esquema propio, así que el reproductor integrado puede fallar en macOS. El botón principal abre el navegador y arranca el reloj; verlo en la app queda como segunda opción.
- **Intervalo de pausa**: 5 minutos en vídeos de menos de 20 y el valor habitual en el resto. Convención configurable en la sesión.

## Risks
- Un enlace puede caducar: la fecha de comprobación se ve y cada vídeo se abre fuera de la app, así que un fallo no afecta a los datos. Los de canales que retiran vídeos se evitan cuando hay alternativa.
- El idioma: los documentales en inglés llevan su etiqueta visible; en los otros dominios se prefiere el español.
