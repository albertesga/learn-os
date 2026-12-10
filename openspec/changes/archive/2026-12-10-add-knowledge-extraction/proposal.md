## Why
Una fuente rica (un documental sobre el Imperio romano) contiene varias unidades de conocimiento de dominios distintos: un acontecimiento, un personaje, un concepto político, vocabulario inglés, una técnica retórica. Hace falta un flujo para sacar de una fuente varias tarjetas, sin LLM y sin inventar nada: el sistema solo propone a partir de lo que el usuario ya escribió en la fuente, y el usuario revisa y aprueba cada tarjeta.

## What Changes
- **Propuestas de tarjeta** desde una fuente, generadas de forma determinista a partir de sus conceptos principales, citas y marcas de tiempo con etiqueta, más propuestas manuales.
- Cada propuesta muestra su origen (concepto, cita o marca) y solo contiene texto que ya está en la fuente.
- Revisión una a una: el usuario elige dominio y tipo de tarjeta, completa en el editor y **aprueba** (crea la tarjeta enlazada a la fuente y, si procede, a la cita o marca) o **descarta**. Nada se crea sin aprobación.
- Regenerar no duplica propuestas ya existentes, aprobadas o descartadas.

Fuera de alcance: extracción con IA, análisis de transcripciones (palabras clave, frases), propuestas desde capturas (las capturas ya se convierten en varias tarjetas en `add-quick-capture-inbox`).

## Capabilities
### New Capabilities
- `knowledge-extraction`: propuestas de tarjetas desde una fuente con aprobación del usuario.

### Modified Capabilities
(ninguna)

## Impact
Depende de `add-learning-sources`. Migración 0013, `src-tauri/src/domain/extraction.rs`, `src-tauri/src/db/extraction.rs`, comandos en `src-tauri/src/commands/sources.rs`, `src/lib/ipc/sources.ts`, pestaña "Extraer tarjetas" en la ficha de fuente.

## Sensibilidad
- Datos/esquema: sí — tabla `extraction_candidate`.
- Migraciones: sí — 0013.
- Permisos/capabilities: no — solo comandos propios.
- Seguridad (CSP, updater, secretos, privacidad): no — todo local y determinista.
