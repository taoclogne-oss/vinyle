/* =====================================================================
   DONNÉES — iTunes Search API (gratuite, sans clé) en JSONP.
   Nouveautés 3D : un LIMITEUR d'appels (iTunes tolère ~20/min) avec file
   prioritaire : les rayons que tu regardes passent devant les autres.
   Pour passer à Apple Music (MusicKit) plus tard : remplacer loadRow().
   Format d'un album : {id,t,a,c1,c2,p,cover,preview,url,year,genre}
   ===================================================================== */
/* réglages réseau (anciennement config.js) · ajoute ?mock à l'adresse pour le mode démo hors réseau */
const CONFIG = {source: typeof location !== "undefined" && new URLSearchParams(location.search).has("mock") ? "mock" : "itunes", cacheDays: 7, timeoutMs: 6000};
import {rng, hashStr, wait, norm, ukey} from "../core/util";
import {t as T} from "../i18n/i18n";

const PAIRS = [["#c8553d","#f2b36b"],["#2f6f73","#9fd6c4"],["#6a4c93","#f28fad"],["#1d3557","#a8c7e7"],["#b8860b","#f6e27a"],
  ["#3b6e3b","#d4e79e"],["#0f4c5c","#e36414"],["#9a031e","#fb8b24"],["#5f0f40","#e9b44c"],["#264653","#e9c46a"],["#7b2d26","#f0d9b5"],["#2b2d42","#ef8354"]];

