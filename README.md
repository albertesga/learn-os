# LEARN OS

Aplicación de escritorio de entrenamiento y fitness (Tauri 2 + React + TypeScript). **Fase actual: entorno de Claude Code preparado; la app aún no se ha empezado.**

## Instalación del entorno
```bash
git clone https://github.com/albertesga/learn-os.git ~/learn-os
cd ~/learn-os
bash scripts/setup.sh
```
Luego `claude` en esa carpeta (acepta confiar en la carpeta para activar hooks y permisos).

## Qué incluye
- `CLAUDE.md`: convenciones, arquitectura y reglas.
- `.claude/skills/`: 7 skills del proyecto (`spec-autopilot`, `tauri-desktop-engineering`, `fitness-science`, `exercise-library`, `training-programming`, `fitness-assessments`, `performance-analytics`) + skills de OpenSpec.
- `.claude/agents/`: subagentes `tauri-security-auditor`, `spec-verifier`, `fitness-evidence-reviewer`.
- `.claude/settings.json`: plugins oficiales (`frontend-design`, `feature-dev`, `pr-review-toolkit`, `plugin-dev`), permisos y hooks.
- `openspec/`: specs vivas y cambios (OpenSpec 2.3, flujo automático).
- `scripts/`: `setup.sh`, `validate-env.sh`, `test-hooks.sh`, `test-skill-detection.sh`, `verify.sh`, `spec-gate.mjs`.

## Flujo de specs automático
Pide lo que quieras en lenguaje natural. Claude crea la spec, y:
- cambios pequeños → los implementa, valida y archiva solo;
- más de 8 tareas o cambios en datos, migraciones, permisos o seguridad → te enseña la spec y espera a que escribas `apruebo <nombre-del-cambio>`.
