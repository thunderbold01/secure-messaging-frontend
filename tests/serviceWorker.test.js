import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');

function loadWorker() {
  const handlers = {};
  const notifications = [];
  const self = {
    location: { origin: 'https://chat.aaee.duckdns.org:8011' },
    addEventListener: (name, handler) => { handlers[name] = handler; },
    registration: {
      showNotification: async (title, options) => notifications.push({ title, options }),
    },
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
  };
  const caches = {
    open: async () => ({ addAll: async () => {} }),
    keys: async () => [],
  };
  vm.runInNewContext(source, {
    self,
    caches,
    URL,
    fetch: async () => ({ ok: true, clone: () => ({}) }),
    Response: { error: () => ({}) },
  });
  return { handlers, notifications };
}

async function triggerPush(data) {
  const { handlers, notifications } = loadWorker();
  let pending;
  handlers.push({
    data: { json: () => data },
    waitUntil: (promise) => { pending = promise; },
  });
  await pending;
  return notifications[0];
}

test('call push is persistent and uses long vibration pattern', async () => {
  const notification = await triggerPush({
    type: 'call',
    title: 'Chamada de Bob',
    body: 'Chamada de video recebida',
    tag: 'call-123',
    data: { url: '/chat' },
  });

  assert.equal(notification.options.requireInteraction, true);
  assert.equal(notification.options.renotify, true);
  assert.deepEqual(Array.from(notification.options.vibrate), [400, 200, 400, 200, 400]);
  assert.equal(notification.options.tag, 'call-123');
});

test('message push uses short vibration pattern', async () => {
  const notification = await triggerPush({
    type: 'message',
    title: 'Nova mensagem',
    body: 'Toque para abrir a conversa.',
    tag: 'conversation-123',
    data: { url: '/chat' },
  });

  assert.deepEqual(Array.from(notification.options.vibrate), [200, 100, 200]);
  assert.equal(notification.options.renotify, false);
});
