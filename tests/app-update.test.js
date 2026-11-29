import assert from 'node:assert/strict';
import test from 'node:test';

import { checkAppUpdate } from '../src/services/appUpdate.js';

test('detects a newer Android version from the server', async () => {
  globalThis.window = { Capacitor: { Plugins: { UpdatePlugin: { getVersionCode: async () => 4 } } } };
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ versionCode: 5, versionName: '1.3.0', url: '/downloads/ChatAAEE.apk' }) });
  const update = await checkAppUpdate();
  assert.equal(update.versionCode, 5);
  assert.equal(update.currentCode, 4);
});

test('legacy Android app without update bridge still receives the update notice', async () => {
  globalThis.window = { AndroidBridge: {} };
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ versionCode: 5, versionName: '1.3.0', url: '/downloads/ChatAAEE.apk' }) });
  const update = await checkAppUpdate();
  assert.equal(update.versionCode, 5);
  assert.equal(update.fallback, true);
});

test('does not report an update when versions match', async () => {
  globalThis.window = { Capacitor: { Plugins: { UpdatePlugin: { getVersionCode: async () => 5 } } } };
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ versionCode: 5 }) });
  assert.equal(await checkAppUpdate(), null);
});