const safeUrl = u => (typeof u === "string" && /^https:\/\/[^\s"'()<>\\]+$/.test(u)) ? u : null;
export function sanitizeAlbum(a) {
  if (!a || typeof a.t !== "string" || !a.t) return null;
  const [c1, c2] = PAIRS[hashStr(a.id || a.t) % PAIRS.length];
  return {id: String(a.id), t: a.t.slice(0, 80), a: String(a.a || "").slice(0, 80), c1, c2, p: hashStr(a.id || a.t) % 6,
    cover: safeUrl(a.cover), preview: safeUrl(a.preview), url: safeUrl(a.url), year: Number.isFinite(+a.year) && +a.year > 0 ? +a.year : null,
    genre: typeof a.genre === "string" && a.genre ? a.genre.slice(0, 30) : null, fmt: ["album", "ep", "single"].includes(a.fmt) ? a.fmt : "album"};
}

function jsonp(url) {
  return new Promise((resolve, reject) => {
    const cb = "vb_" + Math.random().toString(36).slice(2);
    const s = document.createElement("script");
    const finish = (fn, v) => { clearTimeout(timer); delete window[cb]; s.remove(); fn(v); };
    const timer = setTimeout(() => finish(reject, new Error(T("délai dépassé"))), CONFIG.timeoutMs);
    window[cb] = d => finish(resolve, d);
    s.onerror = () => finish(reject, new Error(T("réseau")));
    s.src = url + (url.includes("?") ? "&" : "?") + "callback=" + cb;
    document.head.appendChild(s);
  });
}

/* ---------- Limiteur : 5 appels d'un coup, puis 1 toutes les 3 s (= 20/min) ---------- */
const lim = {tokens: 3, max: 3, every: 3500, last: performance.now(), queue: [], timer: 0};
function refill() {
  const now = performance.now(), add = Math.floor((now - lim.last) / lim.every);
  if (add > 0) { lim.tokens = Math.min(lim.max, lim.tokens + add); lim.last += add * lim.every; }
}
function pump() {
  clearTimeout(lim.timer);
  refill();
  while (lim.tokens > 0 && lim.queue.length) {
    lim.queue.sort((a, b) => a.prio - b.prio);
    const job = lim.queue.shift(); lim.tokens--;
    job.run().then(job.res, job.rej);
  }
  if (lim.queue.length) lim.timer = setTimeout(pump, Math.max(200, lim.every - (performance.now() - lim.last)));
}
const limited = (run, prio, tag) => new Promise((res, rej) => { lim.queue.push({run, prio, tag, res, rej}); pump(); });
/** Apple saturé : une nouvelle demande devrait attendre son tour (≥ 3,5 s). Dans ce cas, Deezer prend le relais
 *  tout de suite au lieu de faire patienter (Apple reste la source principale dès qu'il répond sans attente). */
export function appleBusy() { refill(); return lim.tokens <= 0 && lim.queue.length > 0 || lim.queue.length >= 2; }
export function bump(tag, prio = -1) { let n = 0; lim.queue.forEach(j => { if (j.tag === tag && j.prio > prio) { j.prio = prio; n++; } }); if (n) pump(); }

/* JSONP d'abord ; si ça échoue (bloqueur, réseau mobile…), repli sur fetch CORS. net.err garde la dernière cause pour le diagnostic. */
export const net = {err: ""};
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function getJSON(url) {
  /* fetch (CORS) d'abord, avec 3 essais espacés (iTunes coupe parfois une requête sur deux) ; JSONP en tout dernier repli */
  let last = "";
  for (let k = 0; k < 2; k++) {
    const ac = typeof AbortController !== "undefined" ? new AbortController() : null, to = setTimeout(() => ac && ac.abort(), 3500);
    try { const r = await fetch(url, {mode: "cors", signal: ac ? ac.signal : undefined}); clearTimeout(to); if (!r.ok) throw new Error("http " + r.status); const d = await r.json(); net.err = ""; return d; }
    catch (e1) { clearTimeout(to); last = "fetch : " + (e1 && e1.message || e1); net.err = last; if (k < 1) await sleep(600); }
  }
  try { const d = await jsonp(url); net.err = ""; return d; }
  catch (e2) { net.err = last + " · jsonp : " + (e2 && e2.message); throw e2; }
}
export async function probe() {
  const url = "https://itunes.apple.com/search?term=jack+johnson&media=music&entity=song&limit=1&country=FR", out = [];
  let t = performance.now();
  try { const d = await jsonp(url); out.push(["JSONP", T("ok ({0} résultat, {1} ms)", {0: d.resultCount || 0, 1: Math.round(performance.now() - t)}), true]); } catch (e) { out.push(["JSONP", T("échec : {0}", {0: e && e.message}), false]); }
  t = performance.now();
  try { const r = await fetch(url, {mode: "cors"}); const d = await r.json(); out.push(["fetch", r.ok ? "ok (" + Math.round(performance.now() - t) + " ms)" : "http " + r.status, r.ok]); } catch (e) { out.push(["fetch", T("échec : {0}", {0: e && e.message}), false]); }
  t = performance.now();
  try { const d = await jsonp("https://api.deezer.com/search?q=daft%20punk&limit=1&output=jsonp"); out.push(["Deezer (JSONP)", T("ok ({0} résultat, {1} ms)", {0: d && d.data ? d.data.length : 0, 1: Math.round(performance.now() - t)}), true]); } catch (e) { out.push(["Deezer (JSONP)", T("échec : {0}", {0: e && e.message}), false]); }
  try { const r = await fetch("https://is1-ssl.mzstatic.com/image/thumb/Music/v4/00/00/00/00000000-0000-0000-0000-000000000000/x.jpg", {mode: "no-cors"}); out.push([T("images Apple"), T("joignables"), true]); } catch (e) { out.push([T("images Apple"), T("échec : {0}", {0: e && e.message}), false]); }
  return out;
}
async function searchArtist(term, country, prio, tag) {
  const url = "https://itunes.apple.com/search?term=" + encodeURIComponent(term) +
    "&media=music&entity=song&limit=40&country=" + encodeURIComponent(country);
  const data = await limited(() => getJSON(url), prio, tag);
  return Array.isArray(data && data.results) ? data.results : [];
}

/* compilations, best-of et live (anglais, espagnol, portugais, français, italien) : jamais proposés comme albums */
export const COMPILATION = /best of|greatest|collection|essential|anthology|hits|ultimate|platinum|gold|\blive\b|the great |grandes [eé]xitos|[eé]xitos|lo mejor|sus mejores|o melhor|grandes sucessos|meilleur|succ[eè]s|int[eé]gral|antolog|colecci[oó]n|cole[cç][aã]o|i grandi successi|il meglio|a[nñ]os sin|tribute|karaoke/i;
function albumsFrom(results, decade) {
  const map = new Map();
  for (const r of results) {
    if (r.wrapperType !== "track" || !r.previewUrl || !r.collectionId || !r.collectionName) continue;
    if (map.has(r.collectionId)) continue;
    map.set(r.collectionId, sanitizeAlbum({
      id: r.collectionId,
      t: String(r.collectionName).replace(/\s+-\s+(Single|EP)$/i, ""),
      a: r.artistName,
      cover: (r.artworkUrl100 || "").replace(/\/100x100bb\./, "/400x400bb."),
      preview: r.previewUrl, url: r.collectionViewUrl,
      year: (r.releaseDate || "").slice(0, 4), genre: r.primaryGenreName,
      fmt: /\s-\sSingle$/i.test(r.collectionName) ? "single" : /\s-\sEP$/i.test(r.collectionName) ? "ep" : (r.trackCount && r.trackCount <= 3 ? "single" : r.trackCount && r.trackCount <= 6 ? "ep" : "album")
    }));
  }
  const rank = al => (decade && !(al.year >= decade && al.year < decade + 10) ? 2 : 0) + (COMPILATION.test(al.t) ? 1 : 0);
  return [...map.values()].filter(Boolean).sort((x, y) => rank(x) - rank(y));
}

function readCache(key) {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "null");
    if (!raw || Date.now() - raw.at > CONFIG.cacheDays * 864e5) return null;
    const list = raw.albums.map(sanitizeAlbum).filter(Boolean);
    return list.length ? list : null;
  } catch (e) { return null; }
}
function writeCache(key, albums) { try { localStorage.setItem(key, JSON.stringify({at: Date.now(), albums})); } catch (e) { /* plein */ } }

