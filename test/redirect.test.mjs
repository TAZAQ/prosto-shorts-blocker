import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../extension/redirect.js', import.meta.url), 'utf8');

function worker(saved, failWrite = false) {
  const events = {};
  const rules = new Map();
  const chrome = {
    runtime: {
      id: 'extension',
      onInstalled: { addListener(fn) { events.install = fn; } },
      onMessage: { addListener(fn) { events.message = fn; } },
    },
    storage: {
      local: {
        get: async defaults => ({ ...defaults, ...saved }),
        async set(settings) {
          if (failWrite) throw new Error('Storage unavailable');
          Object.assign(saved, settings);
        },
      },
    },
    declarativeNetRequest: {
      async updateDynamicRules({ removeRuleIds, addRules }) {
        for (const id of removeRuleIds) rules.delete(id);
        for (const rule of addRules) rules.set(rule.id, rule);
      },
    },
  };
  runInNewContext(source, { chrome });
  const toggle = enabled => new Promise(resolve => {
    events.message({ enabled }, { id: chrome.runtime.id }, resolve);
  });
  return { rules, install: events.install, toggle };
}

test('the network rule only redirects top-level Shorts GETs and discards URL parameters', async () => {
  const app = worker({});
  await app.install();
  const { condition, action } = app.rules.get(1);
  assert.equal(condition.resourceTypes.join(), 'main_frame');
  assert.equal(condition.requestMethods.join(), 'get');
  const matches = new RegExp(condition.regexFilter, 'i');
  for (const host of ['youtube.com', 'm.youtube.com', 'www.youtube.com']) {
    for (const path of ['/shorts', '/shorts/', '/shorts?x=1', '/shorts/abc?si=xyz#1']) {
      assert.match('https://' + host + path, matches);
    }
    for (const path of ['/feed/subscriptions', '/shortstuff', '/watch?v=shorts', '/@channel/shorts']) {
      assert.doesNotMatch('https://' + host + path, matches);
    }
  }
  assert.doesNotMatch('https://notyoutube.com/shorts/1', matches);
  assert.equal(action.type, 'redirect');
  assert.deepEqual({ ...action.redirect.transform }, { path: '/feed/subscriptions', query: '', fragment: '' });
});

test('one switch changes both direct visits and the saved preference across updates', async () => {
  const saved = { enabled: false };
  const app = worker(saved);
  await app.install();
  assert.equal(app.rules.size, 0);
  assert.equal(await app.toggle(true), true);
  assert.equal(saved.enabled, true);
  assert.equal(app.rules.size, 1);
  assert.equal(await app.toggle(false), true);
  assert.equal(saved.enabled, false);
  await app.install();
  assert.equal(app.rules.size, 0);
});

test('a failed preference write restores the previous redirect', async () => {
  const app = worker({}, true);
  await app.install();
  assert.equal(await app.toggle(false), false);
  assert.equal(app.rules.size, 1);
});
