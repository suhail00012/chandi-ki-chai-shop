import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { build } from 'esbuild';

const here = dirname(fileURLToPath(import.meta.url));
const root = dirname(here);
const outfile = join(here, '.tmp', 'ui-check.mjs');

await build({
  entryPoints: [join(here, 'ui-check.tsx')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile,
  jsx: 'automatic',
  loader: { '.css': 'empty' },
  external: ['happy-dom'],
  logLevel: 'warning',
});

const result = spawnSync(process.execPath, [outfile], {
  cwd: root,
  stdio: 'inherit',
});

process.exit(result.status ?? 1);