/* ---------- Deezer (repli) : API publique sans clé, JSONP, extraits de 30 s. Les liens audio expirent : cache court. ---------- */
const dzRead = key => { try { const c = JSON.parse(localStorage.getItem(key) || "null"); if (c && Date.now() - c.at < 3 * 3600e3) return c.albums.map(sanitizeAlbum).filter(Boolean); } catch (e) { /* */ } return null; };
async function dzSearch(q, limit = 50) {
  const d = await jsonp("https://api.deezer.com/search?q=" + encodeURIComponent(q) + "&limit=" + limit + "&output=jsonp");
  return Array.isArray(d && d.data) ? d.data : [];
}
function dzAlbums(tracks, decade) {
  const map = new Map();
  for (const t of tracks) {
    if (!t.preview || !t.album || !t.album.id || !t.album.title || map.has(t.album.id)) continue;
    map.set(t.album.id, sanitizeAlbum({id: "dz" + t.album.id, t: t.album.title.replace(/\s+-\s+(Single|EP)$/i, ""), a: (t.artist && t.artist.name) || "", cover: t.album.cover_big || t.album.cover_medium,
      preview: t.preview, url: t.link, year: decade || null, genre: null}));
  }
  return [...map.values()].filter(Boolean).sort((x, y) => COMPILATION.test(x.t) - COMPILATION.test(y.t));
}
/* disjoncteur : au premier échec iTunes, on passe sur Deezer, et on s'en souvient 12 h (plus d'attente au lancement suivant) */
const itDown = (() => { try { const v = JSON.parse(localStorage.getItem("vb8:itdown") || "null"); if (v && Date.now() - v.at < 12 * 3600e3) return v; } catch (e) { /* */ } return {at: 0, n: 0}; })();
const markDown = () => { itDown.n = 9; itDown.at = Date.now(); try { localStorage.setItem("vb8:itdown", JSON.stringify(itDown)); } catch (e) { /* */ } };
export const itunesDown = () => itDown.n >= 1 && Date.now() - itDown.at < 12 * 3600e3;
/* test éclair au démarrage : 2,5 s pour savoir si iTunes répond depuis cet appareil */
export function quickProbe() {
  if (itunesDown()) return Promise.resolve(false);
  return Promise.race([fetch("https://itunes.apple.com/search?term=miles+davis&media=music&entity=album&limit=1&country=FR", {mode: "cors"}).then(r => r.ok), new Promise(r => setTimeout(() => r(false), 2500))])
    .catch(() => false).then(ok => { if (!ok) markDown(); return ok; });
}


/* ---------- Un artiste du catalogue → ses albums ----------
   IDENTITÉ EXACTE : le nom trouvé doit être exactement celui de l'artiste (ou son nom japonais), ou bien l'artiste
   doit être le premier crédité (« Kiyotaka Sugiyama & Omega Tribe » pour Kiyotaka Sugiyama). Jamais d'approximation :
   « Omega Tribe » acceptait « Omega » (hard rock hongrois), et tout nom en japonais passait d'office. */
const primaryCredit = s => String(s || "").split(/\s*(?:&|,|\/|\+|\bfeat\.?\s|\bfeaturing\b|\bwith\b)\s*/i)[0];
export const nameOk = (found, a) => {
  const f = ukey(found), p = ukey(primaryCredit(found)); if (!f) return false;
  return [a.n, a.ja].filter(Boolean).map(ukey).some(k => k === f || k === p);
};
function mockArtistAlbums(a) {
  const r = rng(hashStr(a.n));
  return Array.from({length: 6}, (_, i) => sanitizeAlbum({id: "m" + hashStr(a.n) + "-" + i, t: a.n.split(" ")[0] + " " + ["Sessions", "Live", "Volume 2", "Blue Hour", "Reissue", "Suite"][i], a: a.n,
    cover: null, preview: null, url: null, year: a.dec[Math.floor(r() * a.dec.length)] + Math.floor(r() * 10), genre: null, fmt: i === 5 ? "ep" : "album"}));
}
const inflight = new Map();
export function loadArtist(a, prio = 5) {
  const k = a.n + (a.dz || a.am ? "#" + (a.am || a.dz) : "");
  if (inflight.has(k)) return inflight.get(k);
  const p = loadArtistNow(a, prio).finally(() => inflight.delete(k)); inflight.set(k, p); return p;
}
/* =====================================================================
   DISCOGRAPHIE COMPLÈTE d'un artiste (tous genres) :
   · Apple : on trouve l'artiste (son identifiant), puis on demande TOUS ses albums (Lookup, jusqu'à 200).
   · Deezer (secours, ou réseau qui bloque iTunes) : même principe (artiste → tous ses albums).
   · On garde albums et EP ; on écarte singles, compilations, best-of et doublons (remaster, deluxe…).
   · Cache 7 jours (clés ph17ad2: Apple, ph17dd2: Deezer — « 2 » depuis l'identité exacte : les anciennes listes,
     qui pouvaient contenir des homonymes, sont ignorées). L'ancienne méthode (40 morceaux) reste en dernier recours.
   ===================================================================== */
