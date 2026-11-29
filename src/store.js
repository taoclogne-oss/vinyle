"use strict";
/* =====================================================================
   MÉMOIRE DE L'APPAREIL (localStorage). Rien ne part sur un serveur, aucun pistage.
   · seen    : tout ce qui t'a été proposé (anti-boucle)
   · side    : disques mis de côté (consultables hors ligne)
   · crates  : tes bacs, partageables par lien
   · vinyl   : vinyles possédés (« Je l'ai en vinyle ») et wishlist physique
   · log     : journal d'écoute (passeport de la semaine)
   · resume  : où reprendre la lecture
   ===================================================================== */
import {ukey} from "./util.js";

const P = "ph17:";
export const ld = (k, d) => { try { const v = JSON.parse(localStorage.getItem(P + k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
export const sv = (k, v) => { try { localStorage.setItem(P + k, JSON.stringify(v)); return true; } catch (e) { return false; } };

/* clé stable d'un album, quelle que soit la source (Apple, Deezer, curation) */
const strip = t => String(t || "").replace(/\s*[([][^)\]]*(remaster|edition|édition|deluxe|version|anniversary|expanded|mono|stereo|bonus)[^)\]]*[)\]]/gi, "").replace(/\s+-\s+(single|ep)$/i, "");
export const akey = al => ukey(al.a) + "|" + ukey(strip(al.t));

/* version allégée d'un album pour le stockage */
export const slim = al => al && ({id: al.id, t: al.t, a: al.a, cover: al.cover || null, year: al.year || null, y0: al.y0 || null, url: al.url || null, src: al.src || null, genre: al.genre || null, sc: al.sc || null, c1: al.c1, c2: al.c2, p: al.p});

/* ---------- réglages ---------- */
export const SET = Object.assign({crackle: true, adv: .35, dec: null, showSeen: false, name: ""}, ld("set", {}));
export const saveSet = () => sv("set", SET);

/* ---------- anti-boucle : ce qui a déjà été proposé ---------- */
const SEEN = ld("seen", {});
export const isSeen = al => !!SEEN[akey(al)];
export function markSeen(al) { const k = akey(al); if (!k || k === "|" || SEEN[k]) return; SEEN[k] = Date.now(); sv("seen", SEEN); }
export const seenCount = () => Object.keys(SEEN).length;
export function clearSeen() { Object.keys(SEEN).forEach(k => delete SEEN[k]); sv("seen", SEEN); }

/* ---------- mis de côté ---------- */
let SIDE = ld("side", []);
const legacy = () => { try { const f = JSON.parse(localStorage.getItem("vb6:fav") || "[]"), w = JSON.parse(localStorage.getItem("vb7:wish") || "[]"); return f.concat(w); } catch (e) { return []; } };
if (!localStorage.getItem(P + "side")) { const seen = new Set(); SIDE = legacy().filter(al => al && al.t && !seen.has(akey(al)) && seen.add(akey(al))).map(slim).slice(0, 300); sv("side", SIDE); }
const subs = new Set();
export const onChange = fn => { subs.add(fn); return () => subs.delete(fn); };
const emit = what => subs.forEach(fn => { try { fn(what); } catch (e) { /* */ } });
export const side = () => SIDE;
export const isSide = al => !!al && SIDE.some(x => akey(x) === akey(al));
export function toggleSide(al) {
  const k = akey(al), i = SIDE.findIndex(x => akey(x) === k);
  if (i >= 0) SIDE.splice(i, 1); else { SIDE.unshift({...slim(al), at: Date.now()}); warmCover(al.cover); }
  sv("side", SIDE.slice(0, 400)); emit("side"); return i < 0;
}
/* pochette mise en cache par le service worker pour la consultation hors ligne */
export function warmCover(u) { if (u && /^https:/.test(u)) { try { fetch(u, {mode: "no-cors"}).catch(() => {}); } catch (e) { /* */ } } }

/* ---------- bacs ---------- */
let CRATES = ld("crates", null);
if (!CRATES) { try { CRATES = (JSON.parse(localStorage.getItem("vb7:crates") || "[]") || []).map(c => ({id: c.id, name: c.name, by: "", items: (c.items || []).map(slim)})); } catch (e) { CRATES = []; } sv("crates", CRATES); }
export const crates = () => CRATES;
export function saveCrates() { sv("crates", CRATES); emit("crates"); }
export function newCrate(name, items = [], by = "") { const c = {id: "c" + Date.now().toString(36), name: String(name).slice(0, 40), by: String(by || "").slice(0, 30), items: items.map(slim)}; CRATES.unshift(c); saveCrates(); return c; }
export function toggleInCrate(c, al) { const k = akey(al), i = c.items.findIndex(x => akey(x) === k); if (i >= 0) c.items.splice(i, 1); else c.items.unshift(slim(al)); saveCrates(); return i < 0; }

