#!/usr/bin/env bash
# Tests de los hooks del flujo spec (sin Claude, con entradas JSON simuladas).
set -uo pipefail
REPO="$(cd "$(dirname "$0")/.." && pwd)"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
export CLAUDE_PROJECT_DIR="$T"
mkdir -p "$T/openspec/changes/archive"
fails=0
guard()  { echo "$1" | node "$REPO/.claude/hooks/spec-guard.mjs" >/dev/null 2>&1; echo $?; }
expect() { if [ "$2" = "$3" ]; then echo "ok   - $1"; else echo "FAIL - $1 (esperado $3, obtenido $2)"; fails=$((fails+1)); fi; }
edit()   { printf '{"tool_name":"Edit","tool_input":{"file_path":"%s/%s"}}' "$T" "$1"; }
SENS_NO='## Sensibilidad\n- Datos/esquema: no — solo UI\n- Migraciones: no\n- Permisos/capabilities: no\n- Seguridad: no\n'
mkchange() { # nombre, nº tareas, texto, [sección de sensibilidad]
  mkdir -p "$T/openspec/changes/$1"; printf "## Why\n%s\n<!-- comentario de plantilla: database, migration, permissions, security -->\n${4-$SENS_NO}" "$3" > "$T/openspec/changes/$1/proposal.md"
  : > "$T/openspec/changes/$1/tasks.md"; for i in $(seq 1 "$2"); do echo "- [ ] $i.1 tarea $i" >> "$T/openspec/changes/$1/tasks.md"; done; }

expect "sin cambios: editar código normal permitido"        "$(guard "$(edit src/App.tsx)")" 0
expect "sin cambios: editar capability bloqueado"            "$(guard "$(edit src-tauri/capabilities/main.json)")" 2
expect "archivo fuera del código (docs) permitido"           "$(guard "$(edit docs/notes.md)")" 0

mkchange add-rest-timer 4 "Cronómetro de descanso entre series en la UI."
expect "gate auto (4 tareas, UI; comentarios y 'no' ignorados)" "$(node "$REPO/scripts/spec-gate.mjs" add-rest-timer --json | node -e 'console.log(JSON.parse(require("fs").readFileSync(0))[0].gate)')" auto
expect "cambio auto: editar código permitido"                "$(guard "$(edit src/features/timer.tsx)")" 0

mkchange tmp-declared 2 "Ajuste interno." '## Sensibilidad\n- Datos/esquema: no\n- Migraciones: no\n- Permisos/capabilities: sí — nuevo permiso de diálogo\n- Seguridad: no\n'
expect "sección Sensibilidad con 'sí' → review" "$(node "$REPO/scripts/spec-gate.mjs" tmp-declared --json | node -e 'console.log(JSON.parse(require("fs").readFileSync(0))[0].gate)')" review
mkchange tmp-nosection 2 "Ajuste interno." ""
expect "sin sección Sensibilidad → review"       "$(node "$REPO/scripts/spec-gate.mjs" tmp-nosection --json | node -e 'console.log(JSON.parse(require("fs").readFileSync(0))[0].gate)')" review
rm -rf "$T/openspec/changes/tmp-declared" "$T/openspec/changes/tmp-nosection"

mkchange tmp-headings 3 "Pantalla de ajustes.\n## Capabilities\n### New Capabilities\n- settings-screen"
expect "encabezados de plantilla OpenSpec no disparan el gate" "$(node "$REPO/scripts/spec-gate.mjs" tmp-headings --json | node -e 'console.log(JSON.parse(require("fs").readFileSync(0))[0].gate)')" auto
rm -rf "$T/openspec/changes/tmp-headings"

mkchange add-bodyweight-history 3 "Nueva tabla y migración SQLite para el peso corporal."
expect "gate review por migración/datos" "$(node "$REPO/scripts/spec-gate.mjs" add-bodyweight-history --json | node -e 'console.log(JSON.parse(require("fs").readFileSync(0))[0].gate)')" review
expect "cambio review sin OK: editar código bloqueado"      "$(guard "$(edit src/features/timer.tsx)")" 2
expect "Claude no puede escribir .approved"                  "$(guard "$(edit openspec/changes/add-bodyweight-history/.approved)")" 2
expect "Claude no puede crear .approved por Bash"            "$(guard '{"tool_name":"Bash","tool_input":{"command":"touch openspec/changes/add-bodyweight-history/.approved"}}')" 2
expect "Bash normal permitido"                               "$(guard '{"tool_name":"Bash","tool_input":{"command":"ls"}}')" 0

out=$(echo '{"prompt":"apruebo add-bodyweight-history"}' | node "$REPO/.claude/hooks/spec-context.mjs")
expect "prompt del usuario registra aprobación" "$([ -f "$T/openspec/changes/add-bodyweight-history/.approved" ] && echo yes || echo no)" yes
expect "contexto confirma aprobación" "$(echo "$out" | grep -c 'ha aprobado')" 1
expect "tras OK: editar código permitido"                    "$(guard "$(edit src/features/timer.tsx)")" 0
expect "tras OK de cambio sensible: editar db permitido"     "$(guard "$(edit src-tauri/src/db/mod.rs)")" 0

mkchange big-feature 9 "Pantalla de estadísticas con nueve tareas."
expect "gate review por >8 tareas" "$(node "$REPO/scripts/spec-gate.mjs" big-feature --json | node -e 'console.log(JSON.parse(require("fs").readFileSync(0))[0].gate)')" review
expect "'ok spec' aprueba el único cambio pendiente"   "$(echo '{"prompt":"ok spec"}' | node "$REPO/.claude/hooks/spec-context.mjs" | grep -c 'big-feature')" 1
rm -f "$T/openspec/changes/big-feature/.approved"

expect "contexto lista cambios activos" "$(echo '{"prompt":"hola"}' | node "$REPO/.claude/hooks/spec-context.mjs" | grep -c 'gate=')" 3

sed -i.bak 's/- \[ \]/- [x]/' "$T/openspec/changes/add-rest-timer/tasks.md"
expect "Stop bloquea cambio terminado sin archivar" "$(echo '{}' | node "$REPO/.claude/hooks/stop-check.mjs" | grep -c '"block"')" 1
expect "Stop no repite si stop_hook_active"         "$(echo '{"stop_hook_active":true}' | node "$REPO/.claude/hooks/stop-check.mjs" | wc -c | tr -d ' ')" 0

echo; [ $fails -eq 0 ] && echo "HOOKS: OK" || { echo "HOOKS: $fails fallo(s)"; exit 1; }