export const DISCO_MAX = 60;
const dupKey = t => ukey(String(t || "").replace(/\s*[([][^)\]]*(remaster|edition|édition|deluxe|version|anniversary|expanded|mono|stereo|bonus|reissue)[^)\]]*[)\]]/gi, "").replace(/\s+-\s+(single|ep)$/i, ""));
const sameArtist = (found, a) => { const f = ukey(found); return !!f && (f === ukey(a.n) || (!!a.ja && f === ukey(a.ja))); };
/** garde albums et EP d'un artiste, sans compilations ni doublons, les plus anciens d'abord */
export function cleanDiscography(list) {
  const seen = new Map();
  list.filter(al => al && al.t && !COMPILATION.test(al.t) && al.fmt !== "single")
    .sort((x, y) => (x.year || 9999) - (y.year || 9999) || x.t.length - y.t.length)
    .forEach(al => { const k = dupKey(al.t); if (k && !seen.has(k)) seen.set(k, al); });
  return [...seen.values()].slice(0, DISCO_MAX);
}
const discoRead = key => { try { const c = JSON.parse(localStorage.getItem(key) || "null"); if (c && Date.now() - c.at < CONFIG.cacheDays * 864e5 && Array.isArray(c.albums)) return c.albums.map(mk).filter(Boolean); } catch (e) { /* */ } return null; };
const discoWrite = (key, albums) => { try { localStorage.setItem(key, JSON.stringify({at: Date.now(), albums})); } catch (e) { /* plein */ } };
async function appleDiscography(a, prio) {
  const tries = a.ja ? [[a.ja, "JP"], [a.n, "JP"], [a.n, "FR"]] : [[a.n, "FR"], [a.n, "US"]];
  for (const [term, cc] of tries) {
    const s = await limited(() => getJSON("https://itunes.apple.com/search?term=" + encodeURIComponent(term) + "&media=music&entity=musicArtist&limit=8&country=" + cc), prio, a.n);
    const arts = (s && s.results || []).filter(r => r.artistId && r.artistName);
    const hit = arts.find(r => sameArtist(r.artistName, a));
    if (!hit) continue;
    const d = await limited(() => getJSON("https://itunes.apple.com/lookup?id=" + hit.artistId + "&entity=album&limit=200&country=" + cc), prio, a.n);
    const albums = (d && d.results || []).filter(r => r.wrapperType === "collection" && r.collectionId && r.collectionName && r.collectionType !== "Compilation" && nameOk(r.artistName, a))
      .map(r => mk({id: String(r.collectionId), appleId: r.collectionId, t: String(r.collectionName).replace(/\s+-\s+(Single|EP)$/i, ""), a: r.artistName,
        cover: big(r.artworkUrl100), year: (r.releaseDate || "").slice(0, 4), url: r.collectionViewUrl, genre: r.primaryGenreName, src: "apple", cc,
        fmt: /\s-\sSingle$/i.test(r.collectionName) || (r.trackCount && r.trackCount <= 3) ? "single" : /\s-\sEP$/i.test(r.collectionName) || (r.trackCount && r.trackCount <= 6) ? "ep" : "album"}));
    const list = cleanDiscography(albums);
    if (list.length) return list;
  }
  return [];
}
async function deezerDiscography(a) {
  for (const q of [a.n, a.ja].filter(Boolean)) {
    const s = await jsonp("https://api.deezer.com/search/artist?q=" + encodeURIComponent(q) + "&limit=8&output=jsonp");
    const arts = (s && s.data || []).filter(x => x.id && x.name);
    const hit = arts.find(x => sameArtist(x.name, a));
    if (!hit) continue;
    const d = await jsonp("https://api.deezer.com/artist/" + hit.id + "/albums?limit=100&output=jsonp");
    const albums = (d && d.data || []).filter(x => x.id && x.title && (x.record_type === "album" || x.record_type === "ep"))
      .map(x => mk({id: "dz" + x.id, dzId: x.id, t: String(x.title).replace(/\s+-\s+(Single|EP)$/i, ""), a: hit.name, cover: x.cover_xl || x.cover_big || x.cover_medium,
        year: (x.release_date || "").slice(0, 4), url: x.link, src: "deezer", fmt: x.record_type}));
    const list = cleanDiscography(albums);
    if (list.length) return list;
  }
  return [];
}
/** discographie officielle maigre (artiste peu présent en streaming) : on la complète avec l'ancienne méthode */
export const THIN_DISCO = 6;
/* artiste à identité vérifiée (identifiants Apple / Deezer connus) : SA discographie, sans aucune recherche par nom
   (aucun risque d'homonyme). Cache à part, suffixé par l'identifiant. */
