#!/usr/bin/env node
// Decide si un cambio OpenSpec puede implementarse solo ("auto") o necesita OK humano ("review").
// Política de LEARN OS: review si hay más de 8 tareas o si toca datos, migraciones, permisos o seguridad.
// Uso: node scripts/spec-gate.mjs <change-name> [--json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MAX_AUTO_TASKS = 8;

// Categorías sensibles: patrón sobre el texto de la spec (es/en) y sobre rutas mencionadas.
export const SENSITIVE = [
  { id: 'datos', re: /\b(base de datos|database|sqlite|esquema|schema|tabla|table|modelo de datos|data model|datos (personales|de usuario|de salud)|borrado de datos|backup|copia de seguridad|importa(r|ción)|exporta(r|ción)|src-tauri\/src\/db\/)/i },
  { id: 'migraciones', re: /\b(migraci[oó]n|migraciones|migration|migrations|alter table|drop table)\b/i },
  { id: 'permisos', re: /\b(capabilit(y|ies)|permiso|permisos|permission|permissions|scope|scopes|src-tauri\/capabilities)/i },
  { id: 'seguridad', re: /\b(seguridad|security|csp|content security policy|cifrado|encrypt|firma|signing|updater|secret|secreto|credencial|credential|privacidad|privacy|tauri\.conf\.json)/i },
];

export function repoRoot() {
  if (process.env.CLAUDE_PROJECT_DIR) return process.env.CLAUDE_PROJECT_DIR;
  const here = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(here, '..');
}

export function changesDir(root = repoRoot()) {
  return path.join(root, 'openspec', 'changes');
}

export function activeChanges(root = repoRoot()) {
  const dir = changesDir(root);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name !== 'archive')
    .map((d) => d.name)
    .sort();
}

function readAll(dir) {
  let out = '';
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out += readAll(p);
    else if (e.name.endsWith('.md')) out += '\n' + fs.readFileSync(p, 'utf8');
  }
  return out;
}

export function taskStats(changeDir) {
  const f = path.join(changeDir, 'tasks.md');
  if (!fs.existsSync(f)) return { total: 0, done: 0 };
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  const total = lines.filter((l) => /^\s*- \[( |x|X)\]/.test(l)).length;
  const done = lines.filter((l) => /^\s*- \[(x|X)\]/.test(l)).length;
  return { total, done };
}

export function evaluate(name, root = repoRoot()) {
  const dir = path.join(changesDir(root), name);
  if (!fs.existsSync(dir)) throw new Error(`No existe el cambio: ${name}`);
  const text = readAll(dir);
  const tasks = taskStats(dir);
  const reasons = [];
  if (tasks.total > MAX_AUTO_TASKS) reasons.push(`${tasks.total} tareas (> ${MAX_AUTO_TASKS})`);
  const categories = SENSITIVE.filter((c) => c.re.test(text)).map((c) => c.id);
  // Declaración explícita en proposal.md: "Sensibilidad: ninguna" no anula la detección; "Sensibilidad: alta" la fuerza.
  if (/sensibilidad:\s*(alta|high|s[ií])/i.test(text) && categories.length === 0) categories.push('declarada');
  if (categories.length) reasons.push(`toca: ${categories.join(', ')}`);
  const approved = fs.existsSync(path.join(dir, '.approved'));
  const gate = reasons.length ? 'review' : 'auto';
  return { change: name, gate, reasons, tasks, approved, canImplement: gate === 'auto' || approved };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const names = args.length ? args : activeChanges();
  if (!names.length) { console.log('No hay cambios activos.'); process.exit(0); }
  const results = names.map((n) => evaluate(n));
  if (process.argv.includes('--json')) console.log(JSON.stringify(results, null, 2));
  else for (const r of results) {
    const state = r.gate === 'auto' ? 'AUTO: implementar sin parar'
      : r.approved ? 'REVIEW: aprobado por el usuario, implementar'
      : `REVIEW: mostrar la spec y esperar OK ("apruebo ${r.change}")`;
    console.log(`${r.change}: ${state}${r.reasons.length ? ' — ' + r.reasons.join('; ') : ''} [tareas ${r.tasks.done}/${r.tasks.total}]`);
  }
}
