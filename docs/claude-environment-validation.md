# Validación del entorno Claude Code — 2026-12-10

Hecha en el contenedor de Claude Code (Linux, Claude Code 2.1.341, OpenSpec 2.3.0, Node 22).

| Comprobación | Resultado |
|---|---|
| Plugins oficiales `frontend-design` 1.1.1, `feature-dev` 1.0.1, `pr-review-toolkit` 1.0.1, `plugin-dev` 0.1.2 | Instalados con scope de proyecto (`claude plugin list`: enabled) |
| Las 7 skills del proyecto y las 7 de OpenSpec aparecen en la lista de skills de una sesión de Claude Code abierta en el repo | OK (14/14) |
| Prueba a ciegas de enrutado (subagente que solo ve nombres y descripciones, 10 peticiones) | 10/10 eligió la skill esperada (incluye "ninguna" en el cambio trivial y `spec-autopilot` en el cambio de BD) |
| Uso real de cada skill en una tarea de prueba | 6/6 skills de dominio + `spec-autopilot` cargadas y aplicadas; corregidas 4 incoherencias (ver abajo) |
| Ciclo OpenSpec completo en copia temporal (crear → validar --strict → gate → aprobación → hook Stop → archive) | OK: `add-rest-timer` → AUTO y archivado; `add-bodyweight-history` → REVIEW (datos, migraciones), bloqueado hasta `apruebo …` |
| `scripts/test-hooks.sh` | 22/22 casos OK |
| `scripts/validate-env.sh` | OK |

## Errores encontrados y corregidos durante la validación
1. La descripción de `tauri-desktop-engineering` contenía ` #[tauri::command]`; YAML lo trata como comentario y la descripción quedaba cortada. Corregido y añadido un chequeo en `validate-env.sh`.
2. El gate marcaba como sensibles cambios pequeños por los propios encabezados de la plantilla OpenSpec ("## Capabilities") y por la sección "Sensibilidad" con "no". Ahora ignora encabezados, comentarios HTML y lee la sección "Sensibilidad" de forma estructurada.
3. `fitness-assessments`: el ejemplo de 1RM no respetaba su propia regla de redondeo a 0,5 kg.
4. `exercise-library`: un ejemplo de sustitución violaba su regla de mismo patrón de movimiento. `training-programming`: faltaban valores por defecto explícitos y un tope de volumen no marcado como convención.

## No verificado aquí (hazlo en tu Mac)
- `claude -p` no tiene sesión iniciada en el contenedor, así que la prueba con la CLI real queda en `scripts/test-skill-detection.sh` (8 consultas cortas con tu cuenta).
- Los hooks dependen de que aceptes "confiar en esta carpeta" la primera vez.
- Registro de fuentes: 5 entradas comprobadas online hoy (marcadas "verificado"); el resto son citas estándar sin DOI añadido. Antes de mostrarlas en la UI hay que comprobarlas en PubMed (está anotado como TODO(verify)).

## Actualización 2026-12-10: cambio de dominio
El producto se redefinió como sistema de aprendizaje personal. Se eliminaron las skills de fitness (`fitness-science`, `exercise-library`, `training-programming`, `fitness-assessments`, `performance-analytics`) y el agente `fitness-evidence-reviewer`, sustituidos por `learning-science`, `cefr-english`, `learning-domains`, `progress-analytics` y `learning-evidence-reviewer`. Las notas anteriores sobre skills de fitness quedan como histórico.