async function idDiscography(a, prio) {
  const ak = "ph17ad2:" + a.n + "#" + (a.am || a.dz), c = discoRead(ak); if (c && c.length) return cleanDiscography(c);
  if (a.am && !itunesDown() && !appleBusy()) {
    for (const cc of [a.ja ? "JP" : "FR", "US"]) {
      try {
        const d = await limited(() => getJSON("https://itunes.apple.com/lookup?id=" + a.am + "&entity=album&limit=200&country=" + cc), prio, a.n);
        const albums = (d && d.results || []).filter(r => r.wrapperType === "collection" && r.collectionId && r.collectionName && r.collectionType !== "Compilation")
          .map(r => mk({id: String(r.collectionId), appleId: r.collectionId, t: String(r.collectionName).replace(/\s+-\s+(Single|EP)$/i, ""), a: r.artistName,
            cover: big(r.artworkUrl100), year: (r.releaseDate || "").slice(0, 4), url: r.collectionViewUrl, genre: r.primaryGenreName, src: "apple", cc,
            fmt: /\s-\sSingle$/i.test(r.collectionName) || (r.trackCount && r.trackCount <= 3) ? "single" : /\s-\sEP$/i.test(r.collectionName) || (r.trackCount && r.trackCount <= 6) ? "ep" : "album"}));
        const list = cleanDiscography(albums);
        if (list.length) { discoWrite(ak, list); return list; }
      } catch (e) { markDown(); break; }
    }
  }
  if (a.dz) {
    try {
      const d = await jsonp("https://api.deezer.com/artist/" + a.dz + "/albums?limit=100&output=jsonp");
      const albums = (d && d.data || []).filter(x => x.id && x.title && (x.record_type === "album" || x.record_type === "ep"))
        .map(x => mk({id: "dz" + x.id, dzId: x.id, t: String(x.title).replace(/\s+-\s+(Single|EP)$/i, ""), a: a.n, cover: x.cover_xl || x.cover_big || x.cover_medium,
          year: (x.release_date || "").slice(0, 4), url: x.link, src: "deezer", fmt: x.record_type}));
      const list = cleanDiscography(albums);
      if (list.length) { discoWrite(ak, list); return list; }
    } catch (e) { /* rien */ }
  }
  return [];
}
async function loadArtistNow(a, prio) {
  if (CONFIG.source === "mock") { await wait(150); return mockArtistAlbums(a); }
  if (a.dz || a.am) return idDiscography(a, prio);
  /* 1) discographie complète (Apple, puis Deezer) */
  const ak = "ph17ad2:" + a.n, ac = discoRead(ak); if (ac && ac.length) return cleanDiscography(ac);   // (re-filtré : le filtre peut avoir progressé)
  if (!itunesDown() && !appleBusy()) {
    try {
      let list = await appleDiscography(a, prio);
      if (list.length < THIN_DISCO && !appleBusy()) { try { list = cleanDiscography(list.concat(albumsFrom((await searchArtist(a.ja || a.n, a.ja ? "JP" : "FR", prio, a.n)).filter(r => nameOk(r.artistName, a)), 0).map(x => ({...x, cc: a.ja ? "JP" : "FR"})))); } catch (e) { /* on garde ce qu'on a */ } }
      if (list.length) { discoWrite(ak, list); return list; }
    } catch (e) { markDown(); }
  }
  const dk = "ph17dd2:" + a.n, dcc = discoRead(dk); if (dcc && dcc.length) return cleanDiscography(dcc);
  try {
    let list = await deezerDiscography(a);
    if (list.length < THIN_DISCO) { try { const tr = (await dzSearch('artist:"' + a.n + '"', 60)).filter(t => nameOk(t.artist && t.artist.name, a)); list = cleanDiscography(list.concat(dzAlbums(tr, 0).map(x => ({...x, preview: null})))); } catch (e) { /* on garde ce qu'on a */ } }
    if (list.length) { discoWrite(dk, list); return list; }
  } catch (e) { /* on tente l'ancienne méthode */ }
  /* 2) dernier recours : l'ancienne méthode (albums trouvés via 40 morceaux) */
  const key = "ph17as:" + a.n, cached = readCache(key);   /* (l'ancienne clé vb6a: de la v18 pouvait contenir des homonymes) */
  if (cached) return cached;
  if (!itunesDown()) {
    try {
      const res = await searchArtist(a.ja || a.n, a.ja ? "JP" : "FR", prio, a.n);
      const list = albumsFrom(res.filter(r => nameOk(r.artistName, a)), 0).slice(0, 14);
      if (list.length) { writeCache(key, list); return list; }
    } catch (e) { markDown(); }
  }
  const dkey = "ph17dsa:" + a.n, dc = dzRead(dkey); if (dc) return dc;
  for (const q of [a.n, a.ja].filter(Boolean)) {
    try {
      const tr = (await dzSearch('artist:"' + q + '"', 60)).filter(t => nameOk(t.artist && t.artist.name, a));
      const list = dzAlbums(tr, 0).slice(0, 14);
      if (list.length) { try { localStorage.setItem(dkey, JSON.stringify({at: Date.now(), albums: list})); } catch (e) { /* plein */ } return list; }
    } catch (e) { /* on tente la suite */ }
  }
  return [];
}




