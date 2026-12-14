// Solo notifiche, nessuna cache
self.addEventListener('push', e => e.waitUntil(self.registration.showNotification('20 flessioni', {
  body: 'Hai già fatto le flessioni di oggi?', icon: 'icon-180.png', tag: 'flessioni'
})));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => l[0] ? l[0].focus() : self.clients.openWindow('./')));
});
