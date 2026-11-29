"use strict";
/* =====================================================================
   VINYLES : application mobile (PWA), interface 2D
   Données : iTunes Search API (extraits de 30 s) · Notices : Wikipédia
   Pour passer à Apple Music plus tard : remplacer loadRow() dans data.js
   ===================================================================== */
import {CONFIG} from "./config.js";
import {GENRES as AGENRES, ARTISTS, MOODS, TIERS, FORMATS, COUNTRY} from "./artists.js";
import {SCENES, SURPRISE, CLABEL, poster} from "./scenes.js";
import {GENRES, FAMILIES, REGIONS, COUNTRIES, PHOTOS, photoUrl, countryByCode, CATALOG_STATS} from "./data/globalMusicCatalog.js";
import {createGlobe, REGION_VIEW} from "./globe.js";
import {$, norm, hashStr} from "./util.js";
import {loadArtist, searchAlbums, searchAlbumsDz, searchTracks, findAlbum, albumMeta, itunesDown, net, probe, quickProbe, freshPreview, genrePreview, dzRelated} from "./data.js";

const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const ICON = {
  play: '<svg viewBox="0 0 24 24"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4.4" height="14" rx="1.2"/><rect x="13.6" y="5" width="4.4" height="14" rx="1.2"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10C19.5 15.4 12 20 12 20z"/></svg>',
  prev: '<svg viewBox="0 0 24 24"><path d="M6 5v14M19 5.5v13L9 12z"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M18 5v14M5 5.5v13L15 12z"/></svg>',
  left: '<svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg>',
  right: '<svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="m5 9 7 7 7-7"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  chev: '<svg viewBox="0 0 12 12"><path d="m2 4 4 4 4-4"/></svg>',
  mark: '<svg viewBox="0 0 24 24"><path d="M6.5 4h11v16.5L12 16.8 6.5 20.5z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>'
};
/* ---------- LOGO PHØNO : mot-symbole monoligne géométrique, entièrement vectoriel ----------
   Grille : capitales de 40 u, trait 2,6 u. Le Ø = disque (anneau fin + axe) traversé par le bras de lecture. */
let phUid = 0;
const PH_PATHS = (sw, arm) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="${sw}">
<path d="M3 50V10h15.5a10 10 0 0 1 0 20H3"/>
<path d="M54 10v40M80 10v40M54 30h26"/>
<circle cx="125" cy="30" r="20"/>
<path d="M170 50V10l26 40V10"/>
<circle cx="238" cy="30" r="20"/></g>
<circle cx="125" cy="30" r="1.9" fill="#C98A5B"/>
<g stroke-linecap="round"><path d="M151 2.5 112.5 45" stroke-width="${arm}" fill="none"/><path d="M110.2 43.2l4.6 4.2-3 3.2-4.6-4.2z" fill="#C98A5B" stroke="none"/><circle cx="151" cy="2.5" r="2.2" fill="currentColor" stroke="none"/></g>`;
const phono = cls => {
  const s = document.createElement("span"); s.className = "phono " + (cls || ""); s.setAttribute("role", "img"); s.setAttribute("aria-label", "PHØNO");
  const u = "phg" + (phUid++), chrome = /\bmetal\b/.test(cls || "");
  s.innerHTML = `<svg viewBox="0 0 262 54" xmlns="http://www.w3.org/2000/svg">${chrome ? `<defs><linearGradient id="${u}" x1="0" y1="8" x2="0" y2="52" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffffff"/><stop offset=".46" stop-color="#cfd2d8"/><stop offset=".54" stop-color="#868a93"/><stop offset="1" stop-color="#eef0f3"/></linearGradient></defs>` : ""}<g stroke="${chrome ? `url(#${u})` : "currentColor"}" color="${chrome ? "#e9ebef" : "currentColor"}">${PH_PATHS(/\bxs\b/.test(cls || "") ? 4 : 2.6, /\bxs\b/.test(cls || "") ? 2.4 : 1.3)}</g></svg>`;
  return s;
};
const svgBtn = (cls, icon, label) => { const b = el("button", cls); b.type = "button"; b.innerHTML = icon; if (label) b.setAttribute("aria-label", label); return b; };

/* ---------- état ---------- */
let view = "home", prevView = "home";
let renderDeckMeta = () => {};
const toast = (() => { let t; return msg => { const e = $("toast"); e.textContent = msg; e.classList.add("on"); clearTimeout(t); t = setTimeout(() => e.classList.remove("on"), 3200); }; })();

/* ---------- favoris (sur l'appareil) ---------- */
const FKEY = "vb6:fav";
let favs = []; try { favs = JSON.parse(localStorage.getItem(FKEY) || "[]"); } catch (e) { favs = []; }
const isFav = al => favs.some(f => f.id === al.id);
function saveFavs() { try { localStorage.setItem(FKEY, JSON.stringify(favs.slice(0, 300))); } catch (e) { /* plein */ } }
function toggleFav(al, rowI) {
  const i = favs.findIndex(f => f.id === al.id);
  if (i >= 0) favs.splice(i, 1); else favs.unshift({...al, row: rowI != null ? rowI : (al.row != null ? al.row : null), note: al.fake ? al.note : undefined});
  saveFavs(); renderColl(); syncHearts();
}
const HEARTS = new Set();
function syncHearts() { HEARTS.forEach(fn => fn()); }
function heartBtn(cls, getAl) {
  const b = svgBtn(cls + " heart", ICON.heart, "Coup de cœur");
  const set = () => { const al = getAl(); b.classList.toggle("on", !!al && isFav(al)); };
  let seen = false; const upd = () => { if (b.isConnected) seen = true; else if (seen) { HEARTS.delete(upd); return; } set(); };
  HEARTS.add(upd); set();
  b.addEventListener("click", e => { e.stopPropagation(); const al = getAl(); if (!al) return; toggleFav(al, al.rowI); const on = isFav(al); b.classList.toggle("on", on); b.classList.remove("pop"); void b.offsetWidth; if (on) b.classList.add("pop"); try { if (on && navigator.vibrate) navigator.vibrate(12); } catch (x) { /* */ } toast(on ? "Coup de cœur enregistré" : "Retiré des coups de cœur"); });
  return b;
}


/* ---------- bouton « Wishlist vinyle » (achat physique) ---------- */
const ICON_VINYL = '<svg viewBox="0 0 24 24"><circle cx="11" cy="12" r="7.5"/><circle cx="11" cy="12" r="2"/><path d="M19 3v6M16 6h6"/></svg>';
function vinylBtn(getAl, label) {
  const b = el("button", "vwish"); b.type = "button"; b.innerHTML = ICON_VINYL + "<span></span>";
  const upd = () => { const al = getAl(); const on = !!al && !!inPW(al); b.classList.toggle("on", on); b.lastChild.textContent = on ? "Dans ta wishlist vinyle" : (label || "Wishlist vinyle"); };
  b.addEventListener("click", e => { e.stopPropagation(); const al = getAl(); if (!al) return; if (inPW(al)) { PW = PW.filter(z => z.id !== al.id); sv("vb8:pw", PW); toast("Retiré de ta wishlist vinyle"); } else addPW(al); b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); upd(); renderShop(); renderProfile(); });
  upd(); b.__upd = upd; return b;
}

/* ---------- envies, bacs personnels, trophées (sur l'appareil) ---------- */
const ld = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") || d; } catch (e) { return d; } };
const sv = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* plein */ } };
let REV = ld("vb8:rev", []), OWN = ld("vb8:own", []), PW = ld("vb8:pw", []), PROF = ld("vb8:prof", {name: "Collectionneur"}), ptab = "pass";
let wish = ld("vb7:wish", []), crates = ld("vb7:crates", []), T = ld("vb7:T", {scenes: [], plays: 0, surprise: 0, finds: [], seen: {}});
const slim = al => ({id: al.id, t: al.t, a: al.a, cover: al.cover, year: al.year, genre: al.genre, preview: al.preview, c1: al.c1, c2: al.c2, p: al.p, url: al.url, sub: al.sub});
const isWish = al => wish.some(f => f.id === al.id);
function toggleWish(al) { const i = wish.findIndex(f => f.id === al.id); if (i >= 0) wish.splice(i, 1); else wish.unshift(slim(al)); sv("vb7:wish", wish.slice(0, 300)); renderColl(); return i < 0; }
function saveCrates() { sv("vb7:crates", crates); renderColl(); }
function saveT() { sv("vb7:T", T); }
function noteScene(sc) { if (sc.moody) return; if (sc.surprise) T.surprise++; else if (!T.scenes.includes(sc.id)) T.scenes.push(sc.id); saveT(); if (view === "profile") renderProfile(); }
const TIERS7 = [[1e4, "PÉPITE", 1], [1e5, "RARE", 2], [1e6, "CULTE", 3], [1 / 0, "CLASSIQUE", 4]];
const tier7 = f => TIERS7.find(t => f < t[0]);
const nf = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f");
const artistOfAl = al => ARTIST_BY.get(key(al.a)) || null;
function notePlay(al) {
  T.plays++; T.m = T.m || {}; const mk = new Date().toISOString().slice(0, 7); T.m[mk] = (T.m[mk] || 0) + 1; const ar = artistOfAl(al), sc = ar && sceneOf(ar); if (sc && !T.scenes.includes(sc.id)) T.scenes.push(sc.id);
  saveT();
  albumMeta(al).then(m => {
    if (!m || m.fans == null) return; const t = tier7(m.fans);
    if (!T.seen[al.id]) { T.seen[al.id] = 1; if (t[2] <= 2) T.finds.unshift({...slim(al), fans: m.fans, tier: t[1], at: Date.now()}); T.finds = T.finds.slice(0, 200); saveT(); }
    if (P.al && P.al.id === al.id) renderDeckMeta(m);
    if (view === "profile") renderProfile();
  }).catch(() => {});
}

/* ---------- pochettes ---------- */
const hex = c => /^#[0-9a-f]{6}$/i.test(c) ? c : "#52525b";
function art(d, al) {
  const c1 = hex(al.c1), c2 = hex(al.c2), p = (al.p || 0) % 6;
  d.style.background = `linear-gradient(135deg,${c1},${c2})`;
  const sh = ["<circle cx='70' cy='36' r='26' fill='rgba(0,0,0,.22)'/>", "<rect x='-10' y='60' width='120' height='16' fill='rgba(0,0,0,.2)' transform='rotate(-20 50 50)'/>",
    "<circle cx='50' cy='50' r='34' fill='none' stroke='rgba(0,0,0,.25)' stroke-width='6'/>", "<path d='M0 100 50 20 100 100z' fill='rgba(0,0,0,.2)'/>",
    "<rect x='14' y='14' width='72' height='72' fill='none' stroke='rgba(0,0,0,.28)' stroke-width='4'/>", "<circle cx='30' cy='70' r='34' fill='rgba(255,255,255,.2)'/>"][p];
  d.insertAdjacentHTML("afterbegin", `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${sh}</svg>`);
  d.appendChild(el("em", "", al.t));
}
function cov(al, big) {
  const d = el("div", "cov");
  if (al.cover) {
    const im = new Image(); im.alt = ""; im.decoding = "async"; im.referrerPolicy = "no-referrer";
    im.onerror = () => { im.remove(); art(d, al); };
    im.src = big ? al.cover.replace("400x400bb", "600x600bb") : al.cover; d.appendChild(im);
  } else art(d, al);
  return d;
}

/* ---------- utilitaires ---------- */
const mod = (a, n) => ((a % n) + n) % n;
const genreOf = id => AGENRES.find(g => g.id === id) || {name: id, hue: 200};
const tierLabel = t => (TIERS.find(x => x.id === t) || {one: ""}).one;
const shuffled = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ctxList = list => ({get: k => list[k] || null});
const key = s => norm(String(s)).replace(/\s+/g, "");
const ARTIST_BY = new Map(ARTISTS.map(a => [key(a.n), a]));
const sceneMemo = new Map();
const sceneOf = a => { if (!sceneMemo.has(a.n)) sceneMemo.set(a.n, SCENES.find(s => s.pick(a)) || null); return sceneMemo.get(a.n); };
const rar = t => { const s = el("span", "rar r" + t, tierLabel(t)); return s; };
const mixHex = (h1, h2, t) => { const a = parseInt(h1.slice(1), 16), b = parseInt(h2.slice(1), 16), m = s => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t); return "#" + [16, 8, 0].map(s => m(s).toString(16).padStart(2, "0")).join(""); };
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
function albumCard(al, list, k) {
  const b = el("button", "acard"); b.type = "button";
  b.append(cov(al), el("b", "", al.t), el("span", "", al.a));
  b.addEventListener("click", () => openAlbum(al, null, ctxList(list), k));
  return b;
}
function openDiag() {
  const root = el("div"), top = el("div", "sh-top"), x = svgBtn("ib", ICON.down, "Fermer"); x.addEventListener("click", closeSheet);
  top.append(el("span"), x); root.appendChild(top);
  const b = el("div", "sh-body"); b.append(el("h1", "", "Diagnostic"), el("p", "sub", "Teste la connexion aux catalogues depuis cet appareil."));
  const box = el("div", "notes"); box.appendChild(el("p", "", "Test en cours…")); b.appendChild(box);
  const lines = [["Réseau", navigator.onLine ? "en ligne" : "hors ligne", navigator.onLine]];
  probe().then(res => {
    box.textContent = "";
    lines.concat(res).forEach(([k, v, ok]) => { const p = el("p", "", (ok ? "✓ " : "✗ ") + k + " : " + v); if (!ok) p.style.color = "#fca5a5"; box.appendChild(p); });
    box.appendChild(el("p", "", "Si iTunes est en échec mais Deezer en succès, l'app utilise Deezer automatiquement."));
  });
  root.appendChild(b); openSheet(root);
}

/* ---------- THÈME CAMÉLÉON : toute l'interface prend les couleurs et la typo de la scène ---------- */
const appRoot = $("app");
function applyTheme(sc) {
  const s = appRoot.style, acc = sc && !sc.surprise ? (sc.acc || sc.pal.acc) : "#E5A93C";
  s.setProperty("--acc", acc); s.setProperty("--acc2", mixHex(acc, "#ffffff", .35)); s.setProperty("--accglow", hexA(acc, .35));
}

/* ---------- filtres « Precision Digging » ---------- */
const newF = () => ({scope: "artist", q: "", depth: 0, dec: new Set(), fmt: new Set(), mood: new Set()});
const fCount = f => (f.depth ? 1 : 0) + f.dec.size + f.fmt.size + f.mood.size;
const artistOk = (f, a) => (f.depth === 0 || (f.depth === 1 ? a.tier <= 2 : a.tier === 1)) && (!f.dec.size || a.dec.some(d => f.dec.has(d))) && (!f.mood.size || a.m.some(m => f.mood.has(m)));
const albumOkF = (f, al) => { if (f.fmt.size && !f.fmt.has(al.fmt || "album")) return false; if (f.dec.size && al.year && !f.dec.has(Math.floor(al.year / 10) * 10)) return false; return true; };
const unknownOk = f => f.depth < 2;       // un artiste hors catalogue passe sauf en mode « pépites seulement »
const DEPTH_TXT = ["Toute la scène : des icônes aux inconnus", "Hors méga-icônes : cultes et pépites", "Pépites seulement : les moins connus"];