/* ---------- Découverte infinie : artistes similaires (Deezer « related »), mis en cache 7 jours ---------- */
const relMem = new Map();
export async function dzRelated(name) {
  const k = "vb9r:" + ukey(name); if (relMem.has(k)) return relMem.get(k);
  try { const c = JSON.parse(localStorage.getItem(k) || "null"); if (c && Date.now() - c.at < 7 * 864e5) { relMem.set(k, c.v); return c.v; } } catch (e) { /* */ }
  let v = [];
  try {
    const s = await jsonp("https://api.deezer.com/search/artist?q=" + encodeURIComponent(name) + "&limit=3&output=jsonp");
    const hit = (s && s.data || []).find(x => norm(x.name) === norm(name)) || (s && s.data || [])[0];
    if (hit) { const r = await jsonp("https://api.deezer.com/artist/" + hit.id + "/related?limit=12&output=jsonp"); v = (r && r.data || []).map(x => x.name).filter(Boolean); }
  } catch (e) { v = []; }
  relMem.set(k, v); try { localStorage.setItem(k, JSON.stringify({at: Date.now(), v})); } catch (e) { /* plein */ }
  return v;
}

/* =====================================================================
   v17 : DISQUES ENTIERS. Apple d'abord (iTunes Search / Lookup), Deezer en secours.
   Format d'un album v17 : {id, t, a, cover, year, y0, url, src:"apple"|"deezer", genre, sc}
   Format d'une piste : {i, n, disc, t, a, ms, src (extrait 30 s), id, url}
   Passage à MusicKit plus tard : l'identifiant de piste iTunes (trackId) EST l'identifiant
   du catalogue Apple Music → le lecteur pourra demander la piste entière avec le même id.
   ===================================================================== */
export const srcOf = al => String(al && al.id || "").startsWith("dz") ? "deezer" : "apple";
const big = u => u ? String(u).replace(/\/100x100bb\./, "/600x600bb.") : null;
const tkey = s => ukey(String(s || "").replace(/\s*[([].*?[)\]]/g, ""));
const artistOk = (found, want) => {
  const f = ukey(found), w = ukey(want); if (!f || !w) return false;
  const parts = String(want || "").split(/\s+|&| and | et /).map(ukey).filter(x => x.length >= 3);
  return f.includes(w) || w.includes(f) || parts.some(p => f.includes(p));
};
function bestTitle(list, title, getT) {
  const want = tkey(title); if (!want) return null; let best = null, bs = 0;
  for (const x of list) {
    const t = tkey(getT(x)); if (!t) continue;
    const s = t === want ? 4 : (t.startsWith(want) ? 3 : (t.includes(want) || want.includes(t) && t.length > 3 ? 2 : 0)) - (/deluxe|anniversary|expanded|edition|live/i.test(getT(x)) ? .5 : 0);
    if (s > bs) { bs = s; best = x; }
  }
  return bs >= 2 ? best : null;
}
const mk = o => { const a = sanitizeAlbum(o); if (!a) return null; return {...a, y0: o.y0 || null, src: o.src || srcOf(o), sc: o.sc || null, appleId: o.appleId || null, dzId: o.dzId || null, cc: o.cc || null}; };

