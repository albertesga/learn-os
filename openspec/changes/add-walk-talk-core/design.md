## Context
CLAUDE.md fija que la lógica de dominio vive en Rust. El escritorio sigue esa regla para almacenar, validar y medir progreso. Walk & Talk necesita además ejecutarse en un móvil donde no hay Rust ni Tauri (ver investigación en `docs/mobile/walk-and-talk.md`). Por eso este cambio introduce una **excepción acotada**: la planificación y el control de una sesión Walk & Talk se escriben una vez en TypeScript puro y se usan en ambas apps. Rust revalida todo lo que se guarda (cambio 2): minutos permitidos, tarjetas existentes, modos del catálogo y regla de rúbrica.

## Goals / Non-Goals
- Goals: plantillas, modos, prompts, controlador, evaluación y contratos de adaptadores, deterministas y probados.
- Non-Goals: audio, UI, persistencia, transcripción concreta.

## Decisions
### Paquete
`packages/walk-talk-core/src/{templates,modes,prompts,controller,assessment,adapters,random}.ts`, exporta desde `index.ts`. Se consume como fuente TS (`"main": "src/index.ts"`), sin paso de build; Vite y Metro lo resuelven. Tests con Vitest en el propio paquete.

### Entradas como datos
El núcleo no conoce la BD. Recibe un `CatalogSnapshot` (modos, plantillas, rúbricas y métodos con `assessment` y `dimension`) y un `CardSnapshot[]` (id, dominio, tipo, campos, ejemplos, temas). En escritorio los produce Rust; en móvil vienen del paquete exportado.

### Plantillas (convención del producto)
| Etapa | Clave | Peso | Qué hace |
|---|---|---|---|
| Calentamiento | `warm_up` | 2 | Recuperación breve de lo estudiado |
| Recuperación | `retrieval` | 3 | Responder sin fuente |
| Reto | `challenge` | 2 | Tarea más exigente (construir, comparar, defender) |
| Práctica abierta | `open_practice` | 2 | Producción libre (historia, argumento, improvisación) |
| Repaso | `review` | 1 | Escuchar material estudiado, sin respuesta obligatoria |
Plantillas iniciales: "Paseo completo" (las cinco), "Solo recuperación" (calentamiento, recuperación, repaso), "Producción" (calentamiento, reto, práctica abierta). Pesos y plantillas son convención configurable, no evidencia. Reparto por resto mayor como `focus::allocate_minutes` (misma regla, portada y con test espejo).

### Modos (catálogo, datos)
Cada modo: `key`, `domainId`, `label`, `stages` admitidas, `methodKey` (método de la Fase 3), `cardTypes` requeridos, `minCards`, `script` (plantillas de frases con huecos `{title}`, `{meaning_es}`, `{example}`, `{date}`…), `thinkSeconds`, `answerSeconds`, `listenOnly`.
- Inglés: recuerdo de palabra (`en_meaning_recall`), español→inglés (`en_form_recall`), construir frase (`en_productive_vocab`), práctica de expresiones (`en_speaking`), storytelling (`en_speaking`, `storytelling_expression`), conversación (`en_speaking`, `conversation_pattern`), escuchar y responder (`en_listening`), narración repetida (`en_task_repetition`).
- Historia: explicar un hecho (`hi_explanation`), reconstruir cronología (`hi_timeline`, orden dicho en voz alta), causas y consecuencias (`hi_cause_consequence`), comparar periodos (`hi_comparison`), preguntas de contexto (`hi_contextualization`).
- Retórica: argumento de un minuto (`rh_one_minute`), defender postura (`rh_build_argument`), postura contraria (`rh_defend_opposite`), responder objeciones (`rh_counterargument`), explicar concepto persuasivo (`rh_theory_recall`), reconstruir argumento (`rh_argument_map`).
- Humor: registrar observación (`hu_observation_log`), generar remates (`hu_punchlines`), historia breve (`hu_storytelling`), callbacks (`hu_callback`), continuar improvisación (`hu_improv`), reescribir una premisa (`hu_incongruity`).
El texto hablado se escribe en el idioma de la tarea: instrucciones en español; contenido en inglés cuando el modo es de Inglés.

