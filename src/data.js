/* =====================================================================
   DONNÉES — iTunes Search API (gratuite, sans clé) en JSONP.
   Nouveautés 3D : un LIMITEUR d'appels (iTunes tolère ~20/min) avec file
   prioritaire : les rayons que tu regardes passent devant les autres.
   Pour passer à Apple Music (MusicKit) plus tard : remplacer loadRow().
   Format d'un album : {id,t,a,c1,c2,p,cover,preview,url,year,genre}
   ===================================================================== */
import {CONFIG} from "./config.js";
import {rng, hashStr, wait, norm, ukey} from "./util.js";

const PAIRS = [["#c8553d","#f2b36b"],["#2f6f73","#9fd6c4"],["#6a4c93","#f28fad"],["#1d3557","#a8c7e7"],["#b8860b","#f6e27a"],
  ["#3b6e3b","#d4e79e"],["#0f4c5c","#e36414"],["#9a031e","#fb8b24"],["#5f0f40","#e9b44c"],["#264653","#e9c46a"],["#7b2d26","#f0d9b5"],["#2b2d42","#ef8354"]];
const NOUNS = ["Nuit","Marée","Dimanche","Lierre","Cendre","Sel","Vitrail","Orage","Papier","Tramway","Velours","Aube","Brume","Cristal","Neige","Étoile","Fenêtre","Jardin","Ressac","Lanterne","Carrousel","Mirage","Horizon","Silence"];
const ADJS  = ["blanche","d'argent","lente","basse","dorée","du soir","sauvage","infinie","pâle","électrique","bleue","tendre","d'hiver","fragile"];
const A1 = ["Orion","Mousse","Marguerite","Joséphine","Le Phare","Fanny","Atlas","Nina","Kimura","Hana","Sora","Midori","Aube","Les Phares"];
const A2 = ["Club","Ouest","Delacroix","Quartet","Duo","Ensemble","Sato","Moreau","Blanc","Noire","Orchestra"];

export function mockAlbums(idx, decade) {
  const r = rng(idx * 977 + 13), pick = a => a[Math.floor(r() * a.length)];
  return Array.from({length: CONFIG.perRow}, (_, i) => {
    const [c1, c2] = pick(PAIRS);
    return {id: `m${idx}-${i}`, t: pick(NOUNS) + (r() < .6 ? " " + pick(ADJS) : ""), a: pick(A1) + " " + pick(A2),
      c1, c2, p: Math.floor(r() * 6), cover: null, preview: null, url: null, year: decade + Math.floor(r() * 10), genre: null};
  });
}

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
    const timer = setTimeout(() => finish(reject, new Error("délai dépassé")), CONFIG.timeoutMs);
    window[cb] = d => finish(resolve, d);
    s.onerror = () => finish(reject, new Error("réseau"));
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
export function bump(tag, prio = -1) { let n = 0; lim.queue.forEach(j => { if (j.tag === tag && j.prio > prio) { j.prio = prio; n++; } }); if (n) pump(); }
export const queued = () => lim.queue.length;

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
  try { const d = await jsonp(url); out.push(["JSONP", "ok (" + (d.resultCount || 0) + " résultat, " + Math.round(performance.now() - t) + " ms)", true]); } catch (e) { out.push(["JSONP", "échec : " + (e && e.message), false]); }
  t = performance.now();
  try { const r = await fetch(url, {mode: "cors"}); const d = await r.json(); out.push(["fetch", r.ok ? "ok (" + Math.round(performance.now() - t) + " ms)" : "http " + r.status, r.ok]); } catch (e) { out.push(["fetch", "échec : " + (e && e.message), false]); }
  t = performance.now();
  try { const d = await jsonp("https://api.deezer.com/search?q=daft%20punk&limit=1&output=jsonp"); out.push(["Deezer (JSONP)", "ok (" + (d && d.data ? d.data.length : 0) + " résultat, " + Math.round(performance.now() - t) + " ms)", true]); } catch (e) { out.push(["Deezer (JSONP)", "échec : " + (e && e.message), false]); }
  try { const r = await fetch("https://is1-ssl.mzstatic.com/image/thumb/Music/v4/00/00/00/00000000-0000-0000-0000-000000000000/x.jpg", {mode: "no-cors"}); out.push(["images Apple", "joignables", true]); } catch (e) { out.push(["images Apple", "échec : " + (e && e.message), false]); }
  return out;
}
async function searchArtist(term, country, prio, tag) {
  const url = "https://itunes.apple.com/search?term=" + encodeURIComponent(term) +
    "&media=music&entity=song&limit=40&country=" + encodeURIComponent(country);
  const data = await limited(() => getJSON(url), prio, tag);
  return Array.isArray(data && data.results) ? data.results : [];
}