function openDig(o) {
  const f = o.f, d = $("dig"); d.textContent = "";
  const grab = el("div", "grab"); d.appendChild(grab);
  const head = el("div", "dhead"), tt = el("div"), cnt = el("span", "mono", ""); tt.append(el("b", "fd", "Precision Digging"), cnt);
  const x = svgBtn("ib", ICON.down, "Fermer"); x.addEventListener("click", closeDig); head.append(tt, x); d.appendChild(head);
  const body = el("div", "dbody"); d.appendChild(body);
  const upd = () => { const n = o.count(); cnt.textContent = n + (n > 1 ? " artistes du catalogue" : " artiste du catalogue"); cnt.style.color = n ? "" : "#fca5a5"; if (o.live) o.live(); };
  if (o.showSearch) {
    const g = el("div", "fgroup"); g.appendChild(el("div", "mono", "Chercher"));
    const seg = el("div", "seg2"); [["artist", "Artiste"], ["album", "Album"], ["track", "Titre"]].forEach(([id, lb]) => {
      const b = el("button", f.scope === id ? "on" : "", lb); b.type = "button"; b.addEventListener("click", () => { f.scope = id; seg.querySelectorAll("button").forEach(z => z.classList.toggle("on", z === b)); }); seg.appendChild(b);
    });
    const inp = el("input", "qin"); inp.type = "search"; inp.placeholder = "Nom d'artiste, d'album ou de morceau…"; inp.value = f.q; inp.autocomplete = "off"; inp.enterKeyHint = "search";
    inp.addEventListener("input", () => { f.q = inp.value; }); inp.addEventListener("keydown", e => { if (e.key === "Enter") { inp.blur(); done(); } });
    g.append(seg, inp); body.appendChild(g);
  }
  const gp = el("div", "fgroup"); gp.appendChild(el("div", "mono", "Popularité"));
  const read = el("div", "pread", DEPTH_TXT[f.depth]); gp.appendChild(read);
  const rng = el("input", "prange"); rng.type = "range"; rng.min = 0; rng.max = 2; rng.step = 1; rng.value = f.depth; rng.setAttribute("aria-label", "Niveau de rareté");
  rng.addEventListener("input", () => { f.depth = +rng.value; read.textContent = DEPTH_TXT[f.depth]; upd(); });
  gp.appendChild(rng);
  const tk = el("div", "pticks"); ["Icônes", "Cultes", "Pépites"].forEach(t2 => tk.appendChild(el("span", "", t2))); gp.appendChild(tk);
  gp.appendChild(el("p", "pnote", "Rareté = classement éditorial par paliers. Les API gratuites ne fournissent pas de vrai nombre d'auditeurs."));
  body.appendChild(gp);
  const chipGroup = (label, opts, set) => {
    const g = el("div", "fgroup"); g.appendChild(el("div", "mono", label)); const cs = el("div", "fchips");
    opts.forEach(([val, txt]) => { const c = el("button", "chip" + (set.has(val) ? " on" : ""), txt); c.type = "button"; c.addEventListener("click", () => { if (set.has(val)) set.delete(val); else set.add(val); c.classList.toggle("on", set.has(val)); upd(); }); cs.appendChild(c); });
    g.appendChild(cs); body.appendChild(g);
  };
  chipGroup("Époque", [1950, 1960, 1970, 1980, 1990, 2000].map(y => [y, y + "s"]), f.dec);
  chipGroup("Format", FORMATS.map(z => [z.id, z.label]), f.fmt);
  chipGroup("Ambiance", MOODS.map(z => [z.id, z.label]), f.mood);
  const foot = el("div", "dfoot");
  const rs = el("button", "big ghost", "Réinitialiser"); rs.type = "button"; rs.addEventListener("click", () => { const sc2 = f.scope, q2 = f.q; Object.assign(f, newF(), {scope: sc2, q: q2}); openDig(o); });
  const ok = el("button", "big", "Voir les résultats"); ok.type = "button"; ok.addEventListener("click", done);
  foot.append(rs, ok); d.appendChild(foot);
  function done() { closeDig(); o.apply(); }
  upd(); $("digscrim").classList.add("on"); d.classList.add("on");
}
function closeDig() { $("dig").classList.remove("on"); $("digscrim").classList.remove("on"); }
$("digscrim").addEventListener("click", () => { closeDig(); if (DIG_APPLY) DIG_APPLY(); });
let DIG_APPLY = null;
function dig(o) { DIG_APPLY = o.apply; openDig(o); }

