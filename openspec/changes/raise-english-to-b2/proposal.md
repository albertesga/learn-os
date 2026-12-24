## Why
El usuario está en un B1 medio-alto y su punto débil es hablar. La ruta de Inglés no le sirve para subir: la mitad de sus 46 temas son de A1 a B1, sus tarjetas piden traducir expresiones sueltas y la sesión de Inglés acaba siempre escribiendo dos frases, nunca hablando.

## What Changes
- **Programa "De B1+ a B2"**: 24 temas nuevos (240 tarjetas) en cinco bloques, delante de los actuales de nivel intermedio: hablar con soltura, contar y describir, opinar y argumentar, precisión, y trabajo y vida adulta.
- **48 tareas de hablar**, dos por tema nuevo: una situación, qué hay que cubrir, una pregunta para seguir y una respuesta modelo que se puede escuchar.
- **La sesión de Inglés termina hablando**: preparar, hablar con cronómetro, comparar con el modelo y repetirlo más corto. La sesión de 20 minutos conserva además las dos frases escritas.
- **Ejercicio nuevo "Dilo en inglés"**: ver una frase en español y decirla entera en voz alta antes de mirar. Sustituye a "Ordena la frase" en la sesión de quien tiene un B1 o más.
- **La ruta apunta al objetivo**: con nivel B1 y objetivo B2, los temas que no pasan de B1 quedan como repaso opcional, aunque estén empezados, y se proponen los que llevan a B2, estén o no en la biblioteca.

## Capabilities
### New Capabilities
Ninguna.

### Modified Capabilities
- `starter-path`: programa de B1+ a B2 y recomendación según el nivel objetivo.
- `guided-session`: la producción final de Inglés es hablada.
- `exercise-formats`: dos formatos nuevos, "Dilo en inglés" y "Tarea oral".

## Impact
- Contenido: `src-tauri/starter-pack/english.json` y un archivo nuevo, `speaking.json`.
- Rust: `domain/starter_pack.rs`, `domain/speaking.rs` (nuevo), `domain/exercise_format.rs`, `domain/lesson.rs`, `db/starter_pack.rs`, `db/lesson.rs`.
- Interfaz: pasos de la sesión y galería de Practicar.

## Sensibilidad
- Datos/esquema: sí — cambia código de `src-tauri/src/db/` que lee el perfil y elige tarjetas. No cambia el esquema ni toca tarjetas, repasos o historial ya guardados.
- Migraciones: no
- Permisos/capabilities: no — la app sigue sin usar el micrófono.
- Seguridad (CSP, updater, secretos, privacidad): no
