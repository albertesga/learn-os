## 1. Datos y reglas
- [x] 1.1 Migración 0020 (`video_follow_up`, `verified_at` una vez, columnas sugeridas en `extraction_candidate`); tests de inmutabilidad y migración.
- [x] 1.2 `domain/video_consolidation.rs`: conceptos sin duplicar, propuestas deterministas con `origin_key`, tipo sugerido; tests por escenario.

## 2. Backend e IPC
- [x] 2.1 Repositorio y comandos de consolidación, verificación, seguimientos e historial; plan diario suma vídeo; tests Rust.
- [x] 2.2 Wrappers TS con Zod; tests Vitest.

## 3. UI
- [x] 3.1 Pantalla de consolidación con aprobación de propuestas (editor prefijado) y verificación; tests de componente.
- [x] 3.2 Sección Vídeo: seguimientos vencidos (preguntas antes de notas, práctica de tarjetas), pendientes de verificar e historial; tests de componente.

## 4. Verificación
- [x] 4.1 `scripts/verify.sh`, `openspec validate --all --strict`, `spec-verifier` de la Fase 6 completa; archivar los 4 cambios.
