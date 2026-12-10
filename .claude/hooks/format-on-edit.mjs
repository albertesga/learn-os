#!/usr/bin/env node
// PostToolUse: formatea el archivo editado si la herramienta está disponible. Nunca bloquea.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
const file = input.tool_input?.file_path;
if (!file || !fs.existsSync(file)) process.exit(0);
const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const run = (cmd, args) => spawnSync(cmd, args, { cwd: root, stdio: 'ignore', timeout: 20000 });

if (file.endsWith('.rs')) run('rustfmt', ['--edition', '2021', file]);
else if (/\.(ts|tsx|js|jsx|mjs|css|json)$/.test(file)) {
  const prettier = path.join(root, 'node_modules', '.bin', 'prettier');
  if (fs.existsSync(prettier)) run(prettier, ['--write', '--log-level', 'silent', file]);
}
process.exit(0);
