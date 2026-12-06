/* Service worker Tuneaway (v19+) — mêmes règles que la v18 :
   · l'app (coquille, textures NASA, contours) est en cache : l'Atlas s'ouvre même hors ligne ;
   · les pochettes déjà vues sont gardées (cache « ph-img-1 », le même qu'en v18) : ta sélection reste consultable hors ligne ;
   · les API (Apple, Deezer, MusicBrainz, Wikipédia, Discogs) passent toujours par le réseau.
   Sécurité : les caches sont partagés par tout le site (/vinyle/ et /vinyle/next/). Ce service worker
   ne supprime donc QUE ses propres anciennes versions (même adresse), jamais celles d'une autre version de l'app.
   La liste des fichiers et le numéro de version ci-dessous sont remplis à la construction (vite.config.ts). */
const SHELL = ["./","index.html","assets/index-CaSs6gJF.js","assets/content-BOaQD38l.js","assets/de-DjcChdqC.js","assets/dist-DDBUtAr3.js","assets/en-DeLpWbVV.js","assets/es-BAV4s1rX.js","assets/it-UucGNKkO.js","assets/ja-CZg7_Ced.js","assets/ui-BBmtECKC.js","assets/zxing-lite-CHb2rY0X.js","assets/index-DotAMOnO.css","assets/inter-tight-latin-ext-wght-normal-B4u9PlvR.woff2","assets/inter-tight-latin-wght-normal-DX-nOvPD.woff2","assets/jetbrains-mono-latin-ext-wght-normal-DBQx-q_a.woff2","assets/jetbrains-mono-latin-wght-normal-B9CIFXIH.woff2","manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable-512.png","apple-touch-icon.png","favicon.svg","tex/earth-day.jpg","tex/earth-night.jpg","tex/earth-ocean.png","geo/countries-110m.json"], BUILD = "20261206094108";
const SCOPE = self.registration.scope;
const PREFIX = "phono-b|" + SCOPE + "|", V = PREFIX + BUILD, IMG = "ph-img-1";
/* anciennes versions (phono-v17, phono-v18…) : seulement quand cette app a pris la place de la v18, à la racine du site */
const OWNS_LEGACY = !/\/next\/$/.test(SCOPE);
const mine = k => k.startsWith(PREFIX) || (OWNS_LEGACY && /^phono-v\d+$/.test(k));

self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
/* LE SON NE PASSE JAMAIS PAR LE CACHE. Safari lit l'audio par morceaux (requêtes « Range ») : une copie
   en cache le rend muet. Or les extraits Deezer sont sur dzcdn.net, comme les pochettes Deezer :
   la v18 les rangeait par erreur avec les pochettes, d'où « pas de son après réouverture ». */
const IMG_HOSTS = /(^|\.)mzstatic\.com$|(^|\.)dzcdn\.net$|^images\.unsplash\.com$/;
const AUDIO = /preview|\.(mp3|m4a|aac|mp4|wav)$/i;
const isAudioUrl = url => { try { const u = new URL(url); return AUDIO.test(u.hostname) || AUDIO.test(u.pathname); } catch (e) { return false; } };
const purgeAudio = () => caches.open(IMG).then(c => c.keys().then(ks => Promise.all(ks.filter(k => isAudioUrl(k.url)).map(k => c.delete(k)))));
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && mine(k)).map(k => caches.delete(k)))).then(purgeAudio).then(() => self.clients.claim())); });
async function trim(c) { const ks = await c.keys(); if (ks.length > 450) await Promise.all(ks.slice(0, ks.length - 400).map(k => c.delete(k))); }
const fromMine = r => caches.open(V).then(c => c.match(r, {ignoreSearch: true}));
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    if (!r.url.startsWith(SCOPE)) return;   // une autre version de l'app (ex. /vinyle/ vue depuis /vinyle/next/) : on ne s'en mêle pas
    if (/\/(tex|geo)\//.test(u.pathname)) { e.respondWith(fromMine(r).then(m => m || fetch(r).then(res => { const c = res.clone(); caches.open(V).then(ch => ch.put(r, c)); return res; }))); return; }
    e.respondWith(fetch(r, {cache: "no-cache"}).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(ch => ch.put(r, c)); } return res; })
      .catch(() => fromMine(r).then(m => m || caches.open(V).then(c => c.match("./")))));
    return;
  }
  if (r.destination === "audio" || r.destination === "video" || r.headers.has("range") || isAudioUrl(r.url)) return;   // son : réseau direct
  if (IMG_HOSTS.test(u.hostname)) {
    e.respondWith(caches.open(IMG).then(c => c.match(r).then(m => m || fetch(r).then(res => { if (res.ok || res.type === "opaque") { c.put(r, res.clone()); trim(c); } return res; }))).catch(() => fetch(r)));
  }
});
