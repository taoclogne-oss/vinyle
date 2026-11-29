/* Service worker PHØNO v17
   · l'app (coquille, textures NASA, contours) est en cache : l'Atlas s'ouvre même hors ligne ;
   · les pochettes déjà vues sont gardées (cache « ph-img ») : ta sélection reste consultable hors ligne ;
   · les API (Apple, Deezer, MusicBrainz, Wikipédia, Discogs) passent toujours par le réseau. */
const V = "phono-v18", IMG = "ph-img-1";
const SHELL = ["./", "index.html", "style.css", "app.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "favicon.svg",
  "tex/earth-day.jpg", "tex/earth-night.jpg", "tex/earth-ocean.png", "geo/countries-110m.json"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== IMG).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const IMG_HOSTS = /(^|\.)mzstatic\.com$|(^|\.)dzcdn\.net$|^images\.unsplash\.com$/;
async function trim(c) { const ks = await c.keys(); if (ks.length > 450) await Promise.all(ks.slice(0, ks.length - 400).map(k => c.delete(k))); }
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    if (/\/(tex|geo)\//.test(u.pathname)) { e.respondWith(caches.match(r, {ignoreSearch: true}).then(m => m || fetch(r).then(res => { const c = res.clone(); caches.open(V).then(ch => ch.put(r, c)); return res; }))); return; }
    e.respondWith(fetch(r, {cache: "no-cache"}).then(res => { const c = res.clone(); caches.open(V).then(ch => ch.put(r, c)); return res; })
      .catch(() => caches.match(r, {ignoreSearch: true}).then(m => m || caches.match("index.html"))));
    return;
  }
  if (IMG_HOSTS.test(u.hostname)) {
    e.respondWith(caches.open(IMG).then(c => c.match(r).then(m => m || fetch(r).then(res => { if (res.ok || res.type === "opaque") { c.put(r, res.clone()); trim(c); } return res; }))).catch(() => fetch(r)));
  }
});
