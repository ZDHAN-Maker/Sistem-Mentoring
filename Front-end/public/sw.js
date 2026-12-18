// public/sw.js - Service Worker for Maccalos VAPID Web Push Notifications

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
    } catch {
      data = {
        title: 'Notifikasi Maccalos',
        body: event.data.text(),
      };
    }
  }

  const title = data.title || 'Maccalos';
  const options = {
    body: data.body || 'Anda memiliki aktivitas baru di platform Maccalos.',
    icon: data.icon || '/assets/maccalos-logo.svg',
    badge: data.badge || '/assets/maccalos-logo.svg',
    vibrate: [200, 100, 200],
    tag: data.data?.type || 'maccalos-notification',
    renotify: true,
    data: data.data || { url: '/login' },
    actions: [
      { action: 'open', title: 'Lihat Aktivitas' },
      { action: 'close', title: 'Tutup' }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'close') {
    return;
  }

  const targetUrl = event.notification.data?.url || '/login';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
