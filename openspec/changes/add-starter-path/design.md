## Context
La importación de la Fase 2 (`domain/knowledge_import.rs`, `db/knowledge_import.rs`) ya resuelve vista previa, duplicados, estados ajustados a la evidencia, temas (`topic_paths`) e importación inmutable (`knowledge_import`, `knowledge_import_record`). El plan diario cuenta tarjetas sin evidencia por dominio (`count_new`) pero no decide cuáles. Focus acepta un tema como ámbito.

## Decisiones
- **Formato** `learn-os.starter-pack` v1 (JSON):
  ```json
  { "format": "learn-os.starter-pack", "version": 1, "packId": "core", "packVersion": "2026.12.1",
    "domainId": "english", "title": "…", "notes": "…",
    "modules": [ { "key": "en-01-survival", "order": 1, "title": "…", "level": "A1", "era": null,
                   "description": "…", "topicPath": ["Inglés", "Ruta de inicio", "01 · Supervivencia"],
                   "cards": [ { "uid": "en-01-001", …tarjeta learn-os.knowledge v1 sin evidencias… } ] } ] }
  ```
  Un archivo por dominio en `src-tauri/starter-pack/<domain>.json`, incluido con `include_str!`. Las tarjetas reutilizan el parser JSON existente (`RawCard`), así que tipos, campos, preguntas, ejemplos, fuentes y fechas históricas no necesitan formato nuevo.
- **Validación pura** (`domain/starter_pack.rs`), ejecutada en tests y al cargar: formato y versión, claves de módulo y `uid` únicos, `order` consecutivo, dominio y tipos de tarjeta existentes en el catálogo sembrado, cada tarjeta con al menos una pregunta de recuperación, **ninguna evidencia ni aplicación** en el paquete, y `topicPath` bajo el dominio. Un paquete inválido falla en `cargo test` (no llega al usuario).
- **Importación**: `starter_pack_preview(domainId, moduleKeys[])` convierte los módulos a `RawCard` y llama a la vista previa existente; `starter_pack_import(…decisiones)` usa la misma transacción. Un `knowledge_import` por llamada con `format='json'`, `file_name='starter-pack/<packId>@<packVersion>/<domain>'` y `raw_content` = JSON de los módulos importados. Duplicados con la regla de la Fase 2 (título normalizado + dominio + tipo): si el usuario ya tiene la tarjeta, se omite y se enlaza la suya a la ruta (`starter_pack_item.item_id` = tarjeta existente, `linked_existing = 1`).
- **Tablas** (0031, STRICT, append-only con triggers sin UPDATE/DELETE):
  - `starter_pack_import(id, pack_id, pack_version, domain_id, module_key, import_id → knowledge_import, imported_at)`.
  - `starter_pack_item(item_id → knowledge_item, pack_id, domain_id, module_key, module_order, card_order, uid, linked_existing, PRIMARY KEY(item_id, pack_id))`; índice `(domain_id, module_order, card_order)`.
- **Estado de la ruta** (`starter_path_get`): por dominio, módulos con `imported` (sí/no), tarjetas totales, conteo por estado de las tarjetas enlazadas (capturado … consolidado), opciones afines y si queda por debajo del nivel. **Siguiente módulo**: ver "Afinidad con el perfil"; si todo está importado y con evidencia, ninguno ("ruta completada", sin calificar).
- **Afinidad con el perfil** (pedida por Tito el 2026-12-11): cada módulo lleva `affinity: [option_key]` (claves de `domain_option` del dominio) y `base: bool`. Importancia de una opción = `user_domain_option.importance` (seleccionada sin importancia = 3; no seleccionada = 0). Nivel de Inglés = `learning_goal.current_level` del dominio (CEFR); el nivel del módulo (`A1`, `A2–B1`…) se lee como tramo (mín., máx.). Algoritmo en `next_module` (puro, sin puntuación agregada: comparación lexicográfica por pasos fijos) y motivo textual con los datos usados. Sin perfil, se cae al orden de la ruta.
- **Orden de tarjetas nuevas**: `count_new` no cambia; la selección de tarjetas nuevas en Focus por dominio ordena primero las de la ruta por `(module_order, card_order)` y después el resto por id. Así el plan y Focus siguen la ruta sin una cola aparte.
- **Plan diario**: `DomainInput` gana `starter_next: Option<{topic_id, module_title, pending_new}>` y `starter_unimported: Option<module_title>`. El bloque `new` de un dominio con `starter_next` toma título "Ruta de inicio · <módulo>", `linked_kind = "topic"`, `linked_id = topic_id` y motivo `starter_path`. Sin material nuevo y con `starter_unimported`, nota "Te queda el módulo X de la ruta de Inglés: impórtalo desde Ruta de inicio". El reparto de minutos no cambia (sigue determinista).
- **Versiones del paquete**: si una versión futura añade módulos, aparecen como no importados; las tarjetas ya importadas nunca se modifican (historial no se sobrescribe). Cambios de texto en una versión nueva no se aplican a tarjetas existentes.

## Comandos IPC (Result<T, AppError>)
- `starter_path_get() -> StarterPath { packId, packVersion, domains: [{ domainId, name, modules: [ModuleStatus], nextModuleKey? }] }`.
- `starter_pack_preview({ domainId?, moduleKeys? }) -> ImportPreview` (sin `domainId` ni claves: paquete entero).
- `starter_pack_import({ domainId?, moduleKeys?, decisions }) -> ImportResult`.
- `starter_module_cards({ domainId, moduleKey }) -> [CardSummary]` (vista del contenido antes de importar).
Errores: `validation` (módulo o dominio desconocido), `not_found`. Sin permisos de capability nuevos: no se usa `fs`, `dialog` ni recursos de Tauri.

## Supuestos
- El orden de módulos y el nivel orientativo son convenciones del paquete, no un diagnóstico ni una certificación (CEFR como marco de referencia, [CEFR-CV-2020]).
- Importar no crea evidencia: las tarjetas empiezan en Capturado (o En comprensión si traen explicación propia, que el paquete no incluye), según las reglas de estados de la Fase 2.
- Las tarjetas del paquete van al tema `<Dominio> › Ruta de inicio › <módulo>` (y en Historia `› <época> › <etapa>`), creado si no existe.
- La pantalla vive en la navegación lateral como "Ruta de inicio" y en Hoy si la biblioteca está vacía.
- Solo macOS para la prueba manual.

## Riesgos
- Tamaño del binario: ~350 tarjetas ≈ 0,5–1 MB de JSON; aceptable.
- Duplicados con tarjetas del usuario: resueltos con la regla existente y enlace a la ruta.
