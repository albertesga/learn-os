## 1. Datos y reglas
- [ ] 1.1 Migración 0013 (`extraction_candidate`, unicidad por origen, sin DELETE); tests.
- [ ] 1.2 `domain/extraction.rs`: generación determinista, sin texto inventado, faltantes; tests por escenario.

## 2. Repositorio e IPC
- [ ] 2.1 `db/extraction.rs`: generar idempotente, manual, preparar, aprobar en transacción, descartar/restaurar; tests.
- [ ] 2.2 Comandos IPC + wrappers y Zod; tests Rust y Vitest.

## 3. UI
- [ ] 3.1 Pestaña "Extraer tarjetas" con revisión, aprobación vía editor y descarte; tests de componente.

## 4. Verificación
- [ ] 4.1 `scripts/verify.sh` en verde, `spec-verifier`.
