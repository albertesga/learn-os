---
name: spec-autopilot
description: Flujo spec-driven automático de LEARN OS sobre OpenSpec, sin /propose ni /apply. Úsala SIEMPRE que el usuario pida una funcionalidad nueva, un cambio de comportamiento, una pantalla, un comando Tauri, una migración, un cambio de permisos o un refactor que altere comportamiento ("añade", "implementa", "crea la pantalla", "quiero que la app…", "cambia cómo…", "arregla el cálculo de…"). Decide sola si hace falta spec, la crea, aplica el gate (auto vs. revisión humana) e implementa, valida y archiva.
when_to_use: No la uses para preguntas, explicaciones, typos, formato o documentación pura; eso se hace directamente.
---

# spec-autopilot

Orquesta OpenSpec de punta a punta para que el usuario **no tenga que escribir `/propose`, `/apply` ni `/archive`**. Esta skill es la política del proyecto y prevalece sobre la "planning boundary" de `openspec-propose`: cuando el gate es `auto`, se implementa en el mismo turno.

## 0. Clasificar la petición
| Tipo | Ejemplos | Acción |
|---|---|---|
| Trivial | typo, texto de UI, formato, comentario, docs | Hazlo directamente. Sin spec. |
| Corrección acotada | bug con causa clara en 1–2 archivos, sin cambio de comportamiento especificado | Cambio OpenSpec mínimo (proposal + tasks; `design.md` opcional) |
| Funcionalidad / comportamiento | pantalla, comando IPC, cálculo, modelo de datos | Cambio OpenSpec completo |
Si dudas entre trivial y no trivial, trátalo como no trivial.

## 1. Crear el cambio (sin pedir permiso)
1. `openspec list --json` → si `root` es null, para y avisa (el proyecto debería estar inicializado).
2. Nombre kebab-case con verbo: `add-knowledge-capture`, `fix-review-interval-rounding`.
3. `openspec new change "<name>"` y después, por cada artefacto en orden: `openspec instructions <artifact> --change "<name>" --json` y escribe el archivo en `resolvedOutputPath` usando su `template`. (Mismos pasos 2–6 de la skill `openspec-propose`, sin su parada final.)
4. En `proposal.md` añade siempre una sección:
   ```markdown
   ## Sensibilidad
   - Datos/esquema: sí/no — …
   - Migraciones: sí/no — …
   - Permisos/capabilities: sí/no — …
   - Seguridad (CSP, updater, secretos, privacidad): sí/no — …
   ```
5. Specs delta: `## ADDED|MODIFIED|REMOVED Requirements`, `### Requirement: …` con SHALL/MUST, y al menos un `#### Scenario:` con **WHEN/THEN** por requisito. Encabezados en inglés, contenido en español (ver `openspec/config.yaml`).
6. `tasks.md`: tareas verificables de ≤2 h, cada una con su test. No metas tareas genéricas tipo "explorar el código".
7. Si el cambio toca contenido de aprendizaje, consulta las skills de dominio (`learning-science`, `cefr-english`, `learning-domains`, `progress-analytics`) **antes** de escribir requisitos y cita en `design.md` las fuentes que usas.
8. `openspec validate "<name>" --strict` hasta que pase.

## 2. Gate (decisión del usuario, no negociable)
Ejecuta `node scripts/spec-gate.mjs "<name>"`.
- **AUTO** (≤8 tareas y no toca datos, migraciones, permisos ni seguridad) → pasa al paso 3 sin parar.
- **REVIEW** (>8 tareas o categoría sensible) → para. Muestra al usuario un resumen breve:
  - qué y por qué (2–3 líneas), requisitos y escenarios clave, tareas numeradas, motivo del gate, riesgos.
  - Termina con: `Para aprobar escribe: apruebo <name>` (o pide cambios).
  - **No edites código** hasta recibir el OK. El hook `spec-guard` bloquea la edición y **no debes intentar crear `.approved`** (lo registra el hook al leer el mensaje del usuario).
  - Si el usuario pide cambios, actualiza los artefactos (skill `openspec-update-change`), revalida y vuelve a mostrar.
- Divide el cambio si puedes dejar una parte AUTO y otra REVIEW con sentido propio; dilo explícitamente.

## 3. Implementar
Sigue `openspec-apply-change`: tareas en orden, marca `- [x]` al completar cada una, tests junto a cada tarea. Respeta `CLAUDE.md` (arquitectura, IPC tipado, lógica en Rust). Para Rust/Tauri carga `tauri-desktop-engineering`; para UI usa el plugin `frontend-design`.
Si durante la implementación aparece algo no previsto que vuelva el cambio sensible (p. ej. necesitas un permiso nuevo), **para**, actualiza la spec y vuelve al gate.

## 4. Verificar y archivar
1. `scripts/verify.sh` (todo verde o explica qué falla y por qué).
2. Comprueba que cada `#### Scenario` tiene un test o una verificación manual documentada; para cambios REVIEW lanza el subagente `spec-verifier`; si tocó capabilities/CSP lanza `tauri-security-auditor`; si tocó contenido de aprendizaje, repasos o métricas lanza `learning-evidence-reviewer`.
3. `openspec archive "<name>" --yes` (actualiza `openspec/specs/`).
4. Resumen final al usuario: qué cambió, tests, nombre del cambio archivado.

## Reglas anti-error
- No inventes requisitos que el usuario no pidió: si una decisión cambia el alcance, pregunta; si es menor, asúmela y anótala en `design.md` como "Supuesto".
- No marques una tarea `[x]` sin haberla hecho y probado.
- No uses `--no-validate` ni `--skip-specs` salvo cambios solo de tooling/docs, y dilo.
- Nunca borres ni reescribas specs archivadas.

## Ejemplos
- "Añade un temporizador a la sesión Focus" → 5 tareas, solo UI + estado local → AUTO: crea spec, implementa, verifica, archiva y resume.
- "Guarda el historial de evaluaciones de speaking" → nueva tabla + migración → REVIEW: crea spec, muestra resumen y espera `apruebo add-speaking-assessment-history`.
- "Cambia el texto del botón Guardar" → trivial: edita directamente, sin spec.
