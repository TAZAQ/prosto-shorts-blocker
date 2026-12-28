import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../extension/content.js', import.meta.url), 'utf8');

async function youtube(pathname, saved = {}) {
  const redirects = [];
  const location = { pathname, replace: url => redirects.push(url) };
  const window = new EventTarget();
  window.navigation = new EventTarget();
  const document = new EventTarget();
  document.querySelectorAll = () => [];
  class MutationObserver {
    observe() {}
    disconnect() {}
  }
  const attrs = new Set();
  document.documentElement = {
    toggleAttribute(key, value) { if (value) attrs.add(key); else attrs.delete(key); },
  };
  let onChange;
  const storage = {
    local: { get: async defaults => ({ ...defaults, ...saved }) },
    onChanged: { addListener(callback) { onChange = callback; } },
  };
  runInNewContext(source, { window, document, location, MutationObserver, chrome: { storage } });
  await Promise.resolve();
  return {
    redirects, location, window, document,
    active: () => attrs.has('data-prosto-block-shorts'),
    set: (value, area = 'local') => onChange({ enabled: { newValue: value } }, area),
  };
}

test('blocks by default, including direct links and the Shorts landing page', async () => {
  for (const route of ['/shorts', '/shorts/', '/shorts/abc-123', '/SHORTS/abc']) {
    const page = await youtube(route);
    assert.ok(page.active());
    page.document.dispatchEvent(new Event('yt-navigate-finish'));
    assert.deepEqual(page.redirects, ['/feed/subscriptions']);
  }
});

test('keeps subscriptions, watch pages and unrelated routes intact', async () => {
  for (const route of ['/', '/feed/subscriptions', '/watch', '/shortstuff', '/@shorts/videos', '/results']) {
    const page = await youtube(route);
    assert.deepEqual(page.redirects, []);
  }
});

test('a saved off switch leaves direct Shorts links alone until switched on', async () => {
  const page = await youtube('/shorts/xyz', { enabled: false });
  assert.equal(page.active(), false);
  page.set(true, 'sync');
  assert.deepEqual(page.redirects, []);
  page.set(true);
  assert.ok(page.active());
  assert.deepEqual(page.redirects, ['/feed/subscriptions']);
});

test('reacts to toggles and clearing local preferences in an existing tab', async () => {
  const page = await youtube('/');
  page.set(false);
  assert.equal(page.active(), false);
  page.set(undefined);
  assert.ok(page.active());
});

test('detects in-page YouTube, history and back/forward navigation', async () => {
  for (const event of ['currententrychange', 'popstate', 'yt-navigate-finish']) {
    const page = await youtube('/');
    page.location.pathname = '/shorts/xyz';
    const target = event === 'currententrychange' ? page.window.navigation
      : event === 'popstate' ? page.window : page.document;
    target.dispatchEvent(new Event(event));
    assert.deepEqual(page.redirects, ['/feed/subscriptions']);
  }
});
