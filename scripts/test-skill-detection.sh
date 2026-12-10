#!/usr/bin/env bash
# Prueba real de detección de skills con Claude Code (usa tu cuenta; ~10 consultas cortas).
# Para cada prompt comprueba qué skill invoca Claude en modo plan (no edita nada).
set -uo pipefail
cd "$(dirname "$0")/.."
command -v claude >/dev/null || { echo "claude CLI no encontrado"; exit 1; }
pass=0; fail=0
check() { # skill esperada | prompt
  local expected="$1" prompt="$2"
  local got
  got=$(claude -p "$prompt" --permission-mode plan --max-turns 3 --output-format stream-json --verbose 2>/dev/null \
    | node -e '
      let s=new Set(); const lines=require("fs").readFileSync(0,"utf8").split("\n");
      for (const l of lines) { try { const m=JSON.parse(l); for (const c of (m.message?.content||[])) if (c.type==="tool_use" && c.name==="Skill") s.add(String(c.input?.skill||"").replace(/^.*:/,"")); } catch {} }
      console.log([...s].join(","));')
  if [[ ",$got," == *",$expected,"* ]]; then echo "ok   $expected  ← \"$prompt\""; pass=$((pass+1));
  else echo "FAIL $expected  ← \"$prompt\"  (invocó: ${got:-ninguna})"; fail=$((fail+1)); fi
}
check spec-autopilot            "Añade a la app un cronómetro de descanso entre series"
check tauri-desktop-engineering "¿Cómo debería estructurar los comandos IPC y el manejo de errores en Rust para LEARN OS?"
check fitness-science           "¿Qué dice la evidencia sobre cuántas series semanales hacen falta para hipertrofia?"
check exercise-library          "Define la ficha del ejercicio sentadilla búlgara para el catálogo de ejercicios"
check training-programming      "Diseña un plan de fuerza de 3 días para un principiante con mancuernas"
check fitness-assessments       "Hice 100 kg por 5 repeticiones en sentadilla, ¿cuál es mi 1RM estimado?"
check performance-analytics     "¿Cómo calculamos el volumen semanal por grupo muscular y la tendencia del e1RM?"
check frontend-design           "Diseña la pantalla principal del dashboard de entrenamiento con un estilo distintivo"
echo; echo "Resultado: $pass ok, $fail fallos"
[ $fail -eq 0 ]