async function itunesAlbumSearch(term, country, prio, tag) {
  const url = "https://itunes.apple.com/search?term=" + encodeURIComponent(term) + "&media=music&entity=album&limit=15&country=" + country;
  const d = await limited(() => getJSON(url), prio, tag || "alb");
  return Array.isArray(d && d.results) ? d.results.filter(r => r.collectionId && r.collectionName) : [];
}
async function dzAlbumSearch(a, t) {
  const q = 'artist:"' + String(a).replace(/"/g, "") + '" album:"' + String(t).replace(/"/g, "") + '"';
  let d = await jsonp("https://api.deezer.com/search/album?q=" + encodeURIComponent(q) + "&limit=10&output=jsonp");
  let list = d && Array.isArray(d.data) ? d.data : [];
  if (!list.length) { d = await jsonp("https://api.deezer.com/search/album?q=" + encodeURIComponent(a + " " + t) + "&limit=10&output=jsonp"); list = d && Array.isArray(d.data) ? d.data : []; }
  return list;
}
/* une ligne de curation → un album jouable (ou null). Cache : 10 jours si trouvé, 2 jours si introuvable. */
const curMem = new Map();
const itemKey = it => "ph17f:" + ukey(it.a) + "|" + ukey(it.t);
/* déjà trouvé (en cache) ? → permet de proposer d'abord ce qui s'affiche tout de suite */
export function resolvedSync(it) { try { const c = JSON.parse(localStorage.getItem(itemKey(it)) || "null"); return !!(c && c.v && Date.now() - c.at < 10 * 864e5); } catch (e) { return false; } }
export function resolveItem(it, prio = 0) {
  const k = itemKey(it);
  if (curMem.has(k)) { if (prio < -1) bump(k, prio); return curMem.get(k); }
  try { const c = JSON.parse(localStorage.getItem(k) || "null"); if (c && Date.now() - c.at < (c.v ? 10 : 2) * 864e5 && !(c.v && c.v.src === "deezer" && !itunesDown() && Date.now() - c.at > 864e5)) { const p = Promise.resolve(c.v ? {...c.v, sc: it.sc, y0: it.y} : null); curMem.set(k, p); return p; } } catch (e) { /* */ }
  const p = resolveNow(it, prio, k).then(v => { try { localStorage.setItem(k, JSON.stringify({at: Date.now(), v})); } catch (e) { /* plein */ } return v; }, () => { curMem.delete(k); return null; });
  curMem.set(k, p); return p;
}
async function resolveNow(it, prio, tag) {
  const want = it.q || (it.a + " " + it.t);
  if (CONFIG.source === "mock") return mk({id: "m" + hashStr(want), t: it.t, a: it.a, cover: null, year: it.y, y0: it.y, src: "apple", sc: it.sc});
  if (!itunesDown() && !appleBusy()) {
    try {
      /* 2 recherches Apple au plus (avant : jusqu'à 4, soit ~14 s d'attente par disque) ; sinon Deezer */
      const tries = [[want, "FR"]]; if (it.ja) tries.push([it.ja + " " + it.t, "JP"]); else tries.push([want, "US"]);
      for (const [term, cc] of tries) {
        const res = (await itunesAlbumSearch(term, cc, prio, tag)).filter(r => artistOk(r.artistName, it.a) || (it.ja && artistOk(r.artistName, it.ja)));
        const hit = bestTitle(res, it.t, r => r.collectionName);
        if (hit) return mk({id: String(hit.collectionId), appleId: hit.collectionId, t: it.t, a: it.a, cover: big(hit.artworkUrl100), year: it.y, y0: it.y, url: hit.collectionViewUrl, genre: hit.primaryGenreName, src: "apple", sc: it.sc, cc});
      }
    } catch (e) { markDown(); }
  }
  try {
    const list = (await dzAlbumSearch(it.a, it.q ? it.q.replace(it.a, "").trim() || it.t : it.t)).filter(x => artistOk(x.artist && x.artist.name, it.a) || (it.ja && artistOk(x.artist && x.artist.name, it.ja)));
    const hit = bestTitle(list, it.q ? it.q.replace(it.a, "").trim() || it.t : it.t, x => x.title);
    if (hit) return mk({id: "dz" + hit.id, dzId: hit.id, t: it.t, a: it.a, cover: hit.cover_xl || hit.cover_big || hit.cover_medium, year: it.y, y0: it.y, url: hit.link, src: "deezer", sc: it.sc});
  } catch (e) { /* introuvable */ }
  return null;
}

