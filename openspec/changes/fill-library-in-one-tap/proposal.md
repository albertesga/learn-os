## Why
La Biblioteca solo enseña lo que ya se ha añadido, así que al principio parece vacía aunque la app incluya cientos de tarjetas. Añadirlas todas exige pasar por la importación detallada, y después la ruta recomienda siempre el primer tema, aunque esté por debajo del nivel del usuario.

## What Changes
- La Biblioteca muestra cuántos temas y tarjetas incluye la app y cuántos faltan por añadir, con un botón para añadirlos todos de una vez.
- La recomendación distingue "añadido" de "empezado": con toda la biblioteca añadida, sigue respetando nivel, intereses y orden.
- El orden de las tarjetas nuevas sale siempre de la versión actual de la ruta.
- Una fuente citada por varias tarjetas se guarda una sola vez.

## Capabilities

### New Capabilities

### Modified Capabilities
- `starter-path`: añadir todo con una pulsación, recomendación con temas añadidos sin empezar, orden vigente y fuentes sin duplicar.

## Impact
- `starter_pack`, `lesson`, `focus` y la importación en Rust; pantalla de la Biblioteca.

## Sensibilidad
- Datos/esquema: no. Usa las tablas y la importación existentes, que solo añaden filas.
- Migraciones: no.
- Permisos/capabilities: no.
- Seguridad (CSP, updater, secretos, privacidad): no.
