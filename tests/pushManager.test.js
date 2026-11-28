import assert from 'node:assert/strict';
import test from 'node:test';

import pushManager from '../src/services/pushManager.js';

function setup(permission = 'granted') {
  const calls = [];
  const subscription = { endpoint: 'https://push.test/endpoint', keys: { p256dh: 'p256dh', auth: 'auth' } };
  const registration = {
    pushManager: {
      getSubscription: async () => null,
      subscribe: async (options) => { calls.push(['subscribe', options]); return subscription; },
    },
  };
  globalThis.window = { PushManager: class {}, atob: globalThis.atob };
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { serviceWorker: { register: async () => registration } },
  });
  globalThis.Notification = { permission, requestPermission: async () => permission };
  globalThis.localStorage = { getItem: () => 'abc123' };
  globalThis.fetch = async (url, options) => {
    calls.push(['fetch', url, options]);
    if (url.endsWith('/api/push/vapid-key/')) {
      return { ok: true, json: async () => ({ public_key: 'AQIDBA' }) };
    }
    return { ok: true };
  };
  pushManager.swRegistration = null;
  pushManager.isSubscribed = false;
  return { calls, subscription };
}

test('push permission fetches server VAPID key and saves subscription', async () => {
  const { calls } = setup('granted');

  const result = await pushManager.requestPermission();

  assert.equal(result.success, true);
  assert.ok(calls.some((call) => call[0] === 'fetch' && call[1].endsWith('/api/push/vapid-key/')));
  const subscribe = calls.find((call) => call[0] === 'subscribe');
  assert.deepEqual(Array.from(subscribe[1].applicationServerKey), [1, 2, 3, 4]);
  assert.ok(calls.some((call) => call[0] === 'fetch' && call[1].endsWith('/api/push/save-subscription/')));
});

test('denied push permission does not subscribe', async () => {
  const { calls } = setup('denied');

  const result = await pushManager.requestPermission();

  assert.equal(result.success, false);
  assert.equal(result.reason, 'denied');
  assert.equal(calls.some((call) => call[0] === 'subscribe'), false);
});
