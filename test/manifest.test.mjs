import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const manifest = JSON.parse(readFileSync(new URL('../extension/manifest.json', import.meta.url)));

test('the extension only needs local storage and the YouTube UI', () => {
  assert.equal(manifest.manifest_version, 3);
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  assert.deepEqual(manifest.permissions, ['storage']);
  assert.equal(manifest.host_permissions, undefined);
  assert.deepEqual(manifest.content_scripts.flatMap(script => script.matches).sort(), [
    'https://m.youtube.com/*', 'https://www.youtube.com/*', 'https://youtube.com/*',
  ]);
});