const COMPILATION = /best of|greatest|collection|essential|anthology|hits|ultimate|platinum|gold|\blive\b/i;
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
export async function searchAlbumsDz(term) { return dzAlbums(await dzSearch(term, 60), 0).slice(0, 30); }
async function deezerRow(row) {
  const key = "vb6dz:" + row.label, cached = dzRead(key);
  if (cached) return {albums: cached.slice(0, CONFIG.perRow), pool: cached, from: "deezer"};
  const settled = await Promise.allSettled(row.artists.slice(0, CONFIG.artistsPerRow).map(a => dzSearch('artist:"' + a + '"')));
  const lists = settled.filter(x => x.status === "fulfilled").map(x => dzAlbums(x.value, 0));
  const out = [], seen = new Set();
  for (let k = 0; k < 10; k++) for (const l of lists) { const al = l[k]; if (al && !seen.has(al.id)) { seen.add(al.id); out.push(al); } }
  if (!out.length) throw new Error("Deezer : aucun résultat");
  const pool = out.slice(0, 40);
  try { localStorage.setItem(key, JSON.stringify({at: Date.now(), albums: pool})); } catch (e) { /* plein */ }
  return {albums: pool.slice(0, CONFIG.perRow), pool, from: "deezer"};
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

/* row = {i, label, decade, country, artists}; prio : plus petit = plus urgent */
export async function loadRow(row, prio = 10) {
  if (CONFIG.source === "mock") { await wait(200 + row.i * 40); const m = mockAlbums(row.i, row.decade); return {albums: m, pool: m, from: "mock"}; }
  const key = "vb5:" + row.label;
  const cached = readCache(key);
  if (cached) return {albums: cached.slice(0, CONFIG.perRow), pool: cached, from: "cache"};
  if (!itunesDown()) {
    try {
      const names = row.artists.slice(0, CONFIG.artistsPerRow);
      const settled = await Promise.allSettled(names.map(a => searchArtist(a, row.country, prio, row.i)));
      const lists = settled.filter(x => x.status === "fulfilled").map(x => albumsFrom(x.value, row.decade));
      const out = [], seen = new Set();
      for (let k = 0; k < 10; k++)
        for (const l of lists) { const al = l[k]; if (al && !seen.has(al.id)) { seen.add(al.id); out.push(al); } }
      if (!out.length) throw new Error(lists.length ? "aucun résultat" : "iTunes injoignable");
      const pool = out.slice(0, 40);                 // tout ce qu'on a trouvé : sert au bac
      writeCache(key, pool);
      return {albums: pool.slice(0, CONFIG.perRow), pool, from: "itunes"};
    } catch (e) { markDown(); }
  }
  return deezerRow(row);
}

/* ---------- Un artiste du catalogue → ses albums (cache 7 jours iTunes, 3 h Deezer) ---------- */
const nameOk = (found, a) => {
  const t = norm(found || "").replace(/\s+/g, ""); if (!t) return true;          // nom en caractères non latins : on accepte
  const key = norm(a.n).replace(/\s+/g, ""), longest = norm(a.n).split(/\s+/).sort((x, y) => y.length - x.length)[0] || "";
  return t.includes(key) || (longest.length >= 4 && t.includes(longest));
};
function mockArtistAlbums(a) {
  const r = rng(hashStr(a.n));
  return Array.from({length: 6}, (_, i) => sanitizeAlbum({id: "m" + hashStr(a.n) + "-" + i, t: a.n.split(" ")[0] + " " + ["Sessions", "Live", "Volume 2", "Blue Hour", "Reissue", "Suite"][i], a: a.n,
    cover: null, preview: null, url: null, year: a.dec[Math.floor(r() * a.dec.length)] + Math.floor(r() * 10), genre: null, fmt: i === 5 ? "ep" : "album"}));
}
const inflight = new Map();
export function loadArtist(a, prio = 5) {
  if (inflight.has(a.n)) return inflight.get(a.n);
  const p = loadArtistNow(a, prio).finally(() => inflight.delete(a.n)); inflight.set(a.n, p); return p;
}
async function loadArtistNow(a, prio) {
  if (CONFIG.source === "mock") { await wait(150); return mockArtistAlbums(a); }
  const key = "vb6a:" + a.n, cached = readCache(key);
  if (cached) return cached;
  if (!itunesDown()) {
    try {
      const res = await searchArtist(a.ja || a.n, a.ja ? "JP" : "FR", prio, a.n);
      const list = albumsFrom(res.filter(r => nameOk(r.artistName, a)), 0).slice(0, 14);
      if (list.length) { writeCache(key, list); return list; }
    } catch (e) { markDown(); }
  }
  const dkey = "vb6dza:" + a.n, dc = dzRead(dkey); if (dc) return dc;
  for (const q of [a.n, a.ja].filter(Boolean)) {
    try {
      const tr = (await dzSearch('artist:"' + q + '"', 60)).filter(t => nameOk(t.artist && t.artist.name, a));
      const list = dzAlbums(tr, 0).slice(0, 14);
      if (list.length) { try { localStorage.setItem(dkey, JSON.stringify({at: Date.now(), albums: list})); } catch (e) { /* plein */ } return list; }
    } catch (e) { /* on tente la suite */ }
  }
  return [];
}

/* Hors ligne : on annule la file d'attente pour basculer tout de suite sur les disques de démonstration */
export function flush() { lim.queue.splice(0).forEach(j => j.rej(new Error("annulé"))); }

/* Recherche libre (artiste ou album) sur iTunes : renvoie des albums avec extrait */
export async function searchAlbums(term) {
  const results = await searchArtist(term, "FR", -1, "search");
  return albumsFrom(results, 0).slice(0, 30);
}

/* ---------- Titres (recherche par morceau) ---------- */
function trackItems(list) {
  const seen = new Set(), out = [];
  for (const x of list) { const k = (x.t + "|" + x.a).toLowerCase(); if (!x || seen.has(k)) continue; seen.add(k); out.push(x); }
  return out.slice(0, 40);
}
export async function searchTracks(term) {
  let res = [];
  if (!itunesDown()) { try { res = await searchArtist(term, "FR", -1, "search"); } catch (e) { markDown(); } }
  const it = trackItems(res.filter(r => r.wrapperType === "track" && r.previewUrl && r.trackName).map(r => {
    const al = sanitizeAlbum({id: "t" + r.trackId, t: r.trackName, a: r.artistName, cover: (r.artworkUrl100 || "").replace(/\/100x100bb\./, "/400x400bb."), preview: r.previewUrl, url: r.trackViewUrl,
      year: (r.releaseDate || "").slice(0, 4), genre: r.primaryGenreName, fmt: "single"});
    if (al) al.sub = String(r.collectionName || "").slice(0, 80); return al;
  }).filter(Boolean));
  if (it.length) return it;
  const tr = await dzSearch(term, 40);
  return trackItems(tr.filter(t => t.preview && t.title).map(t => {
    const al = sanitizeAlbum({id: "dzt" + t.id, t: t.title, a: (t.artist && t.artist.name) || "", cover: t.album && (t.album.cover_big || t.album.cover_medium), preview: t.preview, url: t.link, year: null, fmt: "single"});
    if (al) al.sub = String((t.album && t.album.title) || "").slice(0, 80); return al;
  }).filter(Boolean));
}

/* ---------- Mur : retrouver UN album précis d'un artiste ---------- */
const wkey = s => norm(String(s)).replace(/\s+/g, " ").trim();
const faMem = new Map();
export function findAlbum(a, title) {
  const k = "vb8f:" + a.n + "|" + (title || "");
  if (faMem.has(k)) return faMem.get(k);
  try { const c = JSON.parse(localStorage.getItem(k) || "null"); if (c && Date.now() - c.at < 7 * 864e5 && c.v) { const v = sanitizeAlbum(c.v); const p = Promise.resolve(v); faMem.set(k, p); return p; } } catch (e) { /* */ }
  const p = (title ? findAlbumNow(a, title) : loadArtist(a, -1).then(l => l[0] || null)).then(v => { if (v) { try { localStorage.setItem(k, JSON.stringify({at: Date.now(), v})); } catch (e) { /* plein */ } } else faMem.delete(k); return v; }, e => { faMem.delete(k); throw e; });
  faMem.set(k, p); return p;
}
async function findAlbumNow(a, title) {
  const want = wkey(title), term = a.n + " " + title; let res = [];
  try { res = itunesDown() ? await searchAlbumsDz(term) : await searchAlbums(term); } catch (e) { try { res = await searchAlbumsDz(term); } catch (e2) { /* on tente la liste de l'artiste */ } }
  const hit = res.find(x => wkey(x.t).includes(want) && nameOk(x.a, a)); if (hit) return hit;
  let list = []; try { list = await loadArtist(a, -1); } catch (e) { /* rien */ }
  return list.find(x => wkey(x.t).includes(want)) || null;
}

/* ---------- Fiche de pressage : métadonnées publiques Deezer (label, année, format, fans de l'artiste) ---------- */
const metaMem = new Map();
const mkey = s => norm(String(s)).replace(/\s+/g, "");
export async function albumMeta(al) {
  if (!al || !al.id || String(al.id).startsWith("m")) return null;
  const ck = "vb7m:" + al.id; if (metaMem.has(ck)) return metaMem.get(ck);
  try { const c = JSON.parse(localStorage.getItem(ck) || "null"); if (c && Date.now() - c.at < 30 * 864e5) { metaMem.set(ck, c.v); return c.v; } } catch (e) { /* */ }
  const p = (async () => {
    let dzId = String(al.id).startsWith("dz") && !String(al.id).startsWith("dzt") ? String(al.id).slice(2) : null;
    if (!dzId) {
      const title = al.sub || al.t, q = 'artist:"' + String(al.a).replace(/"/g, "") + '" album:"' + String(title).replace(/"/g, "") + '"';
      const d = await jsonp("https://api.deezer.com/search/album?q=" + encodeURIComponent(q) + "&limit=5&output=jsonp");
      const hit = (d && d.data || []).find(x => mkey(x.title).includes(mkey(title).slice(0, 12)) && mkey(x.artist && x.artist.name || "").includes(mkey(al.a).slice(0, 8)));
      if (!hit) return null; dzId = String(hit.id);
    }
    const d = await jsonp("https://api.deezer.com/album/" + dzId + "?output=jsonp"); if (!d || d.error) return null;
    let fans = null; try { const ar = await jsonp("https://api.deezer.com/artist/" + (d.artist && d.artist.id) + "?output=jsonp"); if (ar && typeof ar.nb_fan === "number") fans = ar.nb_fan; } catch (e) { /* fans inconnus */ }
    return {label: d.label || null, year: (d.release_date || "").slice(0, 4) || null, type: d.record_type || null, tracks: d.nb_tracks || null, dur: d.duration || null, genre: d.genres && d.genres.data && d.genres.data[0] ? d.genres.data[0].name : null, fans, albumFans: typeof d.fans === "number" ? d.fans : null};
  })();
  metaMem.set(ck, p);
  let v = null; try { v = await p; } catch (e) { metaMem.delete(ck); return null; }
  metaMem.set(ck, v); try { localStorage.setItem(ck, JSON.stringify({at: Date.now(), v})); } catch (e) { /* plein */ }
  return v;
}

/* ---------- Extrait frais : les liens d'extraits Deezer expirent ; on en redemande un neuf ---------- */
export async function freshPreview(al) {
  const id = String(al.id || "");
  try {
    if (id.startsWith("dzt")) { const t = await jsonp("https://api.deezer.com/track/" + id.slice(3) + "?output=jsonp"); return t && t.preview || null; }
    if (id.startsWith("dz")) { const r = await jsonp("https://api.deezer.com/album/" + id.slice(2) + "/tracks?limit=5&output=jsonp"); const t = (r && r.data || []).find(x => x.preview); return t ? t.preview : null; }
    const r = await jsonp("https://api.deezer.com/search?q=" + encodeURIComponent('artist:"' + al.a + '" ' + (al.sub || al.t)) + "&limit=5&output=jsonp");
    const t = (r && r.data || []).find(x => x.preview); return t ? t.preview : null;
  } catch (e) { return null; }
}
/* un extrait représentatif pour un genre (aperçu depuis la carte) */
export async function genrePreview(artists, fallbackTerm) {
  for (const n of artists.slice(0, 3)) {
    try { const l = await loadArtist({n, ja: null, dec: [], c: "", tier: 2, m: []}, -1); const al = l.find(x => x.preview); if (al) return al; } catch (e) { /* suivant */ }
  }
  if (fallbackTerm) { try { const l = await searchAlbumsDz(fallbackTerm); return l.find(x => x.preview) || null; } catch (e) { /* rien */ } }
  return null;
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
  if (!itunesDown()) {
    try {
      const tries = [[want, "FR"]]; if (it.ja) tries.push([it.ja + " " + it.t, "JP"], [want, "JP"]); tries.push([want, "US"]);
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