/* ---------- CATALOGUE : genres du monde, reliés aux 31 scènes éditoriales ---------- */
let G = null;
SCENES.forEach(sc => { sc.n = ARTISTS.filter(a => sc.pick(a)).length; });
const SC_BY = new Map(SCENES.map(s => [s.id, s]));
const cnum = {};
GENRES.forEach(g => {
  const sc = SC_BY.get(g.id); cnum[g.c] = (cnum[g.c] || 0) + 1;
  g.scene = sc || null; g.cat = sc ? sc.cat : (g.c === "UK" ? "GB" : g.c) + "-" + String(cnum[g.c]).padStart(2, "0") + (g.generic ? "L" : "");
  if (sc) { g.acc = sc.pal.acc; g.n = sc.n; } else g.n = g.artists.length;
});
const GEN_BY = new Map(GENRES.map(g => [g.id, g]));
const DOC = GENRES.filter(g => !g.generic);
const cname = c => (countryByCode(c) || {name: COUNTRY[c] || c}).name;
const GENRE_OF_ARTIST = new Map(); DOC.forEach(g => g.artists.forEach(n => { if (!GENRE_OF_ARTIST.has(key(n))) GENRE_OF_ARTIST.set(key(n), g); }));
const FAM_MOTIF = {jazz: "brass", soul: "sunburst", hiphop: "halftone", rock: "target", electro: "laser", pop: "pop", latin: "palm", afro: "wax", roots: "waves", art: "opart"};
const pseudo = new Map();
function genreScene(g) {
  if (g.scene) { g.scene.photo = g.photo; g.scene.genre = g; return g.scene; }
  if (pseudo.has(g.id)) return pseudo.get(g.id);
  const names = new Set(g.artists.map(key));
  const extra = g.artists.filter(n => !ARTIST_BY.has(key(n))).map(n => ({n, ja: null, g: g.id, dec: [], c: g.c, tier: 2, m: []}));
  const sc = {id: g.id, genre: g, catalog: true, name: g.generic ? "Scène locale · " + cname(g.c) : g.name, sub: "", place: g.city, c: g.c, ll: g.ll, years: g.years, kw: g.name.toUpperCase(), motif: FAM_MOTIF[g.fam] || "pop", fam: g.fam, word: g.name.split(/[\s'’&\/·]/)[0], cat: g.cat, blurb: g.origin,
    pal: {bg: "#0B0B0D", bg2: "#18181b", txt: "#F2EFE8", mut: "#8e8a82", acc: g.acc, acc2: mixHex(g.acc, "#ffffff", .35), onacc: "#0B0B0D", light: false},
    font: SURPRISE.font, glow: "", photo: g.photo, extra, pick: a => names.has(key(a.n)), wall: g.artists.map(n => [n, null]), searchTerm: g.generic ? cname(g.c) + " musique" : null};
  pseudo.set(g.id, sc); return sc;
}
function renderHome() {
  const v = $("v-home"); v.textContent = "";
  const host = el("div", "mapwrap"); v.appendChild(host);
  const hud = el("div", "maphud");
  const tl = el("div", "mtitle"); const h1 = el("h1", "brand"); h1.appendChild(phono()); tl.append(h1, el("div", "mono brandtag", "Analog archive · 33 RPM"), el("div", "mcount", DOC.length + " genres · " + COUNTRIES.length + " pays")); hud.appendChild(tl);
  const dg = el("button", "mono diag", "Diag."); dg.type = "button"; dg.addEventListener("click", openDiag); hud.appendChild(dg);
  host.appendChild(hud);
  const chip = el("div", "fchip"); chip.id = "fchip"; host.appendChild(chip);
  const zc = el("div", "zctl"), zp = el("button", "glass", "+"), zm = el("button", "glass", "−"); zp.type = zm.type = "button"; zp.setAttribute("aria-label", "Zoomer"); zm.setAttribute("aria-label", "Dézoomer");
  zp.addEventListener("click", () => G && G.zoomBy(1.7)); zm.addEventListener("click", () => G && G.zoomBy(1 / 1.7)); zc.append(zp, zm); host.appendChild(zc);
  const row = el("div", "crow2"); row.id = "ctry";
  REGIONS.forEach(r => { const b = el("button", "glass cc", ""); b.type = "button"; b.dataset.r = r; b.append(el("b", "", r), el("i", "", String(DOC.filter(g => g.region === r).length))); b.addEventListener("click", () => G && G.region(r)); row.appendChild(b); });
  host.appendChild(row);
  const ret = el("div", "reticle"); ret.id = "reticle"; ret.innerHTML = '<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="24" fill="none" stroke="currentColor" stroke-width="1"/><circle cx="40" cy="40" r="30" fill="none" stroke="currentColor" stroke-width=".5" stroke-dasharray="1 5.2" opacity=".7"/><path d="M40 4v8M40 68v8M4 40h8M68 40h8" stroke="currentColor" stroke-width="1"/><circle cx="40" cy="40" r="1.2" fill="currentColor"/></svg>'; host.appendChild(ret);
  const aim = el("aside", "aimp"); aim.id = "aimp"; host.appendChild(aim);
  host.addEventListener("pointerdown", () => ensureAudio(), {once: true});
  const gh = el("div", "gholder"); host.insertBefore(gh, host.firstChild);
  G = createGlobe(gh, GENRES, {
    onPick: (g, x, y) => openGenre(g, x, y),
    onAim: g => aimAt(g),
    onFocus: (code, r) => {
      const c = $("fchip"); c.textContent = ""; c.classList.toggle("on", !!code);
      document.querySelectorAll("#ctry .cc").forEach(b => b.classList.toggle("on", b.dataset.r === r));
      if (code) { const n = DOC.filter(g => g.c === code).length, t = el("span", "", cname(code) + (n ? " · " + n + " genre" + (n > 1 ? "s" : "") : "")), x = svgBtn("", ICON.x, "Revenir au monde"); x.addEventListener("click", () => G.reset()); c.append(t, x); }
    }
  });
}

/* ---------- VISEUR : un genre dans l'anneau central → encart + aperçu sonore ---------- */
const AIM = {g: null, timer: 0, tok: 0};
function stopAim() { clearTimeout(AIM.timer); AIM.tok++; audP.pause(); const s = $("aimstat"); if (s) s.textContent = ""; }
function aimAt(g) {
  const box = $("aimp"), ret = $("reticle"); if (!box) return;
  AIM.g = g; stopAim(); ret.classList.toggle("lock", !!g);
  if (!g) { box.classList.remove("on"); return; }
  box.style.setProperty("--a", g.acc); box.textContent = "";
  const c = countryByCode(g.c);
  box.append(el("span", "mono", (c ? c.name : g.c) + (g.years && g.years !== "—" ? " · " + g.years : "")), el("b", "", g.generic ? "Scène locale" : g.name), el("p", "", g.origin));
  const st = el("span", "aimstat"); st.id = "aimstat"; box.appendChild(st);
  const go2 = el("button", "amber", "Ouvrir"); go2.type = "button"; go2.addEventListener("click", ev => openGenre(g, ev.clientX, ev.clientY)); box.appendChild(go2);
  box.classList.add("on");
  if (P.playing) { st.textContent = "Platine en lecture"; return; }
  const tok = AIM.tok;
  AIM.timer = setTimeout(() => {
    st.textContent = "♪ Recherche d'un extrait…";
    genrePreview(g.scene ? ARTISTS.filter(g.scene.pick).sort((x, y) => y.tier - x.tier).map(x => x.n) : g.artists, g.generic ? cname(g.c) + " musique" : g.name).then(al => {
      if (tok !== AIM.tok || AIM.g !== g || P.playing || view !== "home" || $("genre") || W.open) return;
      if (!al) { st.textContent = "Pas d'extrait trouvé"; return; }
      audP.src = al.preview; audP.currentTime = 0; const p = audP.play();
      st.textContent = "♪ " + al.a + " — " + al.t;
      if (p) p.catch(() => { st.textContent = "Touche la carte pour activer le son"; });
    });
  }, 650);
}

/* ---------- ART : photo duotone (même traitement pour tous les genres) + repli illustré ---------- */
function genreArt(g, cls, w) {
  const d = el("div", "gart " + (cls || "")); d.style.setProperty("--a", g.acc);
  const fb = el("div", "gfb"); fb.append(el("b", "", g.generic ? cname(g.c) : g.name)); d.appendChild(fb);
  const u = photoUrl(g.photo, w || 640);
  if (u) { const im = new Image(); im.alt = ""; im.decoding = "async"; im.loading = "lazy"; im.referrerPolicy = "no-referrer"; im.onload = () => d.classList.add("ok"); im.onerror = () => im.remove(); im.src = u; d.appendChild(im); }
  d.appendChild(el("i", "tint")); return d;
}

/* ---------- PAGE ÉDITORIALE D'UN GENRE (gabarit unique pour tous) ---------- */
function openGenre(g, ox, oy) {
  if (typeof g === "string") g = GEN_BY.get(g); if (!g) return; stopAim();
  const old = $("genre"); if (old) old.remove();
  const p = el("section", "gpage"); p.id = "genre"; p.dataset.g = g.id; p.style.setProperty("--a", g.acc); appRoot.insertBefore(p, $("mini"));
  applyTheme(g);
  const hero = el("header", "gp-hero"); hero.appendChild(genreArt(g, "hero", 1200));
  const top = el("div", "gp-top"), back = svgBtn("ib glass", ICON.left, "Retour"); back.addEventListener("click", closeGenre);
  top.append(back, el("span", "mono", g.cat)); hero.appendChild(top);
  const tt = el("div", "gp-title"); tt.append(el("span", "mono", cname(g.c) + " · " + g.city + (g.years && g.years !== "—" ? " · " + g.years : "")), el("h1", "", g.generic ? "Scène locale" : g.name));
  hero.appendChild(tt); hero.appendChild(el("div", "vu")); p.appendChild(hero);
  const body = el("div", "gp-body");
  body.appendChild(el("p", "gp-origin", g.origin));
  const row = (k, node) => { const r = el("div", "gp-row"); r.append(el("span", "mono", k), node); body.appendChild(r); };
  const dna = el("div", "chips3"); g.dna.forEach(t => dna.appendChild(el("span", "", t))); row("ADN", dna);
  if (g.artists.length) {
    const ar = el("div", "chips3 link"); g.artists.forEach(n => { const b = el("button", "", n); b.type = "button"; b.addEventListener("click", () => openArtistPage(ARTIST_BY.get(key(n)) || {n, ja: null, g: g.id, dec: [], c: g.c, tier: 2, m: []})); ar.appendChild(b); }); row("Fondateurs", ar);
  }
  const acts = el("div", "gp-acts"), wall = el("button", "chrome", "Mur de vinyles"), crate = el("button", "amber", "Bac sans fin"); wall.type = crate.type = "button";
  wall.addEventListener("click", ev => openScene(genreScene(g), ev.clientX, ev.clientY, "wall")); crate.addEventListener("click", ev => openScene(genreScene(g), ev.clientX, ev.clientY, "crate"));
  if (!g.artists.length && !g.scene) wall.hidden = true;
  acts.append(wall, crate); body.appendChild(acts);
  setTimeout(() => prefetchWall(g), 350);
  const sib = GENRES.filter(x => x.c === g.c && x.id !== g.id && !x.generic);
  if (sib.length) { const h = el("div", "mono gp-sibh", "Même pays"); const r = el("div", "gp-sib"); sib.forEach(x => { const b = el("button", ""); b.type = "button"; b.style.setProperty("--a", x.acc); b.append(el("i"), document.createTextNode(x.name)); b.addEventListener("click", () => openGenre(x)); r.appendChild(b); }); body.append(h, r); }
  body.appendChild(el("p", "credit", "Photo d'illustration · Unsplash"));
  p.appendChild(body);
  const x = ox == null ? innerWidth / 2 : ox, y = oy == null ? innerHeight / 2 : oy;
  p.style.clipPath = `circle(0px at ${x}px ${y}px)`;
  requestAnimationFrame(() => requestAnimationFrame(() => { p.style.clipPath = `circle(${Math.hypot(innerWidth, innerHeight) + 40}px at ${x}px ${y}px)`; }));
  if (G) G.stop();
}
function prefetchWall(g) {
  const sc = genreScene(g); (sc.wall || []).slice(0, 9).forEach(([artist, title]) => { const a = ARTIST_BY.get(key(artist)) || {n: artist, ja: null, g: sc.id, dec: [], c: sc.c, tier: 3, m: []}; findAlbum(a, title).then(al => { if (al && al.cover) { const im = new Image(); im.src = al.cover; } }).catch(() => {}); });
}
function closeGenre() { const p = $("genre"); if (!p) return; p.id = ""; p.style.clipPath = `circle(0px at 50% 90%)`; setTimeout(() => p.remove(), 480); if (!W.open) { applyTheme(null); if (view === "home" && G) G.start(); } }

/* ---------- LE MONDE D'UNE SCÈNE ---------- */
const W = {open: false, el: null, tok: 0};
const S = {started: false, sc: null, f: newF(), list: [], cursor: 0, pool: [], i: 0, tok: 0, done: false, ids: new Set(), mode: "wall", wall: []};
const ready = () => S.pool.length > 0;
const poolAl = k => S.pool.length ? S.pool[mod(S.i + k, S.pool.length)] : null;
const ctxCrate = () => ({get: k => S.pool.length ? S.pool[mod(k, S.pool.length)] : null, infinite: true});
const sceneArtists = () => ARTISTS.filter(S.sc.pick).concat(S.sc.extra || []);
const poolArtists = () => sceneArtists().filter(a => artistOk(S.f, a));

function openScene(sc, ox, oy, mode) {
  stopAim();
  W.mode = mode;
  if (!W.open) {
    const w = el("section", "world"); w.id = "world"; appRoot.insertBefore(w, $("mini")); W.el = w; W.open = true; if (G) G.stop();
    const x = ox == null ? innerWidth / 2 : ox, y = oy == null ? innerHeight / 2 : oy;
    w.style.clipPath = `circle(0px at ${x}px ${y}px)`; w.style.setProperty("--ox", x + "px"); w.style.setProperty("--oy", y + "px");
    renderWorld(sc);
    requestAnimationFrame(() => requestAnimationFrame(() => { w.style.clipPath = `circle(${Math.hypot(innerWidth, innerHeight) + 40}px at ${x}px ${y}px)`; }));
  } else {
    const w = W.el; w.classList.add("swap"); setTimeout(() => { renderWorld(sc); w.classList.remove("swap"); }, 190);
  }
}
function closeWorld(anim) {
  if (!W.open) return; W.open = false; S.tok++; W.tok++; closeDig();
  const w = W.el; W.el = null; const gp = $("genre"); applyTheme(gp ? GEN_BY.get(gp.dataset.g) : null);
  if (anim) { w.style.clipPath = `circle(0px at ${innerWidth / 2}px ${innerHeight - 40}px)`; setTimeout(() => w.remove(), 560); } else w.remove();
  if (view === "home" && G && !gp) G.start();
}
function renderWorld(sc) {
  const w = W.el; w.textContent = ""; w.dataset.sc = sc.id; applyTheme(sc);
  noteScene(sc); S.sc = sc; S.f = newF(); S.mode = sc.surprise || sc.moody ? (W.mode || "crate") : (W.mode || "wall"); W.mode = null; S.tok++; W.tok++; S.pool = []; S.ids = new Set(); S.i = 0; S.cursor = 0; S.done = false; S.wall = [];
  const gg = sc.genre || (sc.surprise ? null : GEN_BY.get(sc.id));
  const atm = el("div", "w-atm"); if (gg) atm.appendChild(genreArt(gg, "full", 900)); else { const art = el("div", "w-art"); art.innerHTML = poster(sc); atm.appendChild(art); } w.appendChild(atm);
  const head = el("header", "w-head");
  const top = el("div", "w-top"), back = svgBtn("ib glass", ICON.left, "Retour à la carte"); back.addEventListener("click", () => closeWorld(true));
  const kick = el("div", "w-kick mono", (sc.cat ? sc.cat + " · " : "") + sc.place); top.append(back, kick);
  head.appendChild(top);
  head.append(el("h1", "w-title", sc.name)); w.appendChild(head);
  const seg = el("div", "w-seg"); seg.id = "wseg";
  [["wall", "Le Mur"], ["crate", "Le Bac"], ["results", "Résultats"]].forEach(([id, lb]) => { const b = el("button", "", lb); b.type = "button"; b.dataset.m = id; b.addEventListener("click", () => setMode(id)); if (id === "results" || (id === "wall" && sc.surprise)) b.hidden = true; seg.appendChild(b); });
  const fb = el("button", "glass fbtn"); fb.type = "button"; fb.id = "fbtn"; fb.addEventListener("click", () => dig({f: S.f, showSearch: true, count: () => poolArtists().filter(a => !S.f.q.trim() || S.f.scope !== "artist" || norm(a.n).includes(norm(S.f.q).trim())).length, apply: applyDig}));
  seg.appendChild(fb); w.appendChild(seg);
  const stage = el("div", "w-stage");
  const wb = el("div", "box"); wb.id = "wallBox"; const cb = el("div", "box"); cb.id = "crateBox"; const rb = el("div", "box"); rb.id = "resBox"; stage.append(wb, cb, rb); w.appendChild(stage);
  buildWall(); buildCrate(); setMode(S.mode); refreshFbtn();
}
function refreshFbtn() {
  const fb = $("fbtn"); if (!fb) return; const n = fCount(S.f) + (S.f.q.trim() ? 1 : 0); fb.textContent = ""; fb.append(el("span", "", "Affiner")); if (n) fb.append(el("i", "", String(n))); fb.classList.toggle("hot", n > 0);
}
function setMode(m) {
  S.mode = m;
  document.querySelectorAll("#wseg button[data-m]").forEach(b => b.classList.toggle("on", b.dataset.m === m));
  ["wall", "crate", "res"].forEach(id => { const b = $(id === "res" ? "resBox" : id + "Box"); if (b) b.classList.toggle("on", (id === "res" ? "results" : id) === m); });
  if (m === "crate") { if (ready()) { buildStack(); updateCinfo(); } startCrate(); }
}
function applyDig() {
  refreshFbtn(); const rb = document.querySelector('#wseg button[data-m="results"]'), q = S.f.q.trim();
  if (rb) rb.hidden = !q;
  restartCrate();
  if (q) { setMode("results"); runResults($("resBox"), S.f, S.sc); }
  else if (S.mode === "results") setMode("crate");
}

/* --- Le Mur : les albums essentiels de la scène --- */
const title0 = sc => sc.catalog ? "Un disque par fondateur" : "Les essentiels";
function buildWall() {
  const box = $("wallBox"), sc = S.sc, tok = W.tok; box.textContent = "";
  if (sc.surprise) return;
  const info = el("div", "wallhead"); info.append(el("span", "mono", title0(sc)), el("span", "mono", sc.wall.length + " disques"));
  box.appendChild(info);
  const rows = [0, 1, 2].map(() => { const r2 = el("div", "shelf"); box.appendChild(r2); return r2; });
  S.wall = new Array(sc.wall.length).fill(null);
  sc.wall.forEach(([artist, title], i) => {
    const t = el("button", "wtile"); t.type = "button";
    const ph = el("div", "cov ph qph"); ph.style.setProperty("--a", sc.pal.acc); ph.style.setProperty("--d", (i * 37 % 60) + "deg"); ph.appendChild(el("em", "", title || artist));
    const txt = el("div", "wt"); txt.append(el("span", "mono", "№ " + String(i + 1).padStart(2, "0")), el("b", "", title || artist), el("span", "", title ? artist : ""));
    t.append(ph, txt); rows[Math.floor(i / 3)].appendChild(t);
    const a = ARTIST_BY.get(key(artist)) || {n: artist, ja: null, g: sc.id, dec: [], c: sc.c, tier: 3, m: []};
    t.addEventListener("click", () => { const al = S.wall[i]; if (al) openAlbum(al, null, ctxList(S.wall), i); else openArtistPage(a); });
    findAlbum(a, title).then(al => {
      if (tok !== W.tok || !al) return; S.wall[i] = al; ph.replaceWith(cov(al)); const yr = txt.firstChild; if (al.year) yr.textContent += " · " + al.year; if (!title) { txt.children[1].textContent = al.t; txt.children[2].textContent = artist; }
    }).catch(() => { /* la tuile garde son illustration */ });
  });
  const pa = el("button", "big wplay"); pa.type = "button"; pa.innerHTML = ICON.play + "<span>Écouter le mur</span>";
  pa.addEventListener("click", () => { const k = S.wall.findIndex(Boolean); if (k < 0) { toast("Les disques chargent encore…"); return; } playFrom(S.wall[k], null, ctxList(S.wall), k); });
  box.appendChild(pa);
  /* … puis le mur continue sans fin : artistes de la scène, puis artistes similaires */
  const mh = el("div", "wallhead"); mh.append(el("span", "mono", "Dans le même bac"), el("span", "mono", "")); mh.id = "morecount"; box.appendChild(mh);
  const mg = el("div", "grid wmore"); mg.id = "wmore"; box.appendChild(mg);
  const sent = el("div", "sentinel"); sent.appendChild(el("i")); box.appendChild(sent);
  W.more = []; W.wd = makeDig(shuffled(sceneArtists()), sc); (sc.wall || []).forEach(([ar, t]) => { if (t) W.wd.keys.add(norm(ar + "|" + t)); });
  W.busy = false;
  const more = async () => {
    if (W.busy || tok !== W.tok) return; W.busy = true;
    const got = await digMore(W.wd, 9); if (tok !== W.tok) return; W.busy = false;
    if (!got.length) { sent.classList.add("end"); sent.textContent = W.more.length ? "Fin du bac" : ""; return; }
    got.forEach(al => { W.more.push(al); mg.appendChild(albumCard(al, W.more, W.more.length - 1)); });
    mh.lastChild.textContent = W.more.length + " disques";
    if (sent.getBoundingClientRect().top < innerHeight + 400) more();
  };
  if (W.io) W.io.disconnect();
  W.io = new IntersectionObserver(en => { if (en.some(e => e.isIntersecting)) more(); }, {rootMargin: "500px"}); W.io.observe(sent);
}

/* --- Moteur de découverte sans fin : on pioche dans la scène, puis chez les artistes similaires (Deezer) --- */
function makeDig(list, sc) { return {list: list.slice(), names: new Set(list.map(x => key(x.n))), cursor: 0, relFrom: 0, ids: new Set(), keys: new Set(), sc, empty: 0}; }
async function growDig(D) {
  const seeds = D.list.slice(D.relFrom, D.relFrom + 4).filter(x => !x.search); D.relFrom += 4;
  if (!seeds.length) return false;
  const rel = await Promise.all(seeds.map(x => dzRelated(x.n).catch(() => [])));
  let n = 0; rel.flat().forEach(nm => { const k = key(nm); if (D.names.has(k)) return; D.names.add(k); n++; D.list.push(ARTIST_BY.get(k) || {n: nm, ja: null, g: D.sc && D.sc.id, dec: [], c: D.sc ? D.sc.c : "", tier: 2, m: [], rel: true}); });
  return n > 0 || D.relFrom < D.list.length;
}
async function digMore(D, want, filt) {
  const got = []; let guard = 0;
  while (got.length < want && guard++ < 8) {
    if (D.cursor >= D.list.length - 3) await growDig(D);
    const batch = D.list.slice(D.cursor, D.cursor + 3); D.cursor += batch.length;
    if (!batch.length) break;
    const res = await Promise.all(batch.map(x => (x.search ? (itunesDown() ? searchAlbumsDz(x.n) : searchAlbums(x.n)) : loadArtist(x, -2)).catch(() => [])));
    res.forEach((albums, k) => {
      shuffled(albums || []).filter(al => al && al.preview && !D.ids.has(al.id) && !D.keys.has(norm(al.a + "|" + al.t)) && (!filt || filt(al))).slice(0, 4).forEach(al => {
        D.ids.add(al.id); D.keys.add(norm(al.a + "|" + al.t)); got.push({...al, x: {c: batch[k].c, tier: batch[k].rel ? null : batch[k].tier, ar: batch[k].n}});
      });
    });
  }
  return got;
}

/* --- Le Bac : feuilletage vertical à inertie, comme un vrai bac de disquaire ---
   Glisser vers le bas (doigt, souris ou molette) tire le disque suivant vers soi ; toucher la pochette du devant = écouter ;
   glisser une pochette vers la gauche = l'écarter. Le bac se remplit sans fin. */
function buildCrate() {
  const box = $("crateBox"); box.textContent = "";
  const bin = el("div", "bin"); bin.id = "bin"; box.appendChild(bin);
  const info = el("div", "cinfo"); info.id = "cinfo"; box.appendChild(info);
  const row = el("div", "crow");
  const sk = svgBtn("rb", ICON.x, "Écarter ce disque"); sk.addEventListener("click", () => dismissRec(S.i));
  const pl = el("button", "big"); pl.type = "button"; pl.innerHTML = ICON.play + "<span>Écouter</span>";
  pl.addEventListener("click", () => { if (!ready()) return; playFrom(poolAl(0), null, ctxCrate(), S.i); });
  row.append(sk, pl, heartBtn("rb heart", () => poolAl(0))); box.appendChild(row);
  const foot = el("div", "afoot"), pc = el("span", "", ""); pc.id = "pcount"; foot.append(pc, el("span", "", "Glisse vers le bas pour feuilleter")); box.appendChild(foot);
  initBin(bin); restartCrate(true);
}
function startCrate() { if (S.started) return; S.started = true; crateMore(); }
function restartCrate(first) {
  S.tok++; S.pool = []; S.i = 0; S.done = false; S.started = false; S.loading = false;
  let list = shuffled(poolArtists());
  if (!list.length && S.sc && S.sc.searchTerm) list = [{n: S.sc.searchTerm, search: true, ja: null, c: S.sc.c, tier: 3, dec: [], m: []}];
  S.dig = makeDig(list, S.sc);
  renderBin(); updateCinfo();
  if (S.mode === "crate") startCrate();
}
async function crateMore() {
  if (S.loading || S.done) return; S.loading = true; const tok = S.tok;
  const got = await digMore(S.dig, 10, al => albumOkF(S.f, al));
  if (tok !== S.tok) return; S.loading = false;
  if (!got.length) { S.dig.empty++; if (S.dig.empty > 1) { S.done = true; updateCinfo(); } else crateMore(); return; }
  const from = S.pool.length; S.pool.push(...got); appendBin(from);
  if (!from) { updateCinfo(); syncHearts(); requestAnimationFrame(layoutBin); }
  const c = $("pcount"); if (c) c.textContent = S.pool.length + " disques dans le bac";
}
function recEl(al, i) { const r = el("div", "rec"); r.dataset.i = i; r.appendChild(cov(al, true)); return r; }
function renderBin() {
  const b = $("bin"); if (!b) return; b.textContent = "";
  b.append(el("div", "binpad"));
  if (!ready()) { const r = el("div", "rec skel"); r.appendChild(el("div", "cov")); b.appendChild(r); }
  else S.pool.forEach((al, i) => b.appendChild(recEl(al, i)));
  b.append(el("div", "binpad"));
}
function appendBin(from) {
  const b = $("bin"); if (!b) return; const sk = b.querySelector(".skel"); if (sk) sk.remove();
  const end = b.lastElementChild; for (let i = from; i < S.pool.length; i++) b.insertBefore(recEl(S.pool[i], i), end);
}
let binRaf = 0;
function layoutBin() {
  binRaf = 0; const b = $("bin"); if (!b) return;
  const br = b.getBoundingClientRect(), mid = br.top + br.height / 2; let best = -1, bd = 1e9;
  b.querySelectorAll(".rec").forEach(r => {
    const rr = r.getBoundingClientRect(), step = rr.height * .3, d = (rr.top + rr.height / 2 - mid) / step, ad = Math.abs(d);
    if (ad > 9) { r.style.visibility = "hidden"; return; } r.style.visibility = "";
    /* d < 0 : disques suivants, debout derrière ; d > 0 : disques déjà feuilletés, couchés vers soi */
    const rx = d < 0 ? Math.max(-52, d * 16) : Math.min(68, d * 26), ty = d < 0 ? d * 6 : d * 4, s = 1 - Math.min(ad, 6) * .035;
    r.style.transform = `translateY(${ty}px) rotateX(${rx}deg) scale(${s})`;
    r.style.opacity = String(d > 0 ? Math.max(0, 1 - d * .45) : Math.max(.25, 1 - ad * .1));
    r.style.zIndex = String(500 - Math.round(ad * 10));
    r.style.filter = ad > .5 ? `brightness(${Math.max(.45, 1 - ad * .09)})` : "";
    if (ad < bd && r.dataset.i) { bd = ad; best = +r.dataset.i; }
  });
  if (best >= 0 && best !== S.i) { S.i = best; updateCinfo(); syncHearts(); }
  if (ready() && S.i > S.pool.length - 7) crateMore();
}
function initBin(b) {
  b.addEventListener("scroll", () => { if (!binRaf) binRaf = requestAnimationFrame(layoutBin); }, {passive: true});
  /* molette : vers le bas = disque suivant */
  b.addEventListener("wheel", e => { e.preventDefault(); b.scrollBy({top: -e.deltaY, behavior: "auto"}); }, {passive: false});
  let sx = 0, sy = 0, st = 0, down = false, mode = "", rec = null, mouse = false, t0 = 0;
  b.addEventListener("pointerdown", e => { down = true; mouse = e.pointerType === "mouse"; sx = e.clientX; sy = e.clientY; st = b.scrollTop; mode = ""; t0 = Date.now(); rec = e.target.closest(".rec"); if (mouse) try { b.setPointerCapture(e.pointerId); } catch (x) { /* */ } });
  b.addEventListener("pointermove", e => {
    if (!down) return; const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!mode && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) mode = Math.abs(dx) > Math.abs(dy) * 1.3 && rec && +rec.dataset.i === S.i ? "x" : "y";
    if (mode === "x" && rec) { rec.style.transform = `translateX(${Math.min(0, dx)}px) rotate(${Math.min(0, dx) / 30}deg)`; rec.style.opacity = String(Math.max(.2, 1 + dx / 300)); }
    else if (mode === "y" && mouse) b.scrollTop = st - dy;
  });
  const end = e => {
    if (!down) return; down = false; const dx = e.clientX - sx, dy = e.clientY - sy;
    if (mode === "x" && rec) { if (dx < -80) dismissRec(+rec.dataset.i); else layoutBin(); return; }
    if (!mode && Date.now() - t0 < 450 && rec && rec.dataset.i) {
      const i = +rec.dataset.i;
      if (i === S.i) { rec.classList.add("pick"); setTimeout(() => rec.classList.remove("pick"), 400); playFrom(S.pool[i], null, ctxCrate(), i); }
      else rec.scrollIntoView({block: "center", behavior: "smooth"});
    }
    if (Math.abs(dy) < 2 && Math.abs(dx) < 2) return;
  };
  b.addEventListener("pointerup", end); b.addEventListener("pointercancel", () => { down = false; if (mode === "x") layoutBin(); });
}
function dismissRec(i) {
  if (!ready()) return; const b = $("bin"), r = b && b.querySelector(`.rec[data-i="${i}"]`);
  const kill = () => { S.pool.splice(i, 1); b.querySelectorAll(".rec").forEach(x => { const j = +x.dataset.i; if (j > i) x.dataset.i = j - 1; }); if (r) r.remove(); if (S.i >= S.pool.length) S.i = Math.max(0, S.pool.length - 1); layoutBin(); updateCinfo(); syncHearts(); };
  if (r) { r.style.transition = "transform .35s var(--ease), opacity .3s"; r.style.transform = "translateX(-120%) rotate(-8deg)"; r.style.opacity = "0"; setTimeout(kill, 300); } else kill();
}
const buildStack = () => renderBin();
function updateCinfo() {
  const i = $("cinfo"); if (!i) return; i.textContent = "";
  if (!ready()) {
    if (S.done) i.append(el("h2", "fd", "Aucun disque ne correspond"), el("p", "", "Assouplis les filtres pour remplir le bac."));
    else i.append(el("h2", "fd", "Je sors le bac…"), el("p", "", "Quelques secondes"));
    return;
  }
  const al = poolAl(0), x = al.x || {}, meta = el("div", "cmeta");
  if (x.tier) meta.appendChild(rar(x.tier)); if (al.year) meta.appendChild(el("span", "mono", String(al.year))); if (x.c && COUNTRY[x.c]) meta.appendChild(el("span", "mono", COUNTRY[x.c]));
  i.append(el("h2", "fd", al.t), el("p", "", al.a), meta);
}

/* ---------- RÉSULTATS (artiste · album · titre), dans une scène ou partout ---------- */
let resTok = 0;
async function runResults(out, f, sc) {
  const tok = ++resTok, q = f.q.trim(), nq = norm(q).trim(); out.textContent = "";
  const head = (t, n) => { const h = el("div", "sechead"); h.append(el("h2", "fd", t)); if (n != null) h.appendChild(el("span", "mono", String(n))); out.appendChild(h); };
  const tierOf = name => { const a = ARTIST_BY.get(key(name)); return a ? a.tier : null; };
  const pass = al => { const a = ARTIST_BY.get(key(al.a)); if (a) return artistOk(f, a); return unknownOk(f); };
  if (f.scope === "artist") {
    let list = ARTISTS.filter(a => (!sc || sc.pick(a)) && artistOk(f, a) && (!nq || norm(a.n).includes(nq) || (a.ja && a.ja.includes(q))));
    list.sort((x, y) => y.tier - x.tier || x.n.localeCompare(y.n));
    if (!list.length) { out.appendChild(el("div", "empty", "Aucun artiste ne correspond.\nAssouplis un filtre.")); out.lastChild.style.whiteSpace = "pre-line"; return; }
    head("Artistes", list.length);
    list.slice(0, 60).forEach(a => {
      const b = el("button", "lrow"); b.type = "button"; const s2 = sceneOf(a);
      const c = el("div", "cov mini-art"); if (s2) c.innerHTML = poster(s2); else c.style.background = "var(--card2)";
      const d = el("div"); d.append(el("b", "", a.n), el("span", "", (s2 ? s2.name + " · " : "") + (COUNTRY[a.c] || a.c)));
      const r2 = rar(a.tier); b.append(c, d, r2); b.addEventListener("click", () => openArtistPage(a)); out.appendChild(b);
    });
    return;
  }
  if (nq.length < 2) { out.appendChild(el("div", "empty", "Écris au moins 2 lettres pour chercher un " + (f.scope === "album" ? "album." : "morceau."))); return; }
  const hold = el("div", "empty", "Recherche…"); out.appendChild(hold);
  try {
    let list;
    if (f.scope === "track") list = await searchTracks(q);
    else { try { list = itunesDown() ? await searchAlbumsDz(q) : await searchAlbums(q); } catch (e1) { list = await searchAlbumsDz(q); } }
    if (tok !== resTok) return; hold.remove();
    list = list.filter(al => albumOkF(f, al) && pass(al));
    if (!list.length) { out.appendChild(el("div", "empty", "Rien ne correspond avec ces filtres.")); return; }
    const inSc = al => { const a = ARTIST_BY.get(key(al.a)); return !!(sc && a && sc.pick(a)); };
    const mine = sc ? list.filter(inSc) : list, other = sc ? list.filter(al => !inSc(al)) : [];
    const draw = (items, title) => {
      if (!items.length) return; head(title, items.length);
      if (f.scope === "track") items.forEach((al, k) => {
        const b = el("button", "lrow"); b.type = "button"; const d = el("div"); d.append(el("b", "", al.t), el("span", "", al.a + (al.sub ? " · " + al.sub : "")));
        const t2 = tierOf(al.a); const ic = el("div", "ic"); ic.innerHTML = ICON.play; b.append(cov(al), d, t2 ? rar(t2) : ic);
        b.addEventListener("click", () => playFrom(al, null, ctxList(items), k)); out.appendChild(b);
      });
      else { const g = el("div", "grid"); items.forEach((al, k) => g.appendChild(albumCard(al, items, k))); out.appendChild(g); }
    };
    if (sc) { draw(mine, "Dans cette scène"); draw(other, "Ailleurs dans le monde"); } else draw(list, f.scope === "track" ? "Morceaux" : "Albums");
  } catch (e) { if (tok === resTok) hold.textContent = "Recherche indisponible pour l'instant."; }
}

/* ---------- BACS & GENRES : bac surprise, recherche de précision, murs de genres ---------- */
const EX = newF(); let exTimer = 0;
let BR = "";
/* Ambiances transversales (à la Epidemic Sound) : humeurs notées sur chaque artiste, croisées avec les scènes ; le bac s'étend ensuite aux artistes similaires */
const AMB = [
  ["chill", "Nuit & chill", "Lumières basses, grooves feutrés", a => a.m.includes("n"), "#7b8cc9", "alley"],
  ["groove", "Groove & bonne humeur", "Basses rondes, sourires", a => a.m.includes("g"), "#E07B39", "disco"],
  ["focus", "Focus instrumental", "Sans paroles, pour travailler", a => a.m.includes("i"), "#6fb0a0", "hifi"],
  ["melancolie", "Mélancolie", "Pour les jours gris", a => a.m.includes("m"), "#8a7fb5", "bluesbokeh"],
  ["dimanche", "Dimanche matin", "Café, jazz doux, bossa", a => ["jazz", "jjazz", "bossa", "nordic"].includes(a.g) && !a.m.includes("g"), "#c9a46a", "jazzroom"],
  ["pluie", "Pluie sur la vitre", "Lent, intérieur, enveloppant", a => a.m.includes("m") || (a.m.includes("i") && a.m.includes("n")), "#5f8fb5", "smoky"],
  ["tokyo", "Tokyo la nuit", "City pop, néons, autoroutes", a => ["citypop", "shibuya", "jjazz"].includes(a.g), "#ff6fae", "tokyo"],
  ["danse", "Piste de danse", "Funk, disco, afro, house", a => ["funk", "soul", "afrobeat", "frenchtouch", "cumbia", "electro", "italia"].includes(a.g) && a.m.includes("g"), "#e88fb4", "disco"],
  ["soleil", "Plein soleil", "Bossa, tropicália, reggae", a => ["bossa", "tropicalia", "reggae", "cumbia", "mali", "flamenco"].includes(a.g), "#e9c64a", "palm"],
  ["roadtrip", "Road trip", "Fenêtres ouvertes", a => ["rock", "outback", "krautrock", "anatolia", "argentina"].includes(a.g), "#d2493b", "eguitar"],
  ["espaces", "Grands espaces", "Désert, glace, horizon", a => ["mali", "iceland", "ethiopiques", "blues"].includes(a.g), "#b98a5e", "silhouette"],
  ["energie", "Énergie brute", "Rap, garage, guitares", a => ["hiphop", "ukgarage", "rock", "kpop"].includes(a.g) && a.m.includes("g"), "#c9c2b0", "crowd"]
];
const moodScene = m => ({id: "mood-" + m[0], moody: true, name: m[1], sub: m[2], place: "Ambiance", c: "", ll: [0, 0], years: "Toutes époques", kw: m[1].toUpperCase(), motif: "crate", fam: "", word: m[1].split(" ")[0], cat: "AMB-" + m[0].slice(0, 3).toUpperCase(), blurb: m[2],
  pal: {...SURPRISE.pal, acc: m[4]}, acc: m[4], font: SURPRISE.font, glow: "", pick: m[3], wall: [], genre: {acc: m[4], photo: m[5], name: m[1], c: ""}});
function moodTile(m) {
  const b = el("button", "sleeve"); b.type = "button"; b.appendChild(genreArt({acc: m[4], photo: m[5], name: m[1], c: ""}, "sq", 400));
  const n = ARTISTS.filter(m[3]).length, d = el("div", "slm"); d.append(el("i", "", "AMBIANCE · " + n + " artistes +"), el("b", "", m[1]), el("span", "", m[2])); b.appendChild(d);
  b.addEventListener("click", ev => { applyTheme({acc: m[4]}); openScene(moodScene(m), ev.clientX, ev.clientY, "crate"); }); return b;
}
function sleeve(g) {
  const b = el("button", "sleeve"); b.type = "button"; b.dataset.g = g.id; b.appendChild(genreArt(g, "sq", 400));
  const m = el("div", "slm"); m.append(el("i", "", g.cat), el("b", "", g.name), el("span", "", cname(g.c))); b.appendChild(m);
  b.addEventListener("click", ev => openGenre(g, ev.clientX, ev.clientY)); return b;
}
function renderExplore() {
  const v = $("v-bacs"); v.textContent = "";
  const head = el("div", "pad ph"); head.append(el("div", "mono", DOC.length + " genres · " + ARTISTS.length + " artistes"), el("h1", "", "Bacs")); v.appendChild(head);
  const sb = el("button", "surprise"); sb.type = "button"; sb.appendChild(genreArt({acc: "#E5A93C", photo: "crates", name: "Surprise", c: ""}, "full", 900));
  const sm = el("div", "sm"); sm.append(el("i", "", "BAC SURPRISE"), el("b", "", "Pioche à l'aveugle")); sb.appendChild(sm);
  sb.addEventListener("click", ev => { go("home"); openScene(SURPRISE, ev.clientX, ev.clientY); }); v.appendChild(sb);
  const s = el("label", "search"); s.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 5 5"/></svg>';
  const inp = el("input"); inp.type = "search"; inp.id = "q"; inp.placeholder = "Artiste, album, titre ou genre"; inp.enterKeyHint = "search"; inp.autocomplete = "off"; inp.value = EX.q;
  s.appendChild(inp); v.appendChild(s);
  const bar = el("div", "exbar"), seg = el("div", "seg2");
  [["artist", "Artiste"], ["album", "Album"], ["track", "Titre"]].forEach(([id, lb]) => { const b = el("button", EX.scope === id ? "on" : "", lb); b.type = "button"; b.addEventListener("click", () => { EX.scope = id; seg.querySelectorAll("button").forEach(z => z.classList.toggle("on", z === b)); exRun(); }); seg.appendChild(b); });
  const fb = el("button", "glass fbtn"); fb.type = "button"; fb.id = "exf";
  const rf = () => { const n = fCount(EX); fb.textContent = ""; fb.append(el("span", "", "Affiner")); if (n) fb.append(el("i", "", String(n))); fb.classList.toggle("hot", n > 0); };
  fb.addEventListener("click", () => dig({f: EX, showSearch: false, count: () => ARTISTS.filter(a => artistOk(EX, a)).length, apply: () => { rf(); exRun(); }}));
  rf(); bar.append(seg, fb); v.appendChild(bar);
  const out = el("div"); out.id = "exout"; v.appendChild(out);
  const exRun = () => { runExplore(out); };
  inp.addEventListener("input", () => { EX.q = inp.value; clearTimeout(exTimer); exTimer = setTimeout(exRun, 380); });
  inp.addEventListener("keydown", e => { if (e.key === "Enter") inp.blur(); });
  exRun();
}
function runExplore(out) {
  if (!EX.q.trim() && !fCount(EX) && EX.scope !== "artist") {
    out.textContent = ""; out.appendChild(el("div", "empty", "Tape un " + (EX.scope === "album" ? "album" : "morceau") + " pour le retrouver.")); return;
  }
  if (!EX.q.trim() && !fCount(EX)) { exScenes(out); return; }
  const q = norm(EX.q).trim(), gm = q.length > 1 ? DOC.filter(g => norm(g.name).includes(q) || norm(cname(g.c)).includes(q)).slice(0, 12) : [];
  runResults(out, EX, null).then(() => { if (!gm.length || !out.isConnected) return; const h = el("div", "famhead"); h.append(el("h2", "", "Genres"), el("span", "", String(gm.length))); const r = el("div", "shelf2"); gm.forEach(g => r.appendChild(sleeve(g))); out.prepend(h, r); });
}
function exScenes(out) {
  out.textContent = "";
  const ah = el("div", "famhead"); ah.append(el("i", "", "∞"), el("h2", "", "Ambiances"), el("span", "", String(AMB.length))); out.appendChild(ah);
  const ar = el("div", "shelf2"); AMB.forEach(m => ar.appendChild(moodTile(m))); out.appendChild(ar);
  const rr = el("div", "rchips"); ["", ...REGIONS].forEach(r => { const b = el("button", BR === r ? "on" : "", r || "Monde"); b.type = "button"; b.addEventListener("click", () => { BR = r; exScenes(out); }); rr.appendChild(b); }); out.appendChild(rr);
  FAMILIES.forEach(([fid, fname], n) => {
    const list = DOC.filter(g => g.fam === fid && (!BR || g.region === BR)); if (!list.length) return;
    list.sort((x, y) => (y.scene ? 1 : 0) - (x.scene ? 1 : 0));
    const h = el("div", "famhead"); h.append(el("i", "", String(n + 1).padStart(2, "0")), el("h2", "", fname), el("span", "", String(list.length))); out.appendChild(h);
    const r = el("div", "shelf2"); list.forEach(g => r.appendChild(sleeve(g))); out.appendChild(r);
  });
}
function openArtistPage(a) {
  const root = el("div"), top = el("div", "sh-top"), x = svgBtn("ib", ICON.down, "Fermer"); x.addEventListener("click", closeSheet);
  top.append(el("span"), x); root.appendChild(top);
  const s2 = sceneOf(a), h = el("div", "rpage-h");
  h.append(el("div", "mono", (s2 ? s2.name + " · " : "") + (COUNTRY[a.c] || a.c)), el("h1", "fd", a.n));
  const sub = el("p", "sub"); if (a.tier) sub.appendChild(rar(a.tier)); if (a.dec.length) sub.appendChild(document.createTextNode(" " + a.dec.map(d => d + "s").join(", "))); h.appendChild(sub);
  const acts = el("div", "acts"), all = el("button", "big"); all.type = "button"; all.innerHTML = ICON.play + "<span>Tout écouter</span>"; acts.appendChild(all); h.appendChild(acts); root.appendChild(h);
  const grid = el("div", "grid"); grid.appendChild(el("div", "empty", "Chargement…")); root.appendChild(grid);
  loadArtist(a, -1).then(list => {
    if (!grid.isConnected) return; grid.textContent = "";
    if (!list.length) { grid.appendChild(el("div", "empty", "Aucun album disponible pour cet artiste.")); return; }
    list.forEach((al, k) => grid.appendChild(albumCard(al, list, k)));
    all.onclick = () => { playFrom(list[0], null, ctxList(list), 0); closeSheet(); };
  }).catch(() => { grid.textContent = ""; grid.appendChild(el("div", "empty", "Chargement impossible pour l'instant.")); });
  openSheet(root);
}

/* ---------- COLLECTION : pressages, envies, bacs personnels ---------- */
let collTab = "press", openCrate = null;
function lrow(al, list, k, actions) {
  const b = el("div", "lrow"); b.setAttribute("role", "button"); b.tabIndex = 0; b.style.cursor = "pointer";
  const d = el("div"); d.append(el("b", "", al.t), el("span", "", al.a + (al.year ? " · " + al.year : "")));
  b.append(cov(al), d, ...actions); b.addEventListener("click", () => openAlbum(al, al.row, ctxList(list.slice()), k)); return b;
}
function drawColl(v) {
  const seg = el("div", "seg2 collseg");
  [["press", "Cœurs", favs.length], ["pw", "À acheter", PW.length], ["own", "Vinyles", OWN.length], ["wish", "Envies", wish.length], ["crates", "Bacs", crates.length]].forEach(([id, lb, n]) => {
    const b = el("button", collTab === id ? "on" : ""); b.type = "button"; b.append(el("span", "", lb), el("i", "", String(n))); b.addEventListener("click", () => { collTab = id; openCrate = null; renderColl(); }); seg.appendChild(b);
  }); v.appendChild(seg);
  const body = el("div", "collbody"); v.appendChild(body);
  const listOf = (arr, empty, rm) => {
    if (!arr.length) { body.appendChild(el("div", "empty", empty)); return; }
    const all = el("div", "acts pad"), pa = el("button", "big"); pa.type = "button"; pa.innerHTML = ICON.play + "<span>Tout écouter</span>";
    pa.addEventListener("click", () => playFrom(arr[0], arr[0].row, ctxList(arr.slice()), 0)); all.appendChild(pa); body.appendChild(all);
    const list = el("div"); list.style.marginTop = "10px";
    arr.forEach((al, k) => { const ic = svgBtn("ic on", ICON.x, "Retirer"); ic.addEventListener("click", e => { e.stopPropagation(); rm(al); }); list.appendChild(lrow(al, arr, k, [ic])); });
    body.appendChild(list);
  };
  if (collTab === "press") listOf(favs, "Aucun coup de cœur.\nTouche le ♥ d'un disque pour le garder ici.", al => toggleFav(al));
  else if (collTab === "pw") listOf(PW, "Aucun vinyle à acheter.\nSur une fiche album : « Wishlist vinyle ».", al => { PW = PW.filter(x => x.id !== al.id); sv("vb8:pw", PW); renderShop(); renderColl(); });
  else if (collTab === "own") listOf(OWN, "Aucun vinyle possédé.\nDans le Shop, marque un disque comme acheté.", al => { OWN = OWN.filter(x => x.id !== al.id); sv("vb8:own", OWN); renderColl(); });
  else if (collTab === "wish") listOf(wish, "Aucune envie.\nAppuie sur le marque-page d'un disque pour le chercher plus tard.", al => toggleWish(al));
  else if (openCrate != null && crates[openCrate]) {
    const c = crates[openCrate], bk = el("button", "back", "← Mes bacs"); bk.type = "button"; bk.addEventListener("click", () => { openCrate = null; renderColl(); }); body.appendChild(bk);
    const t = el("div", "pad"); t.append(el("h2", "", c.name), el("p", "sub", c.items.length + " disque(s)")); body.appendChild(t);
    const del = el("button", "linkbtn", "Supprimer ce bac"); del.type = "button"; del.addEventListener("click", () => { crates.splice(openCrate, 1); openCrate = null; saveCrates(); }); 
    listOf(c.items, "Bac vide.\nAjoute un disque depuis sa fiche (bouton +).", al => { c.items = c.items.filter(x => x.id !== al.id); saveCrates(); }); body.appendChild(del);
  } else {
    const f = el("form", "newcrate"), inp = el("input"); inp.placeholder = "Nouveau bac (ex. Dimanche matin)"; inp.maxLength = 28; const ok = el("button", "", "Créer"); ok.type = "submit";
    f.append(inp, ok); f.addEventListener("submit", e => { e.preventDefault(); const n = inp.value.trim(); if (!n) return; crates.unshift({id: "c" + Date.now(), name: n, items: []}); saveCrates(); }); body.appendChild(f);
    if (!crates.length) body.appendChild(el("div", "empty", "Crée un bac pour ranger tes disques par humeur, par voyage, par soirée."));
    crates.forEach((c, k) => {
      const b = el("button", "crt"); b.type = "button"; const st = el("div", "stk");
      c.items.slice(0, 4).forEach((al, i) => { const x = cov(al); x.style.setProperty("--i", i); st.appendChild(x); }); if (!c.items.length) st.appendChild(el("div", "cov ph0"));
      const d = el("div"); d.append(el("b", "", c.name), el("span", "", c.items.length + " disque(s)")); b.append(st, d); b.addEventListener("click", () => { openCrate = k; renderColl(); }); body.appendChild(b);
    });
  }
}
function crateChooser(al, host) {
  host.textContent = ""; host.classList.add("on"); host.appendChild(el("div", "mono", "Ranger dans un bac"));
  crates.forEach(c => { const b = el("button", "cc2" + (c.items.some(x => x.id === al.id) ? " in" : ""), c.name + " · " + c.items.length); b.type = "button";
    b.addEventListener("click", () => { const i = c.items.findIndex(x => x.id === al.id); if (i >= 0) c.items.splice(i, 1); else c.items.unshift(slim(al)); saveCrates(); crateChooser(al, host); }); host.appendChild(b); });
  const f = el("form", "newcrate"), inp = el("input"); inp.placeholder = "Nouveau bac…"; inp.maxLength = 28; const ok = el("button", "", "+"); ok.type = "submit"; f.append(inp, ok);
  f.addEventListener("submit", e => { e.preventDefault(); const n = inp.value.trim(); if (!n) return; crates.unshift({id: "c" + Date.now(), name: n, items: [slim(al)]}); saveCrates(); crateChooser(al, host); }); host.appendChild(f);
}

/*@@COMP@@*/
/* ---------- TROPHÉES : passeport des scènes, trouvailles rares (vrais chiffres Deezer), défis ---------- */
function stamp(txt, sub, cls) { const s = el("div", "stamp " + (cls || "")); s.append(el("b", "", txt)); if (sub) s.append(el("span", "", sub)); return s; }
function drawTrophy(v) {
  const nSc = T.scenes.length, ctry = new Set(T.scenes.map(id => GEN_BY.get(id)).filter(Boolean).map(g => g.c)).size, nF = T.finds.length;
  const st = el("div", "stats");
  [[T.plays, "disques écoutés"], [nSc + "/" + DOC.length, "genres visités"], [ctry + "/" + COUNTRIES.length, "pays"], [nF, "trouvailles rares"]].forEach(([n, l]) => { const d = el("div"); d.append(el("b", "", String(n)), el("span", "", l)); st.appendChild(d); }); v.appendChild(st);
  const h1 = el("div", "famhead"); h1.append(el("i", "", "01"), el("h2", "", "Trouvailles"), el("span", "", "artistes < 100 000 fans Deezer")); v.appendChild(h1);
  if (!nF) v.appendChild(el("div", "empty", "Aucune trouvaille rare pour l'instant."));
  T.finds.slice(0, 40).forEach(f => {
    const r = el("div", "find"), c = cov(f), d = el("div"); d.append(el("b", "", f.t), el("span", "", f.a));
    r.append(c, d, stamp(f.tier, nf(f.fans) + " fans", "t" + (f.tier === "PÉPITE" ? 1 : 2))); r.addEventListener("click", () => openAlbum(f, null, ctxList(T.finds.slice(0, 40)), T.finds.indexOf(f))); v.appendChild(r);
  });
  const h2 = el("div", "famhead"); h2.append(el("i", "", "02"), el("h2", "", "Défis"), el("span", "", "")); v.appendChild(h2);
  const ch = [["Premier tour du monde", "Visiter 10 scènes", nSc, 10], ["Plume du Comptoir", "Écrire 3 avis", REV.length, 3], ["Rayon vinyle", "Posséder 5 vinyles", OWN.length, 5], ["Six continents de sillons", "Visiter 12 pays", ctry, 12], ["Oreille fine", "Écouter 25 disques", T.plays, 25], ["Chasseur de pépites", "Dénicher 5 artistes rares", nF, 5], ["Main heureuse", "Ouvrir 5 fois le Bac Surprise", T.surprise, 5], ["Archiviste", "Ranger 10 disques dans tes bacs", crates.reduce((n, c) => n + c.items.length, 0), 10]];
  ch.forEach(([t, d, n, goal]) => {
    const r = el("div", "chal" + (n >= goal ? " ok" : "")), tx = el("div"); tx.append(el("b", "", t), el("span", "", d));
    const bar = el("div", "pbar2"); bar.appendChild(el("i")); bar.firstChild.style.width = Math.min(100, n / goal * 100) + "%";
    r.append(tx, el("em", "", Math.min(n, goal) + "/" + goal), bar); v.appendChild(r);
  });
  const h3 = el("div", "famhead"); h3.append(el("i", "", "03"), el("h2", "", "Passeport"), el("span", "", nSc + "/" + SCENES.length)); v.appendChild(h3);
  const g = el("div", "pass");
  SCENES.forEach(sc => { const on = T.scenes.includes(sc.id), b = el("div", "pst" + (on ? " on" : "")); b.innerHTML = poster(sc, {mini: true}); b.appendChild(el("i", "", sc.cat)); g.appendChild(b); });
  v.appendChild(g);
}

/* ---------- feuille (détail album / rayon) ---------- */
let sheetOpen = false;
function openSheet(node) { const s = $("sheetin"); s.textContent = ""; s.appendChild(node); $("sheet").scrollTop = 0; $("sheet").classList.add("on"); $("sheet").setAttribute("aria-hidden", "false"); sheetOpen = true; }
function closeSheet() { $("sheet").classList.remove("on"); $("sheet").setAttribute("aria-hidden", "true"); sheetOpen = false; }

const noteMem = new Map();
const cleanT = t => t.replace(/\s*[\(\[][^)\]]*[\)\]]/g, "").replace(/\s+-\s+.*$/, "").trim();
function trimNote(ex) {
  const sents = ex.replace(/\s+/g, " ").split(/(?<=[.!?])\s+/); let out = "";
  for (const t of sents) { if (out && (out.length + t.length > 400)) break; out += (out ? " " : "") + t; if (out.length >= 230) break; }
  return out.length > 420 ? out.slice(0, 417).replace(/\s+\S*$/, "") + "…" : out;
}
async function wikiNote(al) {
  const key = "vb4n:" + al.id;
  if (noteMem.has(key)) return noteMem.get(key);
  try { const c = JSON.parse(localStorage.getItem(key) || "null"); if (c && Date.now() - c.at < (c.v ? 30 : 3) * 864e5) { noteMem.set(key, c.v); return c.v; } } catch (e) { /* */ }
  let out = null; const tt = norm(cleanT(al.t)).trim(), ar = norm(al.a).trim().split(" ")[0];
  if (tt.length >= 2 && ar.length >= 2) {
    for (const lang of ["fr", "en"]) {
      try {
        const q = encodeURIComponent(cleanT(al.t) + " " + al.a);
        const s = await (await fetch(`https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${q}&srlimit=4&format=json&origin=*`)).json();
        for (const r of (s.query && s.query.search) || []) {
          if (!norm(r.title).includes(tt)) continue;
          const sm = await (await fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(r.title.replace(/ /g, "_"))}`)).json();
          const ex = sm.extract || ""; if (!ex || !norm(ex).includes(ar)) continue;
          out = {text: trimNote(ex), url: (sm.content_urls && sm.content_urls.desktop && sm.content_urls.desktop.page) || null}; break;
        }
      } catch (e) { /* on tente l'autre langue */ }
      if (out) break;
    }
  }
  noteMem.set(key, out);
  try { localStorage.setItem(key, JSON.stringify({at: Date.now(), v: out})); } catch (e) { /* */ }
  return out;
}

function pressRows(al, m) {
  const ar = artistOfAl(al), sc = ar && sceneOf(ar), rows = [];
  rows.push(["Pays", ar ? (COUNTRY[ar.c] || ar.c) : (sc ? CLABEL[sc.c] : "—")]);
  rows.push(["Année", (m && m.year) || al.year || "—"]);
  rows.push(["Format", m && m.type ? ({album: "LP", ep: "EP", single: "Single", compile: "Compilation"}[m.type] || m.type) + (m.tracks ? " · " + m.tracks + " titres" : "") : (al.year ? "LP" : "—")]);
  rows.push(["Label", (m && m.label) || "—"]);
  rows.push(["Scène", sc ? sc.cat + " · " + sc.name : "—"]);
  if (m && m.fans != null) rows.push(["Rareté", tier7(m.fans)[1] + " · " + nf(m.fans) + " fans de l'artiste (Deezer)"]);
  else if (ar && ar.tier) rows.push(["Rareté", tierLabel(ar.tier) + " (sélection éditoriale)"]);
  return rows;
}
function fillPressing(box, al, m0) {
  const draw = m => { box.textContent = ""; box.appendChild(el("div", "mono", "Fiche de pressage")); const t = el("dl"); pressRows(al, m).forEach(([k, v]) => { t.append(el("dt", "", k), el("dd", "", String(v))); }); box.appendChild(t);
    if (m && m.fans != null) { const ti = tier7(m.fans); box.appendChild(stamp(ti[1], nf(m.fans) + " fans · Deezer", "t" + ti[2])); } };
  draw(m0 || null); if (m0 || al.fake) return;
  albumMeta(al).then(m => { if (box.isConnected && m) draw(m); }).catch(() => {});
}
function openAlbum(al, rowI, ctx, k) {
  const root = el("div"), top = el("div", "sh-top"), x = svgBtn("ib", ICON.down, "Fermer"); x.addEventListener("click", closeSheet);
  top.append(el("span"), x); root.appendChild(top);
  const c = el("div", "sh-cov"); c.appendChild(cov(al, true)); root.appendChild(c);
  const b = el("div", "sh-body"); b.append(el("h1", "", al.t), el("p", "art", al.a));
  const tags = el("div", "tags");
  if (al.year) tags.appendChild(el("span", "tag", String(al.year)));
  if (al.genre) tags.appendChild(el("span", "tag", al.genre));
  tags.appendChild(el("span", "tag" + (al.fake ? " fake" : ""), al.fake ? "Disque imaginaire" : al.preview ? "Extrait de 30 s" : "Démo"));
  b.appendChild(tags);
  const acts = el("div", "acts"), pl = el("button", "big"); pl.type = "button"; pl.innerHTML = ICON.play + "<span>Écouter</span>";
  pl.addEventListener("click", () => { playFrom(al, rowI, ctx, k); closeSheet(); });
  const a2 = {...al, rowI}; const wb = svgBtn("rb" + (isWish(al) ? " on" : ""), ICON.mark, "Envie"); wb.addEventListener("click", () => { const on = toggleWish(al); wb.classList.toggle("on", on); toast(on ? "Ajouté à tes envies" : "Retiré de tes envies"); });
  const cb = svgBtn("rb", ICON.plus, "Ranger dans un bac"), ch = el("div", "chooser"); cb.addEventListener("click", () => { if (ch.classList.contains("on")) { ch.classList.remove("on"); ch.textContent = ""; } else crateChooser(al, ch); });
  acts.append(pl, heartBtn("rb", () => a2), wb, cb); b.appendChild(acts); if (!al.fake) b.appendChild(vinylBtn(() => al, "Ajouter à ma wishlist vinyle")); b.appendChild(ch);
  const pr = el("div", "pressing"); b.appendChild(pr); fillPressing(pr, al);
  if (!al.fake) {
    const buy = el("div", "buybox"); buy.appendChild(el("div", "mono", "Acheter le vinyle"));
    buy.appendChild(shopLinks(al.a + " " + al.t));
    const rr = el("div", "acts2"), nt = el("button", "ghost", "Noter · Comptoir"); nt.type = "button"; nt.addEventListener("click", () => openReview(al)); rr.append(nt); buy.appendChild(rr); b.appendChild(buy);
  }
  const notes = el("div", "notes"); notes.appendChild(el("div", "mono", "Notes de pochette"));
  const np = el("p", "", al.fake ? "" : "Recherche d'une notice…"); notes.appendChild(np); b.appendChild(notes);
  if (al.fake) np.textContent = al.note || "Disque imaginaire généré pour ce rayon.";
  else wikiNote(al).then(n => {
    if (!np.isConnected) return;
    if (n) { np.textContent = n.text; if (n.url) { const a = el("a", "", "Lire sur Wikipédia"); a.href = n.url; a.target = "_blank"; a.rel = "noopener"; notes.appendChild(a); } }
    else np.textContent = "Pas de notice éditoriale trouvée pour ce disque.";
  });
  if (al.url) { const a = el("a", "link", "Ouvrir dans Apple Music"); a.href = al.url; a.target = "_blank"; a.rel = "noopener"; b.appendChild(a); }
  root.appendChild(b); openSheet(root);
}

/* ---------- SON ----------
   Deux lecteurs :
   · audA (crossOrigin) branché sur Web Audio → volume + analyseur de spectre réel, si le serveur d'extraits l'autorise (CORS) ;
   · audB, lecteur simple, en repli immédiat sinon (le son passe toujours, le spectre devient estimé).
   L'iPhone en mode silencieux coupe Web Audio : on déclare une session « lecture » (iOS 17+). */
const SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
const mkAud = cors => { const e = new Audio(); e.preload = "auto"; e.setAttribute("playsinline", ""); e.playsInline = true; if (cors) e.crossOrigin = "anonymous"; return e; };
const audA = mkAud(true), audB = mkAud(false), audP = mkAud(false);
let audio = audB, routed = false;
let actx = null, crackG = null, master = null, analyser = null, crackleOn = true, unlocked = false, VOL = +(localStorage.getItem("vb8:vol") || .9);
const noCors = new Set(JSON.parse(localStorage.getItem("vb8:nocors") || "[]"));
const hostOf = u => { try { return new URL(u).host; } catch (e) { return ""; } };
function ensureAudio() {
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* non géré */ }
  if (!unlocked) { unlocked = true; [audB, audP].forEach(el2 => { el2.src = SILENT; const p = el2.play(); if (p) p.then(() => el2.pause()).catch(() => {}); }); }
  if (actx) { if (actx.state !== "running") actx.resume().catch(() => {}); return; }
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    master = actx.createGain(); master.gain.value = VOL; analyser = actx.createAnalyser(); analyser.fftSize = 512; analyser.smoothingTimeConstant = .82;
    master.connect(actx.destination);
    const len = actx.sampleRate * 3, buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * .02 + (Math.random() < .0007 ? (Math.random() * 2 - 1) * .8 : 0);
    const s = actx.createBufferSource(); s.buffer = buf; s.loop = true; crackG = actx.createGain(); crackG.gain.value = 0; s.connect(crackG).connect(master); s.start();
  } catch (e) { actx = null; }
}
function routeA() { if (routed || !actx) return; try { const src = actx.createMediaElementSource(audA); src.connect(analyser); analyser.connect(master); routed = true; } catch (e) { /* déjà branché */ } }
const setCrackle = () => { if (actx && crackG) crackG.gain.setTargetAtTime(P.playing && crackleOn ? CONFIG.crackleGain : 0, actx.currentTime, .15); };
function setVol(v) { VOL = v; try { localStorage.setItem("vb8:vol", String(v)); } catch (e) { /* */ } if (master) master.gain.setTargetAtTime(v, actx.currentTime, .05); audB.volume = v; }
const realSpectrum = () => audio === audA && routed && actx && actx.state === "running";
/* démarre un extrait : audA si l'hôte accepte CORS, sinon audB ; repli automatique + extrait frais si le lien a expiré */
function startPreview(al, url, tries = 0) {
  const useA = actx && !noCors.has(hostOf(url));
  [audA, audB].forEach(x => { if (x !== (useA ? audA : audB)) { x.pause(); } });
  audio = useA ? audA : audB; if (useA) routeA();
  audio.src = url; audio.volume = useA ? 1 : VOL;
  const p = audio.play();
  if (p) p.catch(err => { if (err && err.name === "NotAllowedError") toast("Touche lecture pour démarrer le son"); });
  audio.__al = al; audio.__tries = tries; audio.__url = url;
}
function onAudErr(e) {
  const el2 = e.target; if (el2 !== audio || !P.al || el2.__al !== P.al || !el2.__url || el2.__url === SILENT) return;
  if (el2 === audA) { noCors.add(hostOf(el2.__url)); try { localStorage.setItem("vb8:nocors", JSON.stringify([...noCors])); } catch (x) { /* */ } startPreview(P.al, el2.__url, el2.__tries); return; }
  if (el2.__tries < 1) { const al = P.al; freshPreview(al).then(u => { if (u && P.al === al) { al.preview = u; startPreview(al, u, 1); } else if (P.al === al) toast("Aperçu indisponible pour ce disque"); }); return; }
  toast("Aperçu indisponible pour ce disque");
}
[audA, audB].forEach(x => { x.addEventListener("error", onAudErr); x.addEventListener("ended", e => { if (e.target === audio && P.playing) step(1); }); });

/* ---------- LECTEUR ---------- */
const P = {al: null, rowI: null, ctx: null, i: 0, playing: false, el: 0, since: 0};
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
function playFrom(al, rowI, ctx, i, keep) {
  if (!al) return; ensureAudio();
  P.al = al; P.rowI = rowI; P.ctx = ctx; P.i = i; P.el = 0;
  halt(); stopAim(); renderPlayer(); showMini();
  if (al.preview) startPreview(al, al.preview);
  P.playing = true; P.since = performance.now(); setCrackle(); updateUI(); meta(); notePlay(al); setLive(al);
  if (!keep) go("deck");
}
function halt() { audA.pause(); audB.pause(); }
/* ambiance caméléon : teinte dominante de la pochette (ou du genre), appliquée en douceur */
const colorMem = new Map();
function sampleColor(url) {
  if (!url) return Promise.resolve(null); if (colorMem.has(url)) return Promise.resolve(colorMem.get(url));
  return new Promise(res => {
    const im = new Image(); im.crossOrigin = "anonymous"; im.referrerPolicy = "no-referrer";
    im.onload = () => { try {
      const cv = document.createElement("canvas"); cv.width = cv.height = 16; const x = cv.getContext("2d"); x.drawImage(im, 0, 0, 16, 16);
      const d = x.getImageData(0, 0, 16, 16).data; let R = 0, Gc = 0, B = 0, W = 0;
      for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), w = ((mx - mn) / (mx || 1)) * (mx / 255) + .02; R += r * w; Gc += g * w; B += b * w; W += w; }
      let r = R / W / 255, g = Gc / W / 255, b = B / W / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0;
      if (mx !== mn) { const dd = mx - mn; h = mx === r ? ((g - b) / dd + (g < b ? 6 : 0)) : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; h *= 60; }
      const out = `hsl(${Math.round(h)} 62% 58%)`; colorMem.set(url, out); res(mx - mn < .06 ? null : out);
    } catch (e) { res(null); } };
    im.onerror = () => res(null); im.src = url;
  });
}
function setLive(al) {
  const ar = artistOfAl(al), sc = ar && sceneOf(ar), g = GENRE_OF_ARTIST.get(key(al.a)), fb = (sc && sc.pal.acc) || (g && g.acc) || "#E5A93C";
  appRoot.style.setProperty("--live", fb);
  sampleColor(al.cover).then(c => { if (c && P.al === al) appRoot.style.setProperty("--live", c); });
}
/* Spectre : AnalyserNode réel quand l'extrait passe par Web Audio (serveur compatible CORS), sinon enveloppe estimée — l'étiquette le dit */
const VU = {raf: 0, t0: 0, last: 0, lv: 0, sm: new Float32Array(48)};
const fbuf = new Uint8Array(256);
function vuLoop(now) {
  VU.raf = requestAnimationFrame(vuLoop); if (now - VU.last < 30) return; VU.last = now;
  const N = 48, real = P.playing && realSpectrum(), t = (now - VU.t0) / 1000;
  if (real) analyser.getByteFrequencyData(fbuf);
  const beat = Math.pow(Math.max(0, Math.sin(t * Math.PI * 2 * 1.05)), 5);
  let tot = 0;
  for (let k = 0; k < N; k++) {
    let v;
    if (!P.playing) v = 0;
    else if (real) { const a0 = Math.floor(Math.pow(k / N, 1.7) * 150) + 1, a1 = Math.floor(Math.pow((k + 1) / N, 1.7) * 150) + 2; let s = 0; for (let q = a0; q < a1; q++) s += fbuf[q]; v = s / (a1 - a0) / 255; }
    else { const x = k / N; v = (.55 - x * .38) * (.55 + .45 * beat * (1 - x)) + .12 * Math.sin(t * 3.1 + k * .55) * Math.sin(t * 1.7 + k * .23) + (Math.random() - .5) * .06; }
    v = Math.max(0, Math.min(1, v)); VU.sm[k] += (v - VU.sm[k]) * (v > VU.sm[k] ? .5 : .14); tot += VU.sm[k];
  }
  VU.lv = tot / N;
  const cv = document.getElementById("spec");
  if (cv && cv.isConnected) {
    const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    const live = getComputedStyle(appRoot).getPropertyValue("--live").trim() || "#E5A93C";
    const layer = (scale, shift, col, alpha) => {
      c.beginPath(); c.moveTo(0, h);
      const pts = []; for (let k = 0; k < N; k++) pts.push([k / (N - 1) * w, h - 4 - VU.sm[Math.min(N - 1, Math.max(0, k + shift))] * (h - 10) * scale]);
      c.lineTo(pts[0][0], pts[0][1]);
      for (let k = 1; k < N; k++) { const [x0, y0] = pts[k - 1], [x1, y1] = pts[k], mx = (x0 + x1) / 2; c.quadraticCurveTo(x0, y0, mx, (y0 + y1) / 2); }
      c.lineTo(w, pts[N - 1][1]); c.lineTo(w, h); c.closePath();
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, col); g.addColorStop(1, "rgba(11,11,13,0)"); c.globalAlpha = alpha; c.fillStyle = g; c.fill();
      c.globalAlpha = Math.min(1, alpha + .35); c.strokeStyle = col; c.lineWidth = 1.2; c.stroke(); c.globalAlpha = 1;
    };
    layer(.62, 3, "#6d7486", .35); layer(.82, -2, "#C9965A", .4); layer(1, 0, live, .55);
    const lab = document.getElementById("speclab"); if (lab) lab.textContent = !P.playing ? "SPECTRE" : real ? "SPECTRE · TEMPS RÉEL" : "SPECTRE · ESTIMÉ";
  }
  document.querySelectorAll("#mini .vum i").forEach((i, j) => { const k = Math.floor(j / 5 * N * .7); i.style.height = Math.max(3, Math.min(18, VU.sm[k] * 22)) + "px"; });
  if (!P.playing && VU.lv < .004) { cancelAnimationFrame(VU.raf); VU.raf = 0; }
}
function vuStart() { if (!VU.raf) { VU.t0 = performance.now(); VU.raf = requestAnimationFrame(vuLoop); } }
function elapsed() { const a = P.al; if (!a) return 0; if (a.preview) return audio.currentTime || 0; return P.el + (P.playing ? (performance.now() - P.since) / 1000 : 0); }
const duration = () => (P.al && P.al.preview && audio.duration && isFinite(audio.duration)) ? audio.duration : 30;
function toggle() {
  if (!P.al) return; ensureAudio();
  if (P.playing) { P.el = elapsed(); halt(); P.playing = false; }
  else { P.playing = true; P.since = performance.now(); if (P.al.preview) { stopAim(); if (audio.__al === P.al && audio.__url) audio.play().catch(() => {}); else startPreview(P.al, P.al.preview); } }
  setCrackle(); updateUI();
}
function step(d) {
  const c = P.ctx; if (!c) return; let j = P.i + d, al = c.get(j);
  if (!al && c.infinite) al = c.get(j); if (!al) { P.el = 0; halt(); P.playing = false; setCrackle(); updateUI(); return; }
  playFrom(al, P.rowI, c, j, view !== "deck");
}
/* ---------- PLATINE : rendu 2D détaillé d'une platine audiophile en noyer (inspiration Rega) ----------
   Vue de dessus · plinthe en noyer veiné (filtre SVG) · plateau en verre fumé · feutrine · bras droit avec contrepoids et cellule.
   Le bras pivote autour de son axe (300, 62) : repos 5°, lecture 32° → 46° (du sillon extérieur vers l'intérieur). */
let rgUid = 0;
function regaDeck(al) {
  const u = "rg" + (rgUid++), wrap = el("div", "rega");
  wrap.innerHTML = `<svg class="rg-base" viewBox="0 0 360 280" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>
<linearGradient id="${u}w" x1="0" y1="0" x2="1" y2=".25"><stop offset="0" stop-color="#6a4329"/><stop offset=".45" stop-color="#5a3720"/><stop offset="1" stop-color="#4a2c19"/></linearGradient>
<filter id="${u}g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.0055 0.13" numOctaves="4" seed="9" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .09  0 0 0 0 .05  0 0 0 0 .02  1.9 0 0 0 -.92"/></filter>
<filter id="${u}h" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.004 0.32" numOctaves="2" seed="3" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .95  0 0 0 0 .75  0 0 0 0 .52  1.4 0 0 0 -.95"/></filter>
<filter id="${u}f"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="2"/><feColorMatrix type="matrix" values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .1 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<radialGradient id="${u}p" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#3a3d42" stop-opacity=".85"/><stop offset=".7" stop-color="#16171a" stop-opacity=".92"/><stop offset="1" stop-color="#0c0c0e"/></radialGradient>
<linearGradient id="${u}e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
<linearGradient id="${u}m" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1c1d20"/><stop offset=".5" stop-color="#4a4b50"/><stop offset="1" stop-color="#1c1d20"/></linearGradient>
<radialGradient id="${u}cw" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#55565c"/><stop offset="1" stop-color="#1d1e21"/></radialGradient>
</defs>
<rect x="3" y="6" width="354" height="272" rx="9" fill="#000" opacity=".45"/>
<rect x="2" y="2" width="354" height="270" rx="8" fill="url(#${u}w)"/>
<rect x="2" y="2" width="354" height="270" rx="8" filter="url(#${u}g)"/>
<rect x="2" y="2" width="354" height="270" rx="8" filter="url(#${u}h)" opacity=".5"/>
<rect x="2.5" y="2.5" width="353" height="269" rx="7.5" fill="none" stroke="url(#${u}e)" stroke-width="1.5"/>
<rect x="2" y="2" width="354" height="270" rx="8" fill="url(#${u}e)" opacity=".25"/>
<circle cx="130" cy="140" r="124" fill="#000" opacity=".35"/>
<circle cx="130" cy="140" r="121" fill="url(#${u}p)"/>
<circle cx="130" cy="140" r="120.5" fill="none" stroke="#ffffff" stroke-opacity=".22" stroke-width="1"/>
<path d="M30 85 A112 112 0 0 1 120 29" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="2.5" stroke-linecap="round"/>
<circle cx="130" cy="140" r="113" fill="#1b1b1d"/><circle cx="130" cy="140" r="113" fill="#fff" filter="url(#${u}f)"/>
<g transform="translate(300 62)"><circle r="21" fill="#0e0e10" opacity=".55" transform="translate(2 3)"/><circle r="20" fill="url(#${u}cw)"/><circle r="20" fill="none" stroke="#000" stroke-opacity=".6"/><circle r="10" fill="#151618" stroke="#5a5b60" stroke-width=".8"/></g>
<g transform="translate(294 228)"><rect x="-3" y="-3" width="40" height="18" rx="3" fill="#000" opacity=".35"/><rect x="-4" y="-4" width="40" height="18" rx="3" fill="#2a2b2f"/><text x="16" y="8.5" text-anchor="middle" font-family="Menlo,monospace" font-size="7" fill="#C98A5B" letter-spacing="1">33⅓</text></g>
<g transform="translate(26 246)"><circle r="8" fill="#1e1f22" stroke="#000" stroke-opacity=".5"/><circle r="2.4" fill="var(--pled,#3a2a1e)"/></g>
<g transform="translate(300 160)"><rect x="-4" y="-14" width="8" height="26" rx="2" fill="#1c1d20"/><path d="M-6 -14 h12" stroke="#38393E" stroke-width="3" stroke-linecap="round"/></g>
</svg>
<div class="rg-disc" id="vin"><div class="rg-grooves"></div><div class="dk-label"></div><i class="rg-spindle"></i></div>
<div class="rg-sheen"></div>
<svg class="rg-arm" id="arm" viewBox="0 0 360 280" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g class="rg-armg">
<g opacity=".38" transform="translate(4 5)"><path d="M300 62 L300 236" stroke="#000" stroke-width="6" stroke-linecap="round"/></g>
<rect x="293" y="22" width="14" height="26" rx="5" fill="url(#${u}cw)" stroke="#000" stroke-opacity=".5"/>
<rect x="296" y="46" width="8" height="10" fill="#1a1b1e"/>
<path d="M300 58 L300 232" stroke="#141517" stroke-width="5.2" stroke-linecap="round"/>
<path d="M300 58 L300 232" stroke="url(#${u}m)" stroke-width="3.2" stroke-linecap="round"/>
<circle cx="300" cy="62" r="5.5" fill="#26272B" stroke="#4a4b50" stroke-width="1"/>
<path d="M300 70 l9 4 0 6 -9 -3" fill="#2a2b2f"/>
<g transform="translate(300 236)"><rect x="-7" y="-10" width="14" height="22" rx="2" fill="#1c1d20" stroke="#000" stroke-opacity=".6"/><rect x="-5" y="-6" width="10" height="12" rx="1.5" fill="#C98A5B"/><path d="M-9 -4 h-7" stroke="#2a2b2f" stroke-width="2.4" stroke-linecap="round"/><circle cy="12" r="1.2" fill="#e8dccb"/></g>
</g></svg>`;
  const lab = wrap.querySelector(".dk-label");
  if (al) { if (al.cover) lab.style.backgroundImage = `url("${al.cover}")`; else lab.style.background = `linear-gradient(135deg,${hex(al.c1)},${hex(al.c2)})`; }
  const plate = el("div", "plate"); plate.append(phono("sm")); wrap.appendChild(plate);
  return wrap;
}
function renderPlayer() {
  const al = P.al, p = $("v-deck"); p.textContent = "";
  const ar = artistOfAl(al), sc = (ar && sceneOf(ar)) || null;
  if (sc) { p.style.setProperty("--dk1", sc.pal.acc); p.style.setProperty("--dk2", sc.pal.bg2); }
  const head = el("div", "pad ph dkh"); const cl = svgBtn("ib", ICON.down, "Réduire"); cl.addEventListener("click", () => go(prevView)); const hh = el("div"); hh.append(el("div", "mono", "Platine · " + (sc ? sc.cat : "SIDE A")), el("h1", "", "Sur la platine")); head.append(hh, cl); p.appendChild(head);
  const stage = el("div", "dk-stage2"); stage.appendChild(regaDeck(al)); p.appendChild(stage);
  const nowr = el("div", "dk-now"), sl = el("div", "dk-sleeve2"); sl.appendChild(cov(al, true)); nowr.appendChild(sl);
  const mt = el("div", "dk-meta"); mt.append(el("h2", "", al.t), el("p", "", al.a + (al.year ? " · " + al.year : "")), el("small", "", al.fake ? "Disque imaginaire · musique synthétique" : al.preview ? "Extrait de 30 s" : "Mode démo")); nowr.appendChild(mt); p.appendChild(nowr);
  if (false) {
  arm.innerHTML = '<svg viewBox="0 0 100 300"><circle cx="74" cy="26" r="17" fill="#cfc9ba" stroke="#141413" stroke-width="2.4"/><circle cx="74" cy="26" r="6.5" fill="#141413"/><path d="M74 26 L74 192 Q74 226 50 246" fill="none" stroke="#141413" stroke-width="6.5" stroke-linecap="round"/><path d="M74 26 L74 192 Q74 226 50 246" fill="none" stroke="#b9b2a0" stroke-width="3" stroke-linecap="round"/><rect x="36" y="240" width="26" height="38" transform="rotate(28 49 259)" fill="#D95D39" stroke="#141413" stroke-width="2.4"/><rect x="66" y="-14" width="16" height="30" fill="#141413"/></svg>';
  }
  const spw = el("div", "dk-spec"), spc = el("canvas"); spc.id = "spec"; const spl = el("span", "mono speclab"); spl.id = "speclab"; spw.append(spc, spl); p.appendChild(spw);
  const vr = el("div", "dk-vol"), vi = el("input"); vi.type = "range"; vi.min = 0; vi.max = 1; vi.step = .01; vi.value = VOL; vi.setAttribute("aria-label", "Volume");
  vi.addEventListener("input", () => setVol(+vi.value)); vr.append(el("span", "mono", "VOL"), vi); p.appendChild(vr);
  const prog = el("div", "prog pad"), tr = el("div", "tr"), bar = el("i"); bar.id = "pbar"; tr.appendChild(bar);
  const tm = el("div", "tm"), t1 = el("span", "", "0:00"), t2 = el("span", "", "0:30"); t1.id = "t1"; t2.id = "t2"; tm.append(t1, t2); prog.append(tr, tm); p.appendChild(prog);
  const ctl = el("div", "dk-ctl"), pv = svgBtn("rb", ICON.prev, "Précédent"), nx = svgBtn("rb", ICON.next, "Suivant"), pp = svgBtn("pp", ICON.pause, "Lecture / pause"); pp.id = "pp";
  pv.addEventListener("click", () => step(-1)); nx.addEventListener("click", () => step(1)); pp.addEventListener("click", toggle);
  const hb = heartBtn("rb", () => ({...P.al, rowI: P.rowI})); ctl.append(hb, pv, pp, nx);
  const wb = svgBtn("rb" + (isWish(al) ? " on" : ""), ICON.mark, "Envie"); wb.addEventListener("click", () => { const on = toggleWish(al); wb.classList.toggle("on", on); }); ctl.append(wb); p.appendChild(ctl);
  if (!al.fake) { const vw = vinylBtn(() => P.al); vw.classList.add("deckv"); p.appendChild(vw); }
  const foot = el("div", "dk-foot pad"), cr = el("button", crackleOn ? "on" : "", "Craquements : " + (crackleOn ? "oui" : "non")); cr.type = "button";
  cr.addEventListener("click", () => { crackleOn = !crackleOn; cr.className = crackleOn ? "on" : ""; cr.textContent = "Craquements : " + (crackleOn ? "oui" : "non"); ensureAudio(); setCrackle(); });
  const det = el("button", "", "Voir la fiche"); det.type = "button"; det.addEventListener("click", () => openAlbum(P.al, P.rowI, P.ctx, P.i));
  foot.append(cr, det); p.appendChild(foot);
  const liner = el("div", "liner pad"); liner.appendChild(el("div", "mono", "Notes de pochette"));
  const np = el("p", "", al.fake ? (al.note || "Disque imaginaire généré pour ce rayon.") : "Recherche d'une notice…"); liner.appendChild(np);
  if (!al.fake) wikiNote(al).then(n => { if (!np.isConnected) return; if (n) { np.textContent = n.text; if (n.url) { const l = el("a", "", "Lire sur Wikipédia"); l.href = n.url; l.target = "_blank"; l.rel = "noopener"; liner.appendChild(l); } } else np.textContent = sc ? sc.blurb : "Pas de notice éditoriale trouvée pour ce disque."; });
  p.appendChild(liner);
  const pr = el("div", "pressing pad"); p.appendChild(pr); fillPressing(pr, al);
  renderDeckMeta = m => { if (pr.isConnected) fillPressing(pr, al, m); };
  updateUI();
}
function showMini() {
  const m = $("mini"); m.hidden = false; m.textContent = ""; document.body.classList.add("hasmini");
  const mv = el("div", "mv"); if (P.al.cover) mv.style.backgroundImage = `url("${P.al.cover}")`; else mv.style.background = `linear-gradient(135deg,${hex(P.al.c1)},${hex(P.al.c2)})`;
  const d = el("div"); d.append(el("b", "", P.al.t), el("span", "", P.al.a));
  const mp = el("span", "mp"); mp.id = "mp"; const bar = el("div", "bar"); bar.appendChild(el("i")); bar.firstChild.id = "mbar";
  const vu = el("span", "vum"); for (let k = 0; k < 5; k++) vu.appendChild(el("i"));
  const eng = el("span", "meng"); eng.appendChild(phono("xs"));
  m.append(mv, d, vu, mp, bar, eng);
}
$("mini").addEventListener("click", e => {
  if (!P.al) return;
  if (e.target.closest(".mp")) { toggle(); return; }
  go("deck");
});
function updateUI() {
  const pp = $("pp"), vin = $("vin"), arm = $("arm"), mini = $("mini");
  if (pp) pp.innerHTML = P.playing ? ICON.pause : ICON.play;
  if (vin) vin.classList.toggle("on", P.playing);
  if (arm) arm.style.setProperty("--arm", P.playing ? "32deg" : "5deg");
  mini.classList.toggle("pl", P.playing); document.body.classList.toggle("playing", P.playing); vuStart();
  const mp = $("mp"); if (mp) mp.innerHTML = P.playing ? ICON.pause : ICON.play;
  if ("mediaSession" in navigator) navigator.mediaSession.playbackState = P.playing ? "playing" : "paused";
}
function meta() {
  if (!("mediaSession" in navigator) || !P.al) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({title: P.al.t, artist: P.al.a, album: P.al.genre || "Vinyles", artwork: P.al.cover ? [{src: P.al.cover.replace("400x400bb", "600x600bb"), sizes: "600x600", type: "image/jpeg"}] : []});
    navigator.mediaSession.setActionHandler("play", toggle); navigator.mediaSession.setActionHandler("pause", toggle);
    navigator.mediaSession.setActionHandler("nexttrack", () => step(1)); navigator.mediaSession.setActionHandler("previoustrack", () => step(-1));
  } catch (e) { /* non géré */ }
}
setInterval(() => {
  if (!P.al) return;
  const e = elapsed(), d = duration(), f = Math.min(1, e / d);
  if (!P.al.preview && P.playing && e >= 30) { step(1); return; }
  const b = $("pbar"), mb = $("mbar"), t1 = $("t1"), t2 = $("t2");
  if (b) b.style.width = f * 100 + "%"; if (mb) mb.style.width = f * 100 + "%";
  if (t1) t1.textContent = fmt(e); if (t2) t2.textContent = fmt(d);
  const arm = $("arm"); if (arm && P.playing) arm.style.setProperty("--arm", (32 + f * 14) + "deg");
}, 250);


/* ---------- RANGS & XP ---------- */
const RANKS = [["Novice Digger", 0], ["Crate Explorer", 150], ["Selector", 500], ["Curator", 1500], ["Grand Maître", 4000]];
function xpOf() { return T.plays * 2 + T.scenes.length * 10 + T.finds.reduce((n, f) => n + (f.tier === "PÉPITE" ? 50 : 25), 0) + favs.length * 3 + REV.length * 15 + OWN.length * 5 + T.surprise; }
function rankInfo() {
  const xp = xpOf(); let i = 0; RANKS.forEach((r, k) => { if (xp >= r[1]) i = k; });
  const nx = RANKS[i + 1]; return {xp, i, name: RANKS[i][0], next: nx ? nx[0] : null, pct: nx ? (xp - RANKS[i][1]) / (nx[1] - RANKS[i][1]) : 1, need: nx ? nx[1] - xp : 0};
}
const rankBadge = i => { const b = el("span", "rk r" + i, RANKS[i][0]); return b; };
const q8 = s => encodeURIComponent(s);
const SHOPS = [["Fnac", t => `https://www.fnac.com/SearchResult/ResultList.aspx?Search=${q8(t + " vinyle")}`], ["Cultura", t => `https://www.cultura.com/search/results?search_query=${q8(t + " vinyle")}`], ["E.Leclerc", t => `https://www.e.leclerc/recherche?q=${q8(t + " vinyle")}`], ["Discogs", t => `https://www.discogs.com/search/?q=${q8(t)}&type=release&format_exact=Vinyl`], ["Disquaires", t => `https://www.google.com/maps/search/${q8("disquaire vinyle " + t)}`]];
function shopLinks(term) { const r = el("div", "shoplinks"); SHOPS.forEach(([n, f]) => { const l = el("a", "", n); l.href = f(term); l.target = "_blank"; l.rel = "noopener"; r.appendChild(l); }); return r; }

/* ---------- LE COMPTOIR : avis notés /10 (sur l'appareil) ---------- */
let cView = "feed"; const CF = {c: "", g: "", dec: "", v: ""};
const VOCAL = [["", "Toutes voix"], ["h", "Homme"], ["f", "Femme"], ["g", "Groupe"], ["i", "Instrumental"]];
const vocalName = v => (VOCAL.find(x => x[0] === v) || ["", ""])[1];
function revMeta(r) { const ar = artistOfAl(r.al), sc = ar && sceneOf(ar), cg = GENRE_OF_ARTIST.get(key(r.al.a)), g = cg || (sc ? GEN_BY.get(sc.id) : null); return {c: ar ? ar.c : g ? g.c : null, sc: g ? {id: g.id, name: g.name} : null, dec: r.al.year ? Math.floor(+r.al.year / 10) * 10 : (ar && ar.dec[0]) || null}; }
const revWeight = r => (r.rk || 0) * 12 + Math.min(10, (r.text || "").length / 40) + r.score + Math.max(0, 8 - (Date.now() - r.at) / 864e5 / 3);
function reviewCard(r) {
  const c = el("article", "rev"), m = revMeta(r), cv0 = cov(r.al); cv0.addEventListener("click", () => openAlbum(r.al, null, ctxList([r.al]), 0));
  const body = el("div", "rb2"), top = el("div", "rtop"); top.append(rankBadge(r.rk || 0), el("span", "rdate", new Date(r.at).toLocaleDateString("fr-FR", {day: "numeric", month: "short"})));
  const sc = el("div", "score"); sc.append(el("b", "", r.score.toFixed(1)), el("i", "", "/10"));
  const hd = el("div", "rhd"); hd.append(el("h3", "", r.al.t), el("span", "", r.al.a)); body.append(top, hd);
  const tags = el("div", "rtags"); [m.c ? cname(m.c) : null, m.sc ? m.sc.name : null, m.dec ? m.dec + "s" : null, r.vocal ? vocalName(r.vocal) : null].filter(Boolean).forEach(t => tags.appendChild(el("span", "", t))); body.appendChild(tags);
  const rar = el("span", "rarity", ""); tags.appendChild(rar); albumMeta(r.al).then(x => { if (x && x.fans != null && rar.isConnected) { const t = tier7(x.fans); rar.textContent = t[1] + " · " + nf(x.fans) + " fans"; rar.classList.add("t" + t[2]); } }).catch(() => {});
  if (r.text) body.appendChild(el("p", "rtext", r.text));
  const side = el("div", "rside"); side.append(cv0, sc); c.append(side, body); return c;
}
function renderComptoir() {
  const v = $("v-comptoir"), st0 = v.scrollTop; v.textContent = "";
  const head = el("div", "pad ph"); head.append(el("div", "mono", "Avis /10"), el("h1", "", "Le Comptoir")); v.appendChild(head);
  const seg = el("div", "seg2 pad2");
  [["feed", "Fil général"], ["find", "Découverte précise"]].forEach(([id, lb]) => { const b = el("button", cView === id ? "on" : "", lb); b.type = "button"; b.addEventListener("click", () => { cView = id; renderComptoir(); }); seg.appendChild(b); }); v.appendChild(seg);
  const note = el("p", "honest pad", "Avis stockés sur cet appareil."); v.appendChild(note);
  const wr = el("button", "gold wide"); wr.type = "button"; wr.textContent = "Écrire un avis"; wr.addEventListener("click", openReviewPicker); v.appendChild(wr);
  let list = REV.slice();
  if (cView === "find") {
    const f = el("div", "rfilters"), mk = (key, label, opts) => { const s = el("select"); opts.forEach(([val, tx]) => { const o = el("option", "", tx); o.value = val; s.appendChild(o); }); s.value = CF[key]; s.setAttribute("aria-label", label); s.addEventListener("change", () => { CF[key] = s.value; renderComptoir(); }); const w = el("label", "sel"); w.append(el("i", "", label), s); f.appendChild(w); };
    mk("c", "Pays", [["", "Tous"], ...[...new Set(DOC.map(g => g.c))].map(c => [c, cname(c)]).sort((x, y) => x[1].localeCompare(y[1], "fr"))]);
    mk("g", "Genre", [["", "Tous"], ...DOC.map(g => [g.id, g.name]).sort((x, y) => x[1].localeCompare(y[1], "fr"))]);
    mk("dec", "Époque", [["", "Toutes"], ...[1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020].map(d => [String(d), d + "s"])]);
    mk("v", "Voix", VOCAL);
    v.appendChild(f);
    list = list.filter(r => { const m = revMeta(r); return (!CF.c || m.c === CF.c) && (!CF.g || (m.sc && m.sc.id === CF.g)) && (!CF.dec || String(m.dec) === CF.dec) && (!CF.v || r.vocal === CF.v); });
    list.sort((x, y) => revWeight(y) - revWeight(x));
    const h = el("div", "famhead"); h.append(el("i", "", "↓"), el("h2", "", "Mieux classés d'abord"), el("span", "", list.length + " avis")); v.appendChild(h);
  } else list.sort((x, y) => y.at - x.at);
  if (!list.length) v.appendChild(el("div", "empty", cView === "find" && REV.length ? "Aucun avis ne correspond à ces critères." : "Aucun avis pour l'instant."));
  list.forEach(r => v.appendChild(reviewCard(r)));
  if (cView === "find" && (CF.c || CF.g || CF.dec)) {
    const gsel = CF.g ? GEN_BY.get(CF.g) : null, gnames = gsel ? new Set(gsel.artists.map(key)) : null, gsc = gsel && gsel.scene;
    const cat = ARTISTS.filter(a => (!CF.c || a.c === CF.c) && (!gsel || (gsc ? gsc.pick(a) : gnames.has(key(a.n)))) && (!CF.dec || a.dec.includes(+CF.dec))).sort((x, y) => x.tier - y.tier).slice(0, 12);
    if (cat.length) { const h = el("div", "famhead"); h.append(el("i", "", "+"), el("h2", "", "Du catalogue, sans avis"), el("span", "", "à noter")); v.appendChild(h); cat.forEach(a => { const b = el("button", "lrow"); b.type = "button"; const d = el("div"); d.append(el("b", "", a.n), el("span", "", (COUNTRY[a.c] || a.c) + " · " + a.dec.map(x => x + "s").join(", "))); b.append(d, rar7(a)); b.addEventListener("click", () => openArtistPage(a)); v.appendChild(b); }); }
  }
  v.scrollTop = st0;
}
const rar7 = a => el("span", "rarity t" + (a.tier === 1 ? 1 : a.tier === 2 ? 2 : 3), tierLabel(a.tier));
function openReviewPicker() {
  const root = el("div"), top = el("div", "sh-top"), x = svgBtn("ib", ICON.down, "Fermer"); x.addEventListener("click", closeSheet); top.append(el("span"), x); root.appendChild(top);
  const b = el("div", "sh-body"); b.append(el("h1", "", "Quel disque ?"), el("p", "sub", "Cherche un album ou un artiste."));
  const s = el("label", "search"); s.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 5 5"/></svg>'; const inp = el("input"); inp.type = "search"; inp.placeholder = "Album ou artiste…"; s.appendChild(inp); b.appendChild(s);
  const out = el("div"); b.appendChild(out); let t = 0;
  inp.addEventListener("input", () => { clearTimeout(t); t = setTimeout(async () => {
    const q = inp.value.trim(); if (q.length < 2) { out.textContent = ""; return; } out.textContent = ""; out.appendChild(el("div", "empty", "Recherche…"));
    let list = []; try { list = itunesDown() ? await searchAlbumsDz(q) : await searchAlbums(q); } catch (e1) { try { list = await searchAlbumsDz(q); } catch (e2) { list = []; } }
    out.textContent = ""; if (!list.length) { out.appendChild(el("div", "empty", "Rien trouvé.")); return; }
    list.slice(0, 12).forEach(al => { const r = el("button", "lrow"); r.type = "button"; const d = el("div"); d.append(el("b", "", al.t), el("span", "", al.a + (al.year ? " · " + al.year : ""))); r.append(cov(al), d); r.addEventListener("click", () => openReview(al)); out.appendChild(r); });
  }, 400); });
  root.appendChild(b); openSheet(root);
}
function openReview(al) {
  const root = el("div"), top = el("div", "sh-top"), x = svgBtn("ib", ICON.down, "Fermer"); x.addEventListener("click", closeSheet); top.append(el("span"), x); root.appendChild(top);
  const b = el("div", "sh-body"), hd = el("div", "revhead"); hd.append(cov(al), (() => { const d = el("div"); d.append(el("h1", "", al.t), el("p", "art", al.a)); return d; })()); b.appendChild(hd);
  let score = 7.5, vocal = ""; const sc = el("div", "dial"), big = el("b", "", score.toFixed(1)); sc.append(big, el("i", "", "/10"));
  const rg = el("input"); rg.type = "range"; rg.min = 0; rg.max = 10; rg.step = .5; rg.value = score; rg.className = "slider"; rg.addEventListener("input", () => { score = +rg.value; big.textContent = score.toFixed(1); });
  b.append(sc, rg);
  const vs = el("div", "seg2 vs"); VOCAL.slice(1).forEach(([id, lb]) => { const bt = el("button", "", lb); bt.type = "button"; bt.addEventListener("click", () => { vocal = vocal === id ? "" : id; vs.querySelectorAll("button").forEach(z => z.classList.toggle("on", z === bt && vocal === id)); }); vs.appendChild(bt); });
  b.append(el("div", "mono mt", "Type de voix"), vs);
  const ta = el("textarea", "rta"); ta.placeholder = "Ton avis (quelques lignes suffisent)…"; ta.maxLength = 600; b.append(el("div", "mono mt", "Avis"), ta);
  const go2 = el("button", "gold wide"); go2.type = "button"; go2.textContent = "Publier"; go2.addEventListener("click", () => {
    const ri = rankInfo().i; REV.unshift({id: "r" + Date.now(), al: slim(al), score, vocal, text: ta.value.trim(), at: Date.now(), rk: ri}); sv("vb8:rev", REV.slice(0, 300));
    closeSheet(); toast("Avis publié · +15 XP"); renderComptoir(); renderProfile(); });
  b.appendChild(go2); root.appendChild(b); openSheet(root);
}

/* ---------- SHOP : vinyle physique, liens enseignes, envies physiques, suivi de prix saisi ---------- */
const inPW = al => PW.find(x => x.id === al.id);
function savePW() { sv("vb8:pw", PW); renderShop(); }
function addPW(al) { if (!inPW(al)) { PW.unshift({...slim(al), target: null, prices: []}); sv("vb8:pw", PW); toast("Ajouté à ta wishlist physique"); renderShop(); } else toast("Déjà dans ta wishlist physique"); }
const eur = n => n.toFixed(2).replace(".", ",") + " €";
function pwCard(it) {
  const c = el("article", "pw"), top = el("div", "pwtop"), d = el("div"); d.append(el("b", "", it.t), el("span", "", it.a)); top.append(cov(it), d);
  const best = it.prices.length ? it.prices.reduce((m, p) => p.price < m.price ? p : m) : null;
  const hit = best && it.target != null && best.price <= it.target;
  c.appendChild(top);
  if (best) { const p = el("div", "bestp" + (hit ? " hit" : "")); p.append(el("b", "", eur(best.price)), el("span", "", "meilleur prix saisi · " + best.shop + (hit ? " · objectif atteint" : ""))); c.appendChild(p); }
  c.appendChild(shopLinks(it.a + " " + it.t));
  const pl = el("div", "plist"); it.prices.slice().sort((x, y) => x.price - y.price).forEach(p => { const r = el("div", "pr"); r.append(el("span", "", p.shop), el("b", "", eur(p.price)), el("i", "", new Date(p.at).toLocaleDateString("fr-FR", {day: "numeric", month: "short"}))); const x = el("button", "", "×"); x.type = "button"; x.addEventListener("click", () => { it.prices = it.prices.filter(z => z !== p); savePW(); }); r.appendChild(x); pl.appendChild(r); }); c.appendChild(pl);
  const f = el("form", "pform"), sel = el("select"); SHOPS.forEach(([n]) => { const o = el("option", "", n); o.value = n; sel.appendChild(o); }); const o2 = el("option", "", "Autre"); o2.value = "Autre"; sel.appendChild(o2);
  const pi = el("input"); pi.type = "number"; pi.step = "0.01"; pi.min = "0"; pi.placeholder = "Prix vu (€)"; pi.inputMode = "decimal"; const ok = el("button", "", "Noter"); ok.type = "submit"; f.append(sel, pi, ok);
  f.addEventListener("submit", e => { e.preventDefault(); const n = parseFloat(pi.value); if (!(n > 0)) return; it.prices.push({shop: sel.value, price: n, at: Date.now()}); savePW(); }); c.appendChild(f);
  const g = el("div", "pform"), ti = el("input"); ti.type = "number"; ti.step = "0.01"; ti.min = "0"; ti.placeholder = "Prix objectif (€)"; ti.inputMode = "decimal"; if (it.target != null) ti.value = it.target; ti.addEventListener("change", () => { const n = parseFloat(ti.value); it.target = n > 0 ? n : null; savePW(); });
  const bought = el("button", "gold", "Acheté"); bought.type = "button"; bought.addEventListener("click", () => { PW = PW.filter(z => z.id !== it.id); if (!OWN.some(z => z.id === it.id)) OWN.unshift(slim(it)); sv("vb8:own", OWN); sv("vb8:pw", PW); toast("Ajouté à tes vinyles · +5 XP"); renderShop(); renderProfile(); });
  const rm = el("button", "", "Retirer"); rm.type = "button"; rm.addEventListener("click", () => { PW = PW.filter(z => z.id !== it.id); savePW(); });
  g.append(ti, bought, rm); c.appendChild(g); return c;
}
function renderShop() {
  const v = $("v-shop"), st0 = v.scrollTop; v.textContent = "";
  const head = el("div", "pad ph"); head.append(el("div", "mono", "Vinyle physique"), el("h1", "", "Shop")); v.appendChild(head);
  v.appendChild(el("p", "honest pad", "Prix saisis par toi · pas de flux en direct."));
  const s = el("label", "search"); s.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 5 5"/></svg>'; const inp = el("input"); inp.type = "search"; inp.placeholder = "Chercher un vinyle (artiste, album)…"; inp.id = "shopq"; s.appendChild(inp); v.appendChild(s);
  const res = el("div", "shopres"); v.appendChild(res); inp.addEventListener("input", () => { res.textContent = ""; const t = inp.value.trim(); if (t.length < 2) return; res.appendChild(el("div", "mono", "Chercher « " + t + " » chez")); res.appendChild(shopLinks(t)); });
  const h = el("div", "famhead"); h.append(el("i", "", "01"), el("h2", "", "Wishlist physique"), el("span", "", PW.length + " disque(s)")); v.appendChild(h);
  if (!PW.length) v.appendChild(el("div", "empty", "Wishlist vide."));
  PW.forEach(it => v.appendChild(pwCard(it)));
  const h2 = el("div", "famhead"); h2.append(el("i", "", "02"), el("h2", "", "Mes vinyles"), el("span", "", OWN.length + " possédé(s)")); v.appendChild(h2);
  if (OWN.length) { const sh = el("div", "shelf3"); OWN.forEach(al => { const b = el("button", "own"); b.type = "button"; b.appendChild(cov(al)); b.addEventListener("click", () => openAlbum(al, null, ctxList(OWN.slice()), OWN.indexOf(al))); sh.appendChild(b); }); v.appendChild(sh); } else v.appendChild(el("div", "empty", "Étagère vide."));
  v.scrollTop = st0;
}

/* ---------- PROFIL : passeport du collectionneur ---------- */
function renderProfile() {
  const v = $("v-profile"), st0 = v.scrollTop; v.textContent = "";
  const ri = rankInfo(), mk = new Date().toISOString().slice(0, 7), mp = (T.m && T.m[mk]) || 0;
  const head = el("div", "pad ph"); head.append(el("div", "mono", "PHØNO — Collector passport"), el("h1", "", "Profil")); v.appendChild(head);
  const card = el("section", "rankcard"), nm = el("input", "uname"); nm.value = PROF.name; nm.maxLength = 22; nm.setAttribute("aria-label", "Pseudo"); nm.addEventListener("change", () => { PROF.name = nm.value.trim() || "Collectionneur"; sv("vb8:prof", PROF); });
  const rt = el("div", "rkrow"); rt.append(rankBadge(ri.i), el("span", "xp", nf(ri.xp) + " XP")); card.append(nm, rt, el("h2", "rkname", ri.name));
  const bar = el("div", "xbar"); bar.appendChild(el("i")); bar.firstChild.style.width = Math.round(ri.pct * 100) + "%"; card.appendChild(bar);
  card.appendChild(el("p", "rknext", ri.next ? nf(ri.need) + " XP avant " + ri.next : "Rang maximum atteint"));
  const ms = el("div", "mstats"); [[mp, "écoutes ce mois"], [Math.min(100, Math.round(mp / 3)) + "%", "jalon 300 écoutes"], [T.finds.length, "trouvailles"]].forEach(([n, l]) => { const d = el("div"); d.append(el("b", "", String(n)), el("span", "", l)); ms.appendChild(d); }); card.appendChild(ms);
  v.appendChild(card);
  const seg = el("div", "seg2 pad2");
  [["pass", "Passeport"], ["coll", "Collection"], ["sync", "Synchro"]].forEach(([id, lb]) => { const b = el("button", ptab === id ? "on" : "", lb); b.type = "button"; b.addEventListener("click", () => { ptab = id; renderProfile(); }); seg.appendChild(b); }); v.appendChild(seg);
  const body = el("div", "pbody"); v.appendChild(body);
  if (ptab === "pass") {
    const h = el("div", "famhead"); h.append(el("i", "", "00"), el("h2", "", "Vitrine"), el("span", "", "favoris · scènes")); body.appendChild(h);
    if (favs.length) { const sh = el("div", "shelf3"); favs.slice(0, 6).forEach(al => { const b = el("button", "own"); b.type = "button"; b.appendChild(cov(al)); b.addEventListener("click", () => openAlbum(al, al.row, ctxList(favs.slice()), favs.indexOf(al))); sh.appendChild(b); }); body.appendChild(sh); } else body.appendChild(el("div", "empty", "Aucun favori épinglé."));
    const cnt = {}; T.scenes.forEach(id => { const s = SCENES.find(z => z.id === id); if (s) cnt[CLABEL[s.c]] = (cnt[CLABEL[s.c]] || 0) + 1; });
    const top = Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x]).slice(0, 5); if (top.length) { const r = el("div", "chips2"); top.forEach(c => r.appendChild(el("span", "", c + " · " + cnt[c]))); body.appendChild(r); }
    drawTrophy(body);
  } else if (ptab === "coll") drawColl(body);
  else {
    body.appendChild(el("p", "honest pad", "Connexion des comptes : pas encore branchée."));
    [["Deezer", "https://www.deezer.com/search/"], ["Spotify", "https://open.spotify.com/search/"], ["Apple Music", "https://music.apple.com/fr/search?term="]].forEach(([n, u]) => { const l = el("div", "syncrow"); l.append(el("b", "", n), el("span", "", "Non connecté")); const s2 = el("form", "pform"), i2 = el("input"); i2.placeholder = "Artiste ou album"; const g2 = el("button", "", "Ouvrir"); g2.type = "submit"; s2.append(i2, g2); s2.addEventListener("submit", e => { e.preventDefault(); if (i2.value.trim()) window.open(u + q8(i2.value.trim()), "_blank", "noopener"); }); l.appendChild(s2); body.appendChild(l); });
  }
  v.scrollTop = st0;
}
function renderColl() { renderProfile(); }
function renderTrophy() { renderProfile(); }

/* ---------- pochettes vivantes : micro-inclinaison, ombre dynamique, reflet satiné ---------- */
const TILT = ".sleeve .gart, .wtile .cov, .acard .cov, .sh-cov .cov, .own .cov, .find .cov, .rside .cov, .pwtop .cov, .lrow .cov, .surprise, .dk-sleeve .cov";
let tiltEl = null;
function untilt(t) { if (!t) return; t.classList.remove("tilting"); t.style.transform = ""; t.style.boxShadow = ""; }
function tiltAt(e) {
  const t = e.target.closest ? e.target.closest(TILT) : null;
  if (tiltEl && tiltEl !== t) untilt(tiltEl); tiltEl = t; if (!t || t.closest(".bin")) return;
  const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
  if (!t.querySelector(":scope > .sheen")) t.appendChild(el("i", "sheen"));
  t.classList.add("tilting"); t.style.setProperty("--mx", (x + .5) * 100 + "%"); t.style.setProperty("--my", (y + .5) * 100 + "%");
  t.style.transform = `perspective(700px) rotateX(${(-y * 9).toFixed(2)}deg) rotateY(${(x * 11).toFixed(2)}deg) scale(1.02)`;
  t.style.boxShadow = `${(-x * 16).toFixed(1)}px ${(16 - y * 8).toFixed(1)}px 34px rgba(0,0,0,.62)`;
}
document.addEventListener("pointermove", tiltAt, {passive: true});
document.addEventListener("pointerdown", tiltAt, {passive: true});
["pointerup", "pointercancel", "scroll"].forEach(ev => document.addEventListener(ev, () => { untilt(tiltEl); tiltEl = null; }, {passive: true, capture: true}));

/* ---------- navigation ---------- */
function go(v) {
  closeSheet(); closeDig(); if (v !== "home") stopAim();
  if (v !== "deck" && !(view === "deck" && v === prevView)) { closeWorld(false); const gp = $("genre"); if (gp) { gp.remove(); applyTheme(null); } }
  if (v === "deck" && view !== "deck") prevView = view; view = v;
  document.querySelectorAll(".view").forEach(s => s.classList.toggle("on", s.id === "v-" + v));
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.v === v));
  if (G) { if (v === "home" && !W.open && !$("genre")) G.start(); else G.stop(); }
  document.body.classList.toggle("indeck", v === "deck"); appRoot.dataset.view = v;
  if (v === "deck" && !P.al) renderDeckEmpty();
  if (v === "comptoir") renderComptoir();
  if (v === "shop") renderShop();
  if (v === "profile") renderProfile();
}
document.querySelectorAll("#tabs button").forEach(b => b.addEventListener("click", () => {
  if (b.dataset.v === view && W.open) { closeWorld(true); return; }
  if (b.dataset.v === view && $("genre")) { closeGenre(); return; }
  if (b.dataset.v === view) { const s = $("v-" + view); if (view === "home") { if (G) G.reset(); } else s.scrollTo({top: 0, behavior: "smooth"}); return; }
  go(b.dataset.v);
}));
function renderDeckEmpty() {
  const p = $("v-deck"); p.textContent = ""; const head = el("div", "pad ph dkh"); const cl = svgBtn("ib", ICON.down, "Fermer"); cl.addEventListener("click", () => go(prevView)); const hh = el("div"); hh.append(el("div", "mono", "Platine"), el("h1", "", "Sur la platine")); head.append(hh, cl); p.appendChild(head);
  const stage = el("div", "dk-stage2 idle"); stage.appendChild(regaDeck(null)); p.appendChild(stage);
  const e = el("div", "empty", "Aucun disque sur la platine.\nChoisis-en un dans un bac, ou laisse-toi surprendre."); p.appendChild(e);
  const b = el("button", "big dkgo"); b.type = "button"; b.innerHTML = "<span>Ouvrir le Bac Surprise</span>"; b.addEventListener("click", ev => { go("home"); openScene(SURPRISE, ev.clientX, ev.clientY); }); p.appendChild(b);
}
quickProbe(); renderHome(); renderExplore(); renderDeckEmpty(); renderProfile(); if (G) G.start();
if ("serviceWorker" in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(() => {});
window.__app = {S, W, go, P, openScene, openGenre, get aud() { return audio === audA ? "A" : "B"; }, audA, audB, closeWorld, openAlbum, playFrom, get G() { return G; }, get view() { return view; }};