/* ---------- pistes d'un album (Apple lookup, sinon Deezer). Les extraits Deezer expirent : cache 2 h ---------- */
const trMem = new Map();
export function albumTracks(al) {
  const id = String(al.id || ""), k = "ph17t:" + id;
  if (trMem.has(k)) return trMem.get(k);
  try { const c = JSON.parse(localStorage.getItem(k) || "null"); if (c && Date.now() - c.at < (id.startsWith("dz") ? 2 * 3600e3 : 7 * 864e5) && c.v && c.v.length) { const p = Promise.resolve(c.v); trMem.set(k, p); return p; } } catch (e) { /* */ }
  const p = tracksNow(al).then(v => { if (v.length) { try { localStorage.setItem(k, JSON.stringify({at: Date.now(), v})); } catch (e) { /* plein */ } } else trMem.delete(k); return v; }, e => { trMem.delete(k); throw e; });
  trMem.set(k, p); return p;
}
const clean = s => String(s || "").slice(0, 120);
async function tracksNow(al) {
  const id = String(al.id || "");
  if (CONFIG.source === "mock" || id.startsWith("m")) return Array.from({length: 8}, (_, i) => ({i, n: i + 1, disc: 1, t: (al.t || "Piste") + " · " + (i + 1), a: al.a, ms: 180000 + i * 20000, src: null, id: "m" + i}));
  if (/^\d+$/.test(id) && !itunesDown()) {
    try {
      const d = await limited(() => getJSON("https://itunes.apple.com/lookup?id=" + id + "&entity=song&limit=200&country=" + (al.cc || "FR")), -3, "trk");
      const tr = (d && d.results || []).filter(r => r.wrapperType === "track" && r.kind === "song");
      if (tr.length) return tr.sort((x, y) => (x.discNumber || 1) - (y.discNumber || 1) || (x.trackNumber || 0) - (y.trackNumber || 0))
        .map((r, i) => ({i, n: r.trackNumber || i + 1, disc: r.discNumber || 1, t: clean(r.trackName), a: clean(r.artistName), ms: r.trackTimeMillis || 0, src: safeUrl(r.previewUrl), id: String(r.trackId), url: safeUrl(r.trackViewUrl)}));
    } catch (e) { markDown(); }
  }
  let dzId = id.startsWith("dz") ? id.slice(2) : (al.dzId || null);
  if (!dzId) { const list = await dzAlbumSearch(al.a, al.t); const hit = bestTitle(list.filter(x => artistOk(x.artist && x.artist.name, al.a)), al.t, x => x.title); if (!hit) return []; dzId = String(hit.id); al.dzId = hit.id; }
  const r = await jsonp("https://api.deezer.com/album/" + dzId + "/tracks?limit=200&output=jsonp");
  return (r && r.data || []).map((x, i) => ({i, n: x.track_position || i + 1, disc: x.disk_number || 1, t: clean(x.title), a: clean(x.artist && x.artist.name), ms: (x.duration || 0) * 1000, src: safeUrl(x.preview), id: "dzt" + x.id, url: safeUrl(x.link)}))
    .sort((x, y) => x.disc - y.disc || x.n - y.n).map((x, i) => ({...x, i}));
}
/* extrait Deezer expiré → on redemande un lien neuf pour cette piste */
export async function refreshTrack(tr) {
  try {
    if (String(tr.id).startsWith("dzt")) { const t = await jsonp("https://api.deezer.com/track/" + String(tr.id).slice(3) + "?output=jsonp"); return t && safeUrl(t.preview) || null; }
  } catch (e) { /* */ }
  return null;
}
export function forgetTracks(al) { const k = "ph17t:" + String(al.id || ""); trMem.delete(k); try { localStorage.removeItem(k); } catch (e) { /* */ } }

/* ---------- recherche d'albums (Shop, bacs partagés) ---------- */
export async function searchAlbumsAny(term) {
  if (CONFIG.source === "mock") return [mk({id: "m1", t: term, a: term, year: 1980, src: "apple"})];
  if (!itunesDown()) {
    try { const res = await itunesAlbumSearch(term, "FR", -2); if (res.length) return res.slice(0, 24).map(r => mk({id: String(r.collectionId), appleId: r.collectionId, t: String(r.collectionName).replace(/\s+-\s+(Single|EP)$/i, ""), a: r.artistName, cover: big(r.artworkUrl100), year: (r.releaseDate || "").slice(0, 4), url: r.collectionViewUrl, genre: r.primaryGenreName, src: "apple"})).filter(Boolean); }
    catch (e) { markDown(); }
  }
  const d = await jsonp("https://api.deezer.com/search/album?q=" + encodeURIComponent(term) + "&limit=24&output=jsonp");
  return (d && d.data || []).map(x => mk({id: "dz" + x.id, dzId: x.id, t: x.title, a: x.artist && x.artist.name, cover: x.cover_xl || x.cover_big, year: null, url: x.link, src: "deezer"})).filter(Boolean);
}
export {jsonp, getJSON};
