## 1. Datos y reglas
- [ ] 1.1 Migración 0017 (`transcript_segment`, columnas en `source_excerpt`, triggers); tests: base poblada migra sin pérdida, UPDATE/DELETE de segmento fallan.
- [ ] 1.2 `domain/transcript.rs`: parser SRT/VTT/texto, secciones, `gaps`, selección contigua; tests por escenario.

## 2. Backend e IPC
- [ ] 2.1 `db/transcripts.rs`: guardar transcripción con segmentos en una transacción, segmentación perezosa de adjuntos Fase 4, crear cita + propuesta desde segmentos; tests.
- [ ] 2.2 Comandos (`pick_transcript_file`, `add_transcript`, `get_transcripts`, `create_excerpt_from_segments`) y wrappers `src/lib/ipc/transcripts.ts` con Zod; tests Rust (2 MB, UTF-8) y Vitest.

## 3. UI
- [ ] 3.1 Panel de transcripción en el reproductor: pegar/importar con origen, segmentos con hablante y sección, huecos "Sin transcripción", resaltado y salto; tests de componente.
- [ ] 3.2 Selección de segmentos → "Crear propuesta" y aprobación con el flujo existente; ficha de cita con tiempo; tests de componente.

## 4. Verificación
- [ ] 4.1 `scripts/verify.sh` en verde y `spec-verifier`.
