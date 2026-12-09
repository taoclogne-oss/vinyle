/* Ancienne adresse : ce service worker remplace celui de l'app, vide ses mémoires, se retire,
   puis recharge les pages ouvertes → elles tombent sur la page « Tuneaway a déménagé ». */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({type: "window"})) c.navigate(c.url);
})()));
