import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, renameSync, rmSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const source = fileURLToPath(new URL('../extension/', import.meta.url));
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const manifest = JSON.parse(readFileSync(join(source, 'manifest.json'), 'utf8'));
const files = [
  'manifest.json', manifest.background.service_worker,
  ...Object.values(manifest.icons),
  ...manifest.content_scripts.flatMap(({ js, css }) => [...js, ...css]),
  manifest.action.default_popup, 'popup.css', 'popup.js',
];

for (const file of files) {
  if (!/^[\w.-]+(?:\/[\w.-]+)*$/.test(file) || file.includes('..') ||
      !statSync(join(source, file)).isFile()) {
    throw new Error('Invalid extension file ' + file);
  }
  if (file.endsWith('.js')) execFileSync(process.execPath, ['--check', file], { cwd: source });
}

mkdirSync(dist, { recursive: true });
const out = join(dist, 'prosto-shorts-blocker.zip');
const temp = join(dist, 'build.zip');
rmSync(temp, { force: true });
if (process.platform === 'win32') {
  execFileSync('tar.exe', ['-a', '-cf', temp, ...files], { cwd: source });
} else {
  execFileSync('zip', ['-Xq', temp, ...files], { cwd: source });
}
renameSync(temp, out);
console.log('Packaged v' + manifest.version, out);
