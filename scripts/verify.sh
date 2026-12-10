#!/usr/bin/env bash
# Puerta de calidad de LEARN OS. Ejecuta lo que exista y se salta (avisando) lo que aún no.
set -uo pipefail
cd "$(dirname "$0")/.."
fail=0
step() { echo; echo "▶ $1"; }
run() { if "$@"; then echo "  ✓ $*"; else echo "  ✗ $*"; fail=1; fi; }
skip() { echo "  – omitido: $1"; }

step "OpenSpec"
if command -v openspec >/dev/null; then OPENSPEC_TELEMETRY=0 run openspec validate --all --strict --no-interactive; else skip "openspec no instalado (npm i -g @fission-ai/openspec)"; fi

step "Frontend"
if [ -f package.json ]; then
  if [ ! -d node_modules ]; then run pnpm install --frozen-lockfile; fi
  for s in lint typecheck test; do
    if node -e "process.exit(require('./package.json').scripts?.['$s']?0:1)"; then run pnpm run -s "$s"; else skip "script '$s' no definido"; fi
  done
else skip "sin package.json"; fi

step "Rust / Tauri"
if [ -f src-tauri/Cargo.toml ]; then
  run cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check
  run cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
  run cargo test --manifest-path src-tauri/Cargo.toml
else skip "sin src-tauri/Cargo.toml"; fi

echo
if [ $fail -ne 0 ]; then echo "VERIFY: FALLA"; exit 1; fi
echo "VERIFY: OK"
