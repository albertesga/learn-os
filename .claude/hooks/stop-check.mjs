#!/usr/bin/env node
// Stop: no dejar cambios OpenSpec completados sin verificar ni archivar.
import fs from 'node:fs';
import { repoRoot, activeChanges, evaluate } from '../../scripts/spec-gate.mjs';

const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
if (input.stop_hook_active) process.exit(0);
let results = [];
try { results = activeChanges(repoRoot()).map((n) => evaluate(n)); } catch { process.exit(0); }
const finished = results.filter((r) => r.tasks.total > 0 && r.tasks.done === r.tasks.total);
if (finished.length) {
  console.log(JSON.stringify({
    decision: 'block',
    reason: `Cambio(s) con todas las tareas hechas y sin archivar: ${finished.map((r) => r.change).join(', ')}. ` +
      'Ejecuta scripts/verify.sh y openspec validate <change> --strict; si pasan, archiva con "openspec archive <change> --yes" y resume al usuario. Si algo falla, explícalo y no archives.',
  }));
}
process.exit(0);