### Nivel y tema (Inglés)
El usuario elige nivel de referencia (A1–C2) y tema opcional. El nivel **no** certifica nada ni filtra tarjetas (no tienen nivel); ajusta convenciones: velocidad de voz por defecto, segundos para pensar y responder, y longitud pedida (A: una frase; B: dos o tres; C: explicación con matices). El tema filtra tarjetas por `knowledge_topic`; si hay menos de las necesarias, se avisa y se completa con el resto del dominio.

### Prompts
`buildSession({ catalog, cards, templateKey, minutes, domainId, level?, topicId?, seed, settings })` → `{ stages: [{ key, minutes, prompts: SpokenPrompt[] }], warnings }`. Cada `SpokenPrompt`: `modeKey`, `methodKey`, `cardIds`, `segments` (`speak` con idioma y velocidad, `pause` en segundos, `await_confirm`, `listen` con segundos máximos, `reveal`), `estimatedSeconds`. Duración estimada = palabras / (150 palabras/min × velocidad) + pausas (150 ppm es convención, `TODO(verify)` no se usa como dato científico). Se añaden prompts hasta llenar la etapa sin pasarse más de 60 s; si faltan tarjetas, se reutiliza en otro modo o se avisa. Misma semilla → misma sesión (PRNG `mulberry32`).

### Controlador
Reductor `reduce(state, event)`; eventos: `START`, `SEGMENT_DONE`, `CONFIRM` (botón/auricular), `PAUSE`, `RESUME`, `REPEAT`, `REPEAT_SLOW`, `SKIP`, `NOT_NOW` (no es buen momento para hablar: salta la respuesta y pasa a solo escuchar hasta `RESUME_SPEAKING`), `RECORDING_SAVED`, `STOP`, `TICK`. Efectos como datos (`speak`, `stopSpeech`, `startRecording`, `stopRecording`, `playEarcon`), que ejecuta cada app. Seguridad por defecto: nunca empieza a grabar sin `CONFIRM` salvo que el usuario active "escuchar automáticamente".

### Evaluación
- Inglés: `SpeechAssessment.dimensions` = `vocabulary`, `fluency`, `clarity`, `grammar`, `intelligibility`, cada una `not_yet | partly | yes`; `cefrReference` opcional (escala del registro `en_cefr_reference` y nivel que el usuario cree que describe su respuesta, texto libre de apoyo); siempre con aviso "referencia cualitativa, no certifica nivel".
- Retórica: criterios de la rúbrica del método (`rh_oral_rubric`, `rh_toulmin_rubric`, …).
- Humor: rúbrica del método + `reflection` (qué funcionó, qué cambiaría) y marca de portafolio.
- Resultado: `rubricOutcome(met, total)` igual que `exercise::rubric_outcome` (todo = éxito, ≥ mitad = parcial); Inglés cuenta `yes`=1, `partly`=0,5.

### Adaptadores
```ts
type Locality = 'local' | 'external' | 'manual' | 'none';
interface SpeechRecognitionAdapter { id: string; label: string; locality(): Promise<Locality>; isAvailable(lang: string): Promise<boolean>; transcribe?(recording: RecordingRef, lang: string): Promise<TranscriptDraft>; }
interface SpeechSynthesisAdapter { voices(): Promise<Voice[]>; speak(text, { lang, voiceId?, rate }): Promise<void>; stop(): void; }
```
`localityLabel(l)` devuelve el texto de UI: "Transcripción local", "Transcripción externa (servicio del sistema)", "Transcripción manual", "Sin transcripción".

## Riesgos / trade-offs
- Duplicar la regla de minutos y de rúbrica en TS y Rust: se mitiga con tests espejo con los mismos casos.
- Excepción a "lógica en Rust": documentada aquí y en CLAUDE.md (línea en Arquitectura) si Tito la aprueba.

## Supuestos
- 150 palabras/min como velocidad base de estimación (convención).
- Pausa para pensar por defecto 5 s; ventana de respuesta según método (`seconds` de `params_json`) o 60 s.
- El catálogo de modos y plantillas se siembra en SQLite (cambio 2); en este cambio los tests usan un catálogo fijo de ejemplo.
