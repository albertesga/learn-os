## 1. Datos y reglas
- [x] 1.1 Migración 0012 (`capture_record`, `capture_card`, triggers); tests: DELETE de captura con tarjeta o con fusionadas falla; `capture_card` inmutable.
- [x] 1.2 `domain/capture.rs`: validación, normalización, grupos de duplicados, fusión, tipo de tarjeta sugerido, campos que faltan; tests por escenario.

## 2. Repositorio e IPC
- [x] 2.1 `db/capture.rs`: crear/editar/listar por vista (pospuestas vencidas vuelven a pendientes), posponer, archivar, eliminar, crear fuente desde captura, fusionar; tests (incl. persistencia reabriendo la BD).
- [x] 2.2 `db/capture.rs`: preparar tarjeta y crear tarjeta desde captura en una transacción con `capture_card`; `capturedFrom` en la ficha; tests.
- [x] 2.3 Comandos IPC + wrappers `src/lib/ipc/capture.ts` con Zod; tests Rust y Vitest con IPC mockeado.

## 3. UI
- [x] 3.1 Captura rápida en `AppShell` (botón, ⌘⇧K, ⌘↵, campos opcionales); tests de componente.
- [x] 3.2 Sección Bandeja: pestañas, contador, faltantes, edición, fuente, ejemplos, posponer, archivar, eliminar con confirmación, duplicados y fusión; tests de componente.
- [x] 3.3 Convertir en tarjeta con el editor prefijado y "Creada desde captura" en la ficha; tests de componente.

## 4. Verificación
- [x] 4.1 `scripts/verify.sh` en verde y `spec-verifier`.
