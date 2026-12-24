## Why
La Biblioteca trae más de mil tarjetas pero ningún vídeo. Las sesiones de vídeo con pausas ya existen y están vacías hasta que el usuario busca, copia y pega un enlace. Quien quiere estudiar un tema concreto necesita encontrar ahí mismo un buen documental sobre él.

## What Changes
- Catálogo de documentales, conferencias y charlas incluido en la app, cada uno unido a uno o más temas del camino, con canal, duración, idioma, qué cuenta y dos o tres preguntas para guiar el visionado.
- Cada tema del camino enseña sus documentales y permite empezar a verlos con pausas en una pulsación.
- Biblioteca, Vídeos se abre con el catálogo por área y bloque; el formulario para un vídeo propio queda debajo, plegado.
- Al terminar un documental, la app propone practicar las tarjetas de su tema.
- Temas nuevos y específicos de Historia, Inglés, Retórica y Humor, elegidos para que tengan documental.
- Al abrir un vídeo en el navegador arranca el reloj de visionado, sin tener que iniciarlo aparte.

Fuera de alcance: descargar vídeos, buscar vídeos en la red desde la app, transcripciones automáticas y arreglar el reproductor de YouTube integrado en macOS.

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
- Permisos/capabilities: no. Los enlaces se abren en el navegador con el comando existente.
- Seguridad (CSP, updater, secretos, privacidad): no. La app no hace peticiones de red nuevas.
