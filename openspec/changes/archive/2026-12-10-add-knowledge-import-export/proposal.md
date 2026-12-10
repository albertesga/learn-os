## Why
El usuario ya tiene conocimiento en notas, hojas de cálculo y otras apps. Importarlo sin perder las fuentes originales, sin duplicar tarjetas y poder sacar los datos de la app son condiciones para confiar la biblioteca a LEARN OS. Tercer cambio de la Fase 2.

## What Changes
- Importación desde Markdown, CSV y JSON con vista previa antes de confirmar (tarjetas detectadas, errores con número de línea/fila, duplicados).
- Detección de duplicados determinista (título normalizado + dominio + tipo) en importación y al crear tarjetas a mano (aviso no bloqueante).
- Conservación del original: cada importación guarda el archivo original y el registro bruto de cada tarjeta, y la versión 1 de cada tarjeta importada queda marcada como "importada".
- Exportación a JSON (formato `learn-os.knowledge` v1) con historial completo; el mismo formato se puede volver a importar.
- Selección de archivos con el diálogo nativo invocado desde Rust (plugin oficial `dialog`), sin dar a la webview acceso al sistema de archivos.

Fuera de alcance: copia de seguridad completa de la BD, sincronización, importación desde Anki/Notion, exportación a Markdown/CSV.

## Capabilities
### New Capabilities
- `knowledge-import-export`: importación (Markdown, CSV, JSON), duplicados, conservación del original y exportación JSON.

### Modified Capabilities
(ninguna)

## Impact
Depende de `add-knowledge-cards` (y del índice de `add-knowledge-organization-search`). Migración 0007, crates nuevos `tauri-plugin-dialog` (2.x) y `csv` (1.x), parsers en `src-tauri/src/domain/knowledge_import/`, comandos IPC y pantalla de importación.

## Sensibilidad
- Datos/esquema: sí — registros de importación y escritura masiva de tarjetas.
- Migraciones: sí — 0007.
- Permisos/capabilities: sí — se registra el plugin `dialog`; no se añaden permisos `dialog:*` ni `fs:*` a la capability de la webview porque el diálogo se abre desde Rust (a confirmar con `tauri-security-auditor`).
- Seguridad (CSP, updater, secretos, privacidad): sí — lectura de archivos elegidos por el usuario (límite 10 MB, solo texto UTF-8) y escritura solo en la ruta elegida en el diálogo de guardar; nada de red.
