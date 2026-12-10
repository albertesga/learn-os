#!/usr/bin/env node
// UserPromptSubmit: (1) registra aprobaciones escritas por el usuario; (2) inyecta el estado de los cambios activos.
import fs from 'node:fs';
import path from 'node:path';
import { repoRoot, activeChanges, evaluate, changesDir } from '../../scripts/spec-gate.mjs';

const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
const prompt = String(input.prompt || '');
const root = repoRoot();
if (!fs.existsSync(path.join(root, 'openspec'))) process.exit(0);

let results = [];
try { results = activeChanges(root).map((n) => evaluate(n, root)); } catch { /* ignore */ }

const m = prompt.match(/^\s*(?:apruebo|aprobado|approve[d]?|ok spec)\b[\s:]*([a-z0-9][a-z0-9-]*)?/i);
if (m) {
  const pending = results.filter((r) => r.gate === 'review' && !r.approved);
  const named = m[1] && results.find((r) => r.change === m[1]);
  const target = named || (pending.length === 1 ? pending[0] : null);
  if (target) {
    fs.writeFileSync(path.join(changesDir(root), target.change, '.approved'),
      JSON.stringify({ approvedAt: new Date().toISOString(), prompt: prompt.slice(0, 200) }, null, 2) + '\n');
    console.log(`[spec-autopilot] El usuario ha aprobado el cambio "${target.change}". Implementa sus tareas siguiendo la skill spec-autopilot.`);
    process.exit(0);
  }
  if (pending.length > 1) {
    console.log(`[spec-autopilot] Hay varios cambios pendientes (${pending.map((p) => p.change).join(', ')}). Pide al usuario que indique cuál: "apruebo <change>".`);
    process.exit(0);
  }
}

const lines = results.map((r) => `- ${r.change}: gate=${r.gate}${r.gate === 'review' ? (r.approved ? ' (aprobado)' : ' (PENDIENTE de OK)') : ''}, tareas ${r.tasks.done}/${r.tasks.total}`);
console.log('[spec-autopilot] Cambios no triviales → skill spec-autopilot (sin /propose ni /apply).' +
  (lines.length ? '\nCambios activos:\n' + lines.join('\n') : ' No hay cambios activos.'));
