'use strict';

const CACHE_NAME = 'cipherchat-v7';
const PRECACHE_URLS = [
    '/chat',
    '/login.html',
    '/signup.html',
    '/manifest.json',
    '/auth-config.js',
    '/favicon.svg',
    '/icon-192x192.png',
    '/icon-512x512.png',
    '/backgrounds/geometric-glass.jpg',
    '/3d-background-with-white-cubes.jpg',
    '/1024x1024.webp',
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(PRECACHE_URLS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then(cacheNames => Promise.all(
                cacheNames.filter(name => name !== CACHE_NAME).map(name => caches.delete(name))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;
    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/ws/') || url.pathname.startsWith('/admin/')) return;

    if (request.mode === 'navigate') {
        event.respondWith((async () => {
            try {
                const response = await fetch(request);
                if (response.ok) {
                    const cache = await caches.open(CACHE_NAME);
                    cache.put(request, response.clone());
                }
                return response;
            } catch (error) {
                return (await caches.match(request)) ||
                    (await caches.match('/chat')) ||
                    (await caches.match('/login.html'));
            }
        })());
        return;
    }

    if (['script', 'style', 'font', 'image'].includes(request.destination) ||
        url.pathname.startsWith('/assets/') || url.pathname.startsWith('/static/')) {
        event.respondWith((async () => {
            const cached = await caches.match(request);
            if (cached) return cached;
            try {
                const response = await fetch(request);
                if (response.ok) {
                    const cache = await caches.open(CACHE_NAME);
                    cache.put(request, response.clone());
                }
                return response;
            } catch (error) {
                return cached || Response.error();
            }
        })());
    }
});

self.addEventListener('push', (event) => {
    let data = {};
    try {
        data = event.data?.json() || {};
    } catch (e) {
        data = { title: 'Nova mensagem', body: 'Voce tem uma nova mensagem' };
    }

    const title = data.title || 'ChatAAEE';
    const isCall = data.type === 'call';
    const options = {
        body: data.body || 'Nova mensagem recebida',
        icon: '/icon-192x192.png',
        badge: '/icon-192x192.png',
        vibrate: isCall ? [400, 200, 400, 200, 400] : [200, 100, 200],
        tag: data.tag || (isCall ? 'call-' + Date.now() : 'msg-' + Date.now()),
        renotify: isCall,
        requireInteraction: isCall,
        data: data.data || {},
        actions: isCall ? [
            { action: 'open', title: 'Abrir' },
            { action: 'close', title: 'Silenciar' }
        ] : [
            { action: 'open', title: 'Abrir' },
            { action: 'close', title: 'Fechar' }
        ]
    };

    event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    if (event.action === 'close') return;
    const urlToOpen = event.notification.data?.url || '/chat';

    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true })
            .then(windowClients => {
                for (const client of windowClients) {
                    if (client.url.includes(urlToOpen) && 'focus' in client) return client.focus();
                }
                if (clients.openWindow) return clients.openWindow(urlToOpen);
            })
    );
});

self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
