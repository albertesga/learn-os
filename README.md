# LEARN OS

Sistema personal de aprendizaje y consolidación de conocimiento (Inglés, Historia, Retórica, Humor y dominios propios). App de escritorio Tauri 2 + React + TypeScript, local-first y sin dependencia de IA. **Fase actual: Fase 1, onboarding y perfil de aprendizaje.**

## Instalación del entorno
```bash
git clone https://github.com/albertesga/learn-os.git ~/learn-os
cd ~/learn-os
bash scripts/setup.sh
```
Luego `claude` en esa carpeta (acepta confiar en la carpeta para activar hooks y permisos).

## Arrancar la app
Requisitos: Node 22, pnpm 10, Rust stable (y en Linux, WebKitGTK 4.1).
```bash
pnpm install
pnpm tauri dev        # app en desarrollo
scripts/verify.sh     # lint, typecheck, tests front y Rust
```
Los datos se guardan en `learn-os.db` dentro del directorio de datos de la app (`com.learnos.app`), p. ej. `~/Library/Application Support/com.learnos.app/` en macOS.

## Qué incluye
- `CLAUDE.md`: convenciones, arquitectura y reglas.
- `.claude/skills/`: 6 skills del proyecto (`spec-autopilot`, `tauri-desktop-engineering`, `learning-science`, `cefr-english`, `learning-domains`, `progress-analytics`) + skills de OpenSpec.
- `.claude/agents/`: subagentes `tauri-security-auditor`, `spec-verifier`, `learning-evidence-reviewer`.
- `.claude/settings.json`: plugins oficiales (`frontend-design`, `feature-dev`, `pr-review-toolkit`, `plugin-dev`), permisos y hooks.
- `openspec/`: specs vivas y cambios (OpenSpec 2.3, flujo automático).
- `scripts/`: `setup.sh`, `validate-env.sh`, `test-hooks.sh`, `test-skill-detection.sh`, `verify.sh`, `spec-gate.mjs`.

## Flujo de specs automático
Pide lo que quieras en lenguaje natural. Claude crea la spec, y:
- cambios pequeños → los implementa, valida y archiva solo;
- más de 8 tareas o cambios en datos, migraciones, permisos o seguridad → te enseña la spec y espera a que escribas `apruebo <nombre-del-cambio>`.
