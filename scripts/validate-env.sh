#!/usr/bin/env bash
# Validación estática del entorno Claude Code de LEARN OS (no consume tokens).
set -uo pipefail
cd "$(dirname "$0")/.."
export OPENSPEC_TELEMETRY=0
fail=0
pass() { printf "  ✓ %s\n" "$1"; }
bad()  { printf "  ✗ %s\n" "$1"; fail=1; }

echo "▶ Archivos base"
for f in CLAUDE.md .claude/settings.json openspec/config.yaml scripts/spec-gate.mjs scripts/verify.sh; do [ -f "$f" ] && pass "$f" || bad "falta $f"; done
node -e "JSON.parse(require('fs').readFileSync('.claude/settings.json','utf8'))" && pass "settings.json es JSON válido" || bad "settings.json inválido"

echo "▶ Skills del proyecto"
EXPECTED="spec-autopilot tauri-desktop-engineering fitness-science exercise-library training-programming fitness-assessments performance-analytics"
for s in $EXPECTED; do
  f=".claude/skills/$s/SKILL.md"
  [ -f "$f" ] || { bad "falta $f"; continue; }
  node -e '
    const fs=require("fs"); const t=fs.readFileSync(process.argv[1],"utf8");
    const m=t.match(/^---\n([\s\S]*?)\n---\n/); if(!m) {console.error("sin frontmatter"); process.exit(1);}
    const get=k=>{const r=m[1].match(new RegExp("^"+k+":\\s*(.*)$","m")); return r?r[1].trim():""};
    const name=get("name"), desc=get("description"), wtu=get("when_to_use");
    if(name!==process.argv[2]) {console.error("name="+name); process.exit(1);}
    if(/\s#/.test(desc)) {console.error("description contiene \" #\" (YAML lo trata como comentario): entrecomíllala"); process.exit(1);}
    if(desc.length<80) {console.error("description corta"); process.exit(1);}
    if((desc+wtu).length>1536) {console.error("description+when_to_use > 1536"); process.exit(1);}
    if(t.split("\n").length>500) {console.error("SKILL.md > 500 líneas"); process.exit(1);}
  ' "$f" "$s" && pass "$s (frontmatter OK)" || bad "$s frontmatter"
done
for f in .claude/skills/openspec*/SKILL.md; do [ -f "$f" ] && pass "OpenSpec: $(basename "$(dirname "$f")")" || bad "skills de OpenSpec no encontradas"; done

echo "▶ Referencias de fitness"
ids=$(grep -ohE '\[[A-Z]+-[A-Z0-9-]+\]' .claude/skills/{training-programming,fitness-assessments,performance-analytics,exercise-library,fitness-science}/SKILL.md .claude/skills/*/references/*.md | sort -u)
missing=0
for id in $ids; do grep -qF -- "- **$id**" .claude/skills/fitness-science/references/sources.md || { bad "cita $id no está en el registro de fuentes"; missing=1; }; done
[ $missing -eq 0 ] && pass "todas las citas [ID] existen en el registro ($(echo "$ids" | wc -w | tr -d ' ') IDs)"

echo "▶ OpenSpec"
if command -v openspec >/dev/null; then openspec validate --all --strict --no-interactive >/dev/null 2>&1 && pass "openspec validate" || { out=$(openspec validate --all --strict --no-interactive 2>&1); echo "$out" | grep -q "No items" && pass "openspec sin cambios aún" || bad "openspec validate"; }
else bad "openspec no instalado"; fi

echo "▶ Hooks (gate de specs)"
bash scripts/test-hooks.sh >/tmp/learnos-hooks.log 2>&1 && pass "tests de hooks ($(grep -c '^ok' /tmp/learnos-hooks.log) casos)" || { bad "tests de hooks (ver /tmp/learnos-hooks.log)"; cat /tmp/learnos-hooks.log; }

echo "▶ Plugins oficiales"
if command -v claude >/dev/null; then
  list=$(claude plugin list 2>/dev/null)
  for p in frontend-design feature-dev pr-review-toolkit plugin-dev; do echo "$list" | grep -q "$p@claude-plugins-official" && pass "$p" || bad "$p no instalado"; done
else bad "claude CLI no encontrado"; fi

echo
[ $fail -eq 0 ] && echo "VALIDACIÓN: OK" || { echo "VALIDACIÓN: CON ERRORES"; exit 1; }
