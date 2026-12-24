## Why
La Biblioteca trae más de mil tarjetas pero ningún vídeo. Las sesiones de vídeo con pausas ya existen y están vacías hasta que el usuario busca, copia y pega un enlace. Quien quiere estudiar un tema concreto necesita encontrar ahí mismo un buen documental sobre él.

## What Changes
- Catálogo de documentales, conferencias, charlas y lecciones en vídeo incluido en la app, cada uno unido a uno o más temas del camino, con canal, duración, idioma (español, inglés o catalán), qué cuenta y dos o tres preguntas para guiar el visionado.
- Dos formas de entrar en el catálogo: con un vídeo que su autor o su cadena ofrece gratis (TV3/3Cat, DW, Fundación Juan March, TED y otros), o solo con su ficha de FilmAffinity cuando no se encontró gratis.
- Los documentales con ficha en FilmAffinity enseñan su nota y cuántos votos tiene, con el día en que se leyeron. Las conferencias, charlas y lecciones no son películas y no llevan nota.
- Los vídeos con fecha de caducidad la enseñan y, pasado ese día, dejan solo su ficha o desaparecen.
- Cada tema del camino enseña sus documentales y permite empezar a verlos con pausas en una pulsación.
- Biblioteca, Vídeos se abre con el catálogo por área y bloque, con buscador y un filtro "Solo los gratis"; el formulario para un vídeo propio queda debajo, plegado.
- Al terminar un documental, la app propone practicar las tarjetas de su tema.
- Quince temas nuevos y específicos: doce de Historia (Esparta, Pompeya, catedrales góticas, campos nazis, bomba atómica, Muro de Berlín, Chernóbil, franquismo, Transición, Chile, Bosnia e incas) y uno de Retórica, uno de Humor y uno de Inglés, elegidos porque tienen documental.
- Al abrir un vídeo en el navegador arranca el reloj de visionado, sin tener que iniciarlo aparte.

Fuera de alcance: descargar vídeos, buscar vídeos o actualizar notas en la red desde la app, transcripciones automáticas y arreglar el reproductor de YouTube integrado en macOS.

## Capabilities

### New Capabilities
- `documentary-catalog`: documentales incluidos por tema, con sus reglas de selección y su visionado guiado.

### Modified Capabilities
- `starter-path`: el tema muestra sus documentales y el paquete crece con temas específicos.
- `video-sessions`: el reloj de visionado arranca al abrir el vídeo fuera.

## Impact
- `src-tauri/starter-pack/*.json`, `src-tauri/src/domain/documentary.rs`, `src-tauri/src/commands/documentaries.rs`.
- `src/features/{documentaries,path,video}`, `src/lib/ipc/documentaries.ts`, `src/app/App.tsx`.
- Guardar el vídeo como fuente y empezar la sesión usan los comandos que ya existen.

## Sensibilidad
- Datos/esquema: no. El catálogo es contenido incluido en el binario; las fuentes y sesiones se crean con los comandos existentes.
- Migraciones: no.
- Permisos/capabilities: no. El vídeo se abre con el comando existente. La ficha se abre con un comando nuevo, `documentary_open_page`, que recibe la clave de un documental y solo puede abrir las direcciones del catálogo incluido; el plugin ya estaba instalado y las capabilities no cambian.
- Seguridad (CSP, updater, secretos, privacidad): no. La app no hace peticiones de red nuevas.
