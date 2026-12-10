## 1. Paquete
- [ ] 1.1 `pnpm-workspace.yaml`, `packages/walk-talk-core` (tsconfig estricto, Vitest), dependencia `workspace:*` en la app y paso en `scripts/verify.sh`; test humo de import.

## 2. Lógica
- [ ] 2.1 `random.ts` y `templates.ts`: PRNG con semilla, plantillas, duraciones 10/20/30/45/60, reparto por resto mayor; tests espejo de `focus::allocate_minutes`.
- [ ] 2.2 `modes.ts` y `prompts.ts`: modos por dominio, filtro por tema, ajustes por nivel, guion hablado con segmentos y estimación; tests por modo (Inglés español→inglés, Historia cronología, Retórica un minuto, Humor remates) y misma semilla.
- [ ] 2.3 `controller.ts`: reductor con pausa, reanudar, repetir, repetir lento, saltar, "ahora no", confirmación antes de grabar, parada; tests de transiciones y efectos.
- [ ] 2.4 `assessment.ts`: dimensiones de Inglés, referencia CEFR opcional con aviso, rúbricas de Retórica, reflexión de Humor, `rubricOutcome` espejo de Rust; tests.
- [ ] 2.5 `adapters.ts`: contratos y `localityLabel`; adaptadores falsos para tests; tests.

## 3. Verificación
- [ ] 3.1 `scripts/verify.sh` verde y `learning-evidence-reviewer` sobre textos y convenciones.
