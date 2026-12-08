// Claude Code PostToolUse hook: formats a frontend file with the project's Prettier
// after Claude writes or edits it. Never blocks Claude: on any problem it exits 0.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const EXTENSIONS = new Set(['.ts', '.html', '.css', '.scss', '.json', '.js', '.mjs']);
const SKIPPED_DIRS = ['node_modules', 'dist', '.angular'];

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const frontendDir = path.join(projectRoot, 'frontend');
const prettierBin = path.join(frontendDir, 'node_modules', 'prettier', 'bin', 'prettier.cjs');

function editedFile() {
  try {
    const input = JSON.parse(readFileSync(0, 'utf8') || '{}');
    return input.tool_input?.file_path ?? input.tool_response?.filePath ?? null;
  } catch {
    return null;
  }
}

const file = editedFile();
if (!file) process.exit(0);

const absolute = path.resolve(projectRoot, file);
const relative = path.relative(frontendDir, absolute);
const insideFrontend = relative && !relative.startsWith('..') && !path.isAbsolute(relative);
if (!insideFrontend) process.exit(0);
if (relative.split(path.sep).some((part) => SKIPPED_DIRS.includes(part))) process.exit(0);
if (!EXTENSIONS.has(path.extname(absolute).toLowerCase())) process.exit(0);

if (!existsSync(prettierBin)) {
  console.error('format-frontend: Prettier not found, run "npm install" in frontend/');
  process.exit(0);
}

const result = spawnSync(process.execPath, [prettierBin, '--write', '--log-level', 'warn', '--end-of-line', 'auto', absolute], {
  cwd: frontendDir,
  encoding: 'utf8',
});
if (result.status !== 0) {
  const reason = (result.stderr || result.error?.message || 'unknown error').trim().split('\n')[0];
  console.error(`format-frontend: Prettier could not format ${relative}: ${reason}`);
}
process.exit(0);