/* lien de partage d'un bac : tout est dans l'adresse, aucun serveur */
const b64u = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const ub64u = s => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));
export function crateLink(c) {
  const data = {n: c.name, b: SET.name || c.by || "", i: c.items.slice(0, 40).map(x => [x.a, x.t, x.year || x.y0 || 0])};
  return location.origin + location.pathname.replace(/[^/]*$/, "") + "#bac=" + b64u(JSON.stringify(data));
}
export function readCrateLink(hash) {
  const m = /#bac=([A-Za-z0-9_-]+)/.exec(hash || ""); if (!m) return null;
  try { const d = JSON.parse(ub64u(m[1])); if (!d || !Array.isArray(d.i)) return null;
    return {name: String(d.n || "Bac partagé").slice(0, 40), by: String(d.b || "").slice(0, 30), items: d.i.slice(0, 40).filter(x => Array.isArray(x) && x[0] && x[1]).map(x => ({a: String(x[0]).slice(0, 80), t: String(x[1]).slice(0, 80), y0: +x[2] || null, year: +x[2] || null}))};
  } catch (e) { return null; }
}

/* ---------- vinyles : possédés + wishlist physique ---------- */
let OWN = ld("own", null), WANT = ld("want", null);
if (!OWN) { try { OWN = (JSON.parse(localStorage.getItem("vb8:own") || "[]") || []).map(slim); } catch (e) { OWN = []; } sv("own", OWN); }
if (!WANT) { try { WANT = (JSON.parse(localStorage.getItem("vb8:pw") || "[]") || []).map(x => ({...slim(x), target: x.target || null})); } catch (e) { WANT = []; } sv("want", WANT); }
export const owned = () => OWN;
export const wanted = () => WANT;
export const isOwned = al => !!al && OWN.some(x => akey(x) === akey(al));
export const isWanted = al => !!al && WANT.some(x => akey(x) === akey(al));
export function toggleOwned(al, edition) {
  const k = akey(al), i = OWN.findIndex(x => akey(x) === k);
  if (i >= 0) OWN.splice(i, 1); else { OWN.unshift({...slim(al), ed: edition || null, at: Date.now()}); const j = WANT.findIndex(x => akey(x) === k); if (j >= 0) WANT.splice(j, 1); }
  sv("own", OWN); sv("want", WANT); emit("vinyl"); return i < 0;
}
export function toggleWanted(al) {
  const k = akey(al), i = WANT.findIndex(x => akey(x) === k);
  if (i >= 0) WANT.splice(i, 1); else WANT.unshift({...slim(al), target: null, at: Date.now()});
  sv("want", WANT); emit("vinyl"); return i < 0;
}
export function setTarget(al, v) { const it = WANT.find(x => akey(x) === akey(al)); if (it) { it.target = v > 0 ? v : null; sv("want", WANT); emit("vinyl"); } }

/* ---------- journal d'écoute (passeport hebdomadaire) ---------- */
let LOG = ld("log", []);
export function logPlay(al, info) {
  const k = akey(al), now = Date.now();
  if (LOG.length && LOG[0].k === k && now - LOG[0].t < 3 * 3600e3) return;   // même disque, même session : une seule entrée
  LOG.unshift({k, t: now, a: al.a, al: al.t, cover: al.cover || null, y: info.y || null, c: info.c || null, sc: info.sc || null, g: info.g || null});
  LOG = LOG.slice(0, 1500); sv("log", LOG); emit("log");
}
export const log = () => LOG;
export function weekBounds(d = new Date()) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()), dow = (x.getDay() + 6) % 7;
  const a = new Date(x - dow * 864e5), b = new Date(+a + 7 * 864e5); return [a, b];
}
export function weekStats(d = new Date()) {
  const [a, b] = weekBounds(d), inW = LOG.filter(e => e.t >= +a && e.t < +b), before = LOG.filter(e => e.t < +a);
  const uniq = f => [...new Set(inW.map(f).filter(Boolean))];
  const known = new Set(before.flatMap(e => [e.sc, e.g].filter(Boolean)));
  const genres = uniq(e => e.sc || e.g), fresh = genres.filter(g => !known.has(g));
  return {from: a, to: new Date(+b - 1), n: inW.length, countries: uniq(e => e.c), decades: uniq(e => e.y ? Math.floor(e.y / 10) * 10 : null).sort(), genres, fresh, items: inW};
}

/* ---------- reprise de lecture ---------- */
export const loadResume = () => { const r = ld("resume", null); return r && Date.now() - r.at < 45 * 864e5 ? r : null; };
export const saveResume = r => sv("resume", {...r, at: Date.now()});
export const clearResume = () => { try { localStorage.removeItem(P + "resume"); } catch (e) { /* */ } };
