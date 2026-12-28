import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const manifest = JSON.parse(readFileSync(new URL('../extension/manifest.json', import.meta.url)));

test('the extension only needs storage and redirects on the three YouTube hosts', () => {
  assert.equal(manifest.manifest_version, 3);
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  assert.deepEqual(manifest.permissions, ['storage', 'declarativeNetRequestWithHostAccess']);
  assert.deepEqual(manifest.host_permissions, manifest.content_scripts[0].matches);
  assert.deepEqual(manifest.content_scripts.flatMap(script => script.matches).sort(), [
    'https://m.youtube.com/*', 'https://www.youtube.com/*', 'https://youtube.com/*',
  ]);
});
