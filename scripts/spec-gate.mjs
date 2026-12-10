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
  { id: 'datos', re: /(base de datos|database|sqlite|esquema de datos|data schema|modelo de datos|data model|nueva tabla|new table|datos (personales|de usuario|de salud)|borrado de datos|copia de seguridad|backup|src-tauri\/src\/db\/)/i },
  { id: 'migraciones', re: /(migraci[oó]n|migraciones|\bmigrations?\b|alter table|drop table|create table)/i },
  { id: 'permisos', re: /(capabilit(y|ies) (de tauri|de la ventana|file)|tauri capabilit|nuevo permiso|permiso nuevo|permisos? de (tauri|la app|plugin)|\bpermissions?\b|\bacl\b|src-tauri\/capabilities)/i },
  { id: 'seguridad', re: /(\bseguridad\b|\bsecurity\b|\bcsp\b|content security policy|cifrado|encrypt|firma de c[oó]digo|code signing|\bupdater\b|secret|secreto|credencial|credential|privacidad|privacy|tauri\.conf\.json)/i },
];

// Sección "## Sensibilidad" de proposal.md: cada línea "<categoría>: sí|no — motivo".
const SECTION_MAP = [
  ['datos', /datos|esquema|data/i], ['migraciones', /migraci/i], ['permisos', /permis|capabilit/i], ['seguridad', /segur|secur/i],
];
export function declaredSensitivity(proposal) {
  const m = proposal.match(/^##\s+Sensibilidad\s*$([\s\S]*?)(?=^##\s|(?![\s\S]))/m);
  if (!m) return { found: false, yes: [], body: '' };
  const yes = [];
  for (const line of m[1].split('\n')) {
    const lm = line.match(/^\s*[-*]\s*([^:]+):\s*(s[ií]|yes)(?![a-z])/i);
    if (lm) for (const [id, re] of SECTION_MAP) if (re.test(lm[1]) && !yes.includes(id)) yes.push(id);
  }
  return { found: true, yes, body: m[0] };
}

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
  let text = readAll(dir).replace(/<!--[\s\S]*?-->/g, '');
  const proposalPath = path.join(dir, 'proposal.md');
  const declared = declaredSensitivity(fs.existsSync(proposalPath) ? fs.readFileSync(proposalPath, 'utf8') : '');
  if (declared.found) text = text.replace(declared.body, '');
  // Los encabezados son estructura de OpenSpec ("## Capabilities", "### Requirement: …"): no cuentan como señal.
  text = text.split('\n').filter((l) => !/^\s*#/.test(l)).join('\n');
  const tasks = taskStats(dir);
  const reasons = [];
  if (tasks.total > MAX_AUTO_TASKS) reasons.push(`${tasks.total} tareas (> ${MAX_AUTO_TASKS})`);
  const categories = [...declared.yes];
  for (const c of SENSITIVE) if (c.re.test(text) && !categories.includes(c.id)) categories.push(c.id);
  if (categories.length) reasons.push(`toca: ${categories.join(', ')}`);
  if (!declared.found) reasons.push('proposal.md sin sección "## Sensibilidad"');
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
