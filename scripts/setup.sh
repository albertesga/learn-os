#!/usr/bin/env bash
# Prepara el entorno de Claude Code para LEARN OS en esta máquina (macOS/Linux).
# Idempotente: se puede ejecutar varias veces.
set -euo pipefail
cd "$(dirname "$0")/.."
ok()   { printf "  \033[32m✓\033[0m %s\n" "$1"; }
warn() { printf "  \033[33m!\033[0m %s\n" "$1"; }
die()  { printf "  \033[31m✗\033[0m %s\n" "$1"; exit 1; }
ver_ge() { [ "$(printf '%s\n%s\n' "$2" "$1" | sort -V | head -1)" = "$2" ]; }

echo "▶ Requisitos"
command -v git >/dev/null || die "git no encontrado"
ok "git $(git --version | awk '{print $3}')"
command -v node >/dev/null || die "Node.js no encontrado (necesario ≥ 20.19). Instálalo con https://nodejs.org o 'brew install node'."
NODE_V=$(node -v | tr -d v); ver_ge "$NODE_V" "20.19.0" || die "Node $NODE_V < 20.19.0"
ok "node $NODE_V"
if command -v pnpm >/dev/null; then ok "pnpm $(pnpm -v)"; else
  if command -v corepack >/dev/null; then corepack enable pnpm >/dev/null 2>&1 && ok "pnpm activado con corepack" || warn "No se pudo activar pnpm con corepack: npm i -g pnpm"; else warn "pnpm no encontrado: npm i -g pnpm"; fi
fi
if command -v cargo >/dev/null; then ok "rust $(rustc --version | awk '{print $2}')"; else warn "Rust no instalado (necesario para Tauri al empezar la app): https://rustup.rs"; fi
if [ "$(uname)" = "Darwin" ]; then xcode-select -p >/dev/null 2>&1 && ok "Xcode Command Line Tools" || warn "Faltan Xcode CLT: xcode-select --install"; fi
command -v claude >/dev/null || die "Claude Code CLI no encontrado: https://code.claude.com/docs (npm i -g @anthropic-ai/claude-code o instalador nativo)"
ok "claude $(claude --version 2>/dev/null | awk '{print $1}')"

echo "▶ OpenSpec"
OPENSPEC_VERSION=2.3.0
if command -v openspec >/dev/null && [ "$(openspec --version 2>/dev/null)" = "$OPENSPEC_VERSION" ]; then ok "openspec $OPENSPEC_VERSION"; else
  npm install -g "@fission-ai/openspec@$OPENSPEC_VERSION" >/dev/null && ok "openspec $OPENSPEC_VERSION instalado" || die "No se pudo instalar OpenSpec (prueba con sudo o configura un prefix de npm)"
fi
export OPENSPEC_TELEMETRY=0

echo "▶ Plugins oficiales de Claude Code (scope: project)"
claude plugin marketplace add anthropics/claude-plugins-official >/dev/null 2>&1 || true
for p in frontend-design feature-dev pr-review-toolkit plugin-dev; do
  if claude plugin list 2>/dev/null | grep -q "$p@claude-plugins-official"; then ok "$p ya instalado"
  else claude plugin install "$p@claude-plugins-official" --scope project >/dev/null && ok "$p instalado" || warn "No se pudo instalar $p: ejecuta '/plugin install $p@claude-plugins-official' dentro de claude"; fi
done

echo "▶ Validación"
bash scripts/validate-env.sh

echo
echo "Listo. Abre Claude Code en esta carpeta:  claude"
echo "La primera vez acepta 'confiar en esta carpeta' para que se activen hooks y permisos."
echo "Prueba de detección de skills (opcional, usa tu cuenta): bash scripts/test-skill-detection.sh"
