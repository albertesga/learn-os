## Why
Con la biblioteca completa, la sesión guiada pregunta peor de lo que permite el contenido: usa la pregunta genérica ("¿Qué es o quién es…?", "Explica por qué funciona «Plauto»") y nunca las dos preguntas propias que trae cada tarjeta. Las opciones falsas salen de cualquier época o tema ("Dinastía Tang: dibujos en el desierto de Perú") y se descartan sin saber nada. Ordenar hechos mezcla los recién aprendidos con otros que el usuario no ha visto, y el minuto hablado propone apoyarse en un tema de debate cualquiera.

## What Changes
- Recuerda pregunta con las preguntas propias de la tarjeta, una por sesión, y deja la genérica para las que no tienen.
- Las opciones falsas salen de tarjetas cercanas en el camino y del mismo tipo.
- Ordenar y comparar fechas usa antes las tarjetas ya conocidas.
- Usa se apoya en lo que se acaba de aprender: recurso en Retórica, técnica en Humor. Un tema de debate de la sesión pasa a ser la tesis del minuto.
- Las preguntas nuevas de tarjetas de otros días alternan tipos en lugar de agotar uno antes de pasar al siguiente.
- La pregunta genérica se redacta según el tipo de tarjeta.

## Capabilities

### New Capabilities

### Modified Capabilities
- `guided-session`: qué pregunta se elige para cada tarjeta y en qué se apoya la producción final.
- `exercise-formats`: de dónde salen las opciones y los hechos que se ordenan.
- `retrieval-prompts`: redacción de la pregunta genérica según el tipo.

## Impact
- `domain/lesson.rs`, `domain/exercise_format.rs`, `domain/retrieval_prompt.rs` y `src-tauri/src/db/lesson.rs` (solo lectura). Sin cambios en la interfaz.

## Sensibilidad
- Datos/esquema: no. No cambia ninguna tabla ni el historial.
- Migraciones: no.
- Permisos/capabilities: no.
- Seguridad (CSP, updater, secretos, privacidad): no.

Autorización: `spec-gate` lo marca REVIEW por tocar `src-tauri/src/db/`. El usuario pidió el 2026-12-23 no esperar su OK en este trabajo; no hay marcador de aprobación porque solo lo registra el hook.
