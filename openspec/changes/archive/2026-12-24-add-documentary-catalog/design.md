## Context
Las sesiones de vídeo ya guardan notas, pausas, actividades y consolidación. Falta contenido: el usuario tiene que traer cada enlace.

## Decisions
- **Catálogo en el binario** (`starter-pack/documentaries.json`), junto al paquete de temas. `domain/documentary.rs` lo lee y lo valida con las claves de los temas; un comando de solo lectura lo entrega.
- **Sin capa de datos nueva**: guardar la fuente y empezar la sesión usan `create_video_source` y `start_video_session`. Se reconoce un documental ya guardado por su enlace exacto.
- **Selección**: solo vídeos subidos por su autor, productora, cadena o institución. Se comprueba uno a uno que existen, su título, su canal y su duración, y la fecha queda en el archivo. Un vídeo resubido por terceros queda fuera aunque sea bueno.
- **Solo ficha**: un documental reconocido que no se encontró gratis entra con su ficha de FilmAffinity, autor y año. Una entrada sin vídeo y sin ficha no es válida.
- **Nota y votos**: copiados a mano de la ficha y fechados en `checkedOn`. La app no los consulta: cambian con el tiempo y pedirlos desde la app sería una petición de red nueva. Se enseñan como un dato ajeno, no como una recomendación de la app ni una medida de aprendizaje.
- **Año y autor**: los de su ficha cuando la hay; si no, los que da el canal.
- **Abrir la ficha**: `documentary_open_page` recibe la clave, nunca una dirección, y abre la del catálogo. La dirección se valida en los tests (solo `https://www.filmaffinity.com/es/filmN.html`).
- **Caducidad** (`watch.until`): 3Cat anuncia hasta cuándo ofrece algunos vídeos. El comando compara con el día local y quita el vídeo pasado ese día, sin borrar nada de lo que el usuario guardó.
- **Catalán**: `ca` es un idioma más del catálogo. La etiqueta se ve siempre que no sea español.
- **Obras con tesis propia**: la descripción dice "defiende que…" cuando el documental sostiene una interpretación discutida, y las preguntas piden contrastarla.
- **Preguntas guía**: salen de la descripción oficial del vídeo o de su ficha y del tema; no se ha visto cada vídeo entero, y por eso preguntan y no afirman, y van como objetivo de la sesión. Ver con una pregunta en mente es la idea de las actividades de predicción ya especificadas; aquí es una ayuda, no una medida.
- **Navegador primero en vídeos de YouTube**: YouTube exige `Referer` y hay informes de que WKWebView no lo envía desde un esquema propio, así que el reproductor integrado puede fallar en macOS. El botón principal abre el navegador y arranca el reloj; verlo en la app queda como segunda opción.
- **Intervalo de pausa**: 5 minutos en vídeos de menos de 20 y el valor habitual en el resto. Convención configurable en la sesión.

## Risks
- La nota y los votos envejecen: se ve el día en que se leyeron y el enlace lleva a la ficha con los actuales.
- "Sin ficha encontrada" significa que no apareció al buscarla, no que no exista.
- Un enlace puede caducar: la fecha de comprobación se ve y cada vídeo se abre fuera de la app, así que un fallo no afecta a los datos. Los de canales que retiran vídeos se evitan cuando hay alternativa.
- El idioma: los documentales en inglés llevan su etiqueta visible; en los otros dominios se prefiere el español.
- La duración y las descripciones vienen del canal o de la ficha; si un canal cambia el vídeo, la descripción puede quedarse corta.

## Verificación
- Los 183 enlaces de vídeo se comprobaron el 2026-12-24 (oEmbed con el canal esperado en YouTube; página y título en el resto).
- Los datos de las tarjetas nuevas se contrastaron con la página que citan y pasaron una revisión independiente (`learning-evidence-reviewer`), cuyas correcciones están aplicadas.
- Tests: claves, temas, enlaces, idioma, fichas, notas, caducidad y cobertura por área y por bloque de Historia.
