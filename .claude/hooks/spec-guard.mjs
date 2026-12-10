#!/usr/bin/env node
// PreToolUse: hace cumplir el gate de specs.
// - Bloquea editar código de la app mientras haya un cambio "review" sin aprobar.
// - Bloquea editar archivos sensibles (capabilities, tauri.conf.json, db/migraciones) sin un cambio aprobado.
// - Impide que Claude cree o toque los marcadores .approved (solo el hook de prompt del usuario los escribe).
import fs from 'node:fs';
import path from 'node:path';
import { repoRoot, activeChanges, evaluate } from '../../scripts/spec-gate.mjs';

const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
const root = repoRoot();
const deny = (msg) => { process.stderr.write(msg + '\n'); process.exit(2); };

const tool = input.tool_name || '';
const ti = input.tool_input || {};

if (tool === 'Bash') {
  if (/\.approved\b/.test(ti.command || '')) deny('Los marcadores .approved solo los registra el usuario (escribiendo "apruebo <change>"). No los crees ni los modifiques.');
  process.exit(0);
}

const file = ti.file_path || ti.notebook_path || '';
if (!file) process.exit(0);
const rel = path.relative(root, path.resolve(root, file)).split(path.sep).join('/');
if (rel.startsWith('..')) process.exit(0);

if (/(^|\/)\.approved$/.test(rel)) deny('Los marcadores .approved solo los registra el usuario. Muestra la spec y espera su OK.');

const isAppCode = rel.startsWith('src/') || rel.startsWith('src-tauri/');
const isSensitive = /^src-tauri\/(capabilities\/|tauri(\.[a-z]+)?\.conf\.json$|src\/db\/|migrations\/)/.test(rel);
if (!isAppCode) process.exit(0);

let results = [];
try { results = activeChanges(root).map((n) => evaluate(n, root)); } catch { process.exit(0); }

const pending = results.filter((r) => !r.canImplement);
if (pending.length) {
  deny(`Cambio(s) pendiente(s) de aprobación: ${pending.map((p) => `${p.change} (${p.reasons.join('; ')})`).join(', ')}.\n` +
       'Muestra al usuario un resumen de la spec y espera que escriba "apruebo <change>". No edites código hasta entonces.');
}
if (isSensitive && !results.some((r) => r.gate === 'review' && r.approved)) {
  deny(`${rel} es un archivo sensible (permisos/seguridad/datos). Crea un cambio OpenSpec (skill spec-autopilot), describe el impacto en la sección "Sensibilidad" y espera el OK del usuario.`);
}
process.exit(0);
