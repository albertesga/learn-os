## Why
El registro de metodologías (`add-methodology-registry`) describe qué métodos tiene cada motor; este cambio los hace practicables. El usuario necesita ejercicios distintos por dominio generados a partir de sus propias tarjetas, sin IA, con recuperación antes de ver la respuesta, y un registro de resultados separado por capacidad.

## What Changes
- **Generación determinista de ejercicios** a partir de las tarjetas y del método elegido: recuperación (significado/forma, datos históricos), cloze en contexto, elección (colocaciones, identificar la falacia), ordenación (cronología), tareas estructuradas (análisis de fuentes, causa y consecuencia, contextualización, Toulmin, steelman…), respuesta múltiple (remates, regla de tres, estilos de storytelling), tareas orales cronometradas sin grabación y registro (observaciones de humor).
- **Recuperación primero**: la respuesta o modelo de la tarjeta solo se muestra tras el intento.
- **Intentos append-only** con respuesta, autoevaluación por rúbrica, resultado, dimensión de capacidad, duración y enlace al intento repetido (repetición de tareas). Cada intento registra evidencia en la tarjeta (estados de la Fase 2).
- **Registro por capacidad**: resumen por dominio y dimensión (intentos, resultados, recuerdo inmediato vs. demorado, última fecha). Sin puntuación global ni nivel CEFR automático.
- **Portafolio creativo de Humor**: observaciones, premisas y chistes originales y lo producido en los ejercicios.
- UI "Practicar" genérica por clase de interacción, panel de capacidades y portafolio.

Fuera de alcance: programador automático de repasos, analítica/gráficas, grabación o reconocimiento de voz, Fase 4. Sin IA.

## Capabilities
### New Capabilities
- `learning-practice`: ejercicios por motor, intentos, registro por capacidad y portafolio.

### Modified Capabilities
(ninguna)

## Impact
Depende de `add-methodology-registry`. Migración 0010, `src-tauri/src/domain/exercise.rs`, `src-tauri/src/db/practice.rs`, comandos IPC nuevos, `src/lib/ipc/practice.ts`, feature `src/features/practice/`.

## Sensibilidad
- Datos/esquema: sí — tabla nueva de intentos de práctica con respuestas del usuario.
- Migraciones: sí — 0010 (tabla append-only con triggers).
- Permisos/capabilities: no — sin micrófono ni plugins; solo comandos propios.
- Seguridad (CSP, updater, secretos, privacidad): no — datos locales.
