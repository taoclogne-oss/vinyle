/* =====================================================================
   MÉMOIRE DE L'APPAREIL (localStorage). Rien ne part sur un serveur, aucun pistage.
   · seen    : tout ce qui t'a été proposé (anti-boucle)
   · side    : disques mis de côté (consultables hors ligne)
   · crates  : tes bacs, partageables par lien
   · own / want : vinyles possédés (« Je l'ai en vinyle ») et wishlist physique
   · log     : journal d'écoute (passeport de la semaine)
   · resume  : où reprendre la lecture
   ⚠ Les clés « ph17:… » ne changent JAMAIS : tes données doivent survivre à toutes les versions.
   ===================================================================== */
import {ukey} from "./util";
import {t as T} from "../i18n/i18n";
import type {Album} from "./types";

export const KEY_PREFIX = "ph17:";
const P = KEY_PREFIX;
export const ld = <T>(k: string, d: T): T => { try { const v = JSON.parse(localStorage.getItem(P + k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
/* le compte en ligne (lot 4) suit les écritures pour garder sa copie à jour ; il ne bloque jamais une écriture */
let writeHook: ((k: string) => void) | null = null;
export const onWrite = (f: ((k: string) => void) | null) => { writeHook = f; };
const wrote = (k: string) => { if (writeHook) { try { writeHook(k); } catch (e) { /* */ } } };
export const sv = (k: string, v: unknown): boolean => { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) { return false; } wrote(k); return true; };
const raw = <T>(key: string, d: T): T => { try { const v = JSON.parse(localStorage.getItem(key) || "null"); return v == null ? d : v; } catch (e) { return d; } };

/* clé stable d'un album, quelle que soit la source (Apple, Deezer, curation) */
const strip = (t: unknown) => String(t || "").replace(/\s*[([][^)\]]*(remaster|edition|édition|deluxe|version|anniversary|expanded|mono|stereo|bonus)[^)\]]*[)\]]/gi, "").replace(/\s+-\s+(single|ep)$/i, "");
export const akey = (al: Pick<Album, "a" | "t">) => ukey(al.a) + "|" + ukey(strip(al.t));

/** version allégée d'un album pour le stockage */
export type Slim = Pick<Album, "id" | "t" | "a" | "cover" | "year" | "y0" | "url" | "src" | "genre" | "sc" | "c1" | "c2" | "p">;
export function slim(al: Album): Slim;
export function slim(al: Album | null | undefined): Slim | null | undefined;
export function slim(al: Album | null | undefined): Slim | null | undefined {
  return al && ({id: al.id, t: al.t, a: al.a, cover: al.cover || null, year: al.year || null, y0: al.y0 || null, url: al.url || null, src: al.src || null, genre: al.genre || null, sc: al.sc || null, c1: al.c1, c2: al.c2, p: al.p});
}

/* ---------- réglages ---------- */
export interface Settings { crackle: boolean; adv: number; dec: number | null; showSeen: boolean; name: string; [k: string]: unknown }
export const SET: Settings = Object.assign({crackle: true, adv: .35, dec: null, showSeen: false, name: ""}, ld("set", {}));
export const saveSet = () => sv("set", SET);

/* ---------- anti-boucle : ce qui a déjà été proposé ---------- */
const SEEN: Record<string, number> = ld("seen", {});
export const isSeen = (al: Pick<Album, "a" | "t">) => !!SEEN[akey(al)];
export function markSeen(al: Pick<Album, "a" | "t">) { const k = akey(al); if (!k || k === "|" || SEEN[k]) return; SEEN[k] = Date.now(); sv("seen", SEEN); }
export const seenCount = () => Object.keys(SEEN).length;
export function clearSeen() { Object.keys(SEEN).forEach(k => delete SEEN[k]); sv("seen", SEEN); }

/* ---------- abonnements (les écrans se redessinent quand la collection change) ---------- */
type What = "side" | "crates" | "vinyl" | "log" | "heart" | "review";
const subs = new Set<(what: What) => void>();
export const onChange = (fn: (what: What) => void) => { subs.add(fn); return () => subs.delete(fn); };
const emit = (what: What) => subs.forEach(fn => { try { fn(what); } catch (e) { /* un écran en erreur ne bloque pas les autres */ } });

/* ---------- mis de côté ---------- */
type Kept = Slim & {at?: number};
let SIDE: Kept[] = ld("side", []);
/* reprise des favoris des toutes premières versions (vb6 / vb7) */
const legacy = (): Album[] => raw<Album[]>("vb6:fav", []).concat(raw<Album[]>("vb7:wish", []));
if (!localStorage.getItem(P + "side")) { const seen = new Set<string>(); SIDE = legacy().filter(al => al && al.t && !seen.has(akey(al)) && seen.add(akey(al))).map(al => slim(al)).slice(0, 300); sv("side", SIDE); }
export const side = () => SIDE;
export const isSide = (al?: Album | null) => !!al && SIDE.some(x => akey(x) === akey(al));
export function toggleSide(al: Album) {
  const k = akey(al), i = SIDE.findIndex(x => akey(x) === k);
  if (i >= 0) SIDE.splice(i, 1); else { SIDE.unshift({...slim(al), at: Date.now()}); warmCover(al.cover); }
  sv("side", SIDE.slice(0, 400)); emit("side"); return i < 0;
}
/** pochette mise en cache par le service worker pour la consultation hors ligne */
export function warmCover(u?: string | null) { if (u && /^https:/.test(u)) { try { fetch(u, {mode: "no-cors"}).catch(() => {}); } catch (e) { /* hors ligne */ } } }

/* ---------- coups de cœur (un morceau précis d'un album, depuis la platine) ---------- */
/** morceau aimé : son numéro dans l'album (pour le relancer) et son titre */
export interface HeartTrack { i: number; t: string }
export type Heart = Slim & {tr: HeartTrack | null; at: number};
const HEARTS: Heart[] = ld<Heart[]>("heart", []);
const hkey = (al: Pick<Album, "a" | "t">, tr?: HeartTrack | null) => akey(al) + "#" + (tr ? ukey(tr.t) : "");
export const hearts = () => HEARTS;
export const isHeart = (al?: Album | null, tr?: HeartTrack | null) => !!al && HEARTS.some(x => hkey(x, x.tr) === hkey(al, tr));
/** ajoute / retire un coup de cœur ; renvoie true s'il vient d'être ajouté */
export function toggleHeart(al: Album, tr: HeartTrack | null) {
  const k = hkey(al, tr), i = HEARTS.findIndex(x => hkey(x, x.tr) === k);
  if (i >= 0) HEARTS.splice(i, 1); else { HEARTS.unshift({...slim(al), tr: tr ? {i: tr.i, t: tr.t} : null, at: Date.now()}); warmCover(al.cover); }
  sv("heart", HEARTS.slice(0, 1000)); emit("heart"); return i < 0;
}


/* ---------- avis (Communauté) : notes sur 10 + courte chronique, partagés par lien (aucun serveur) ---------- */
/** auteur d'un avis reçu : pseudo, grade et variété calculés sur SON téléphone (non vérifiables) */
export interface ReviewBy { name: string; grade: string; gi: number; v: number }
/** un avis sur un album (tr = null) ou sur un morceau ; by = null → c'est le mien */
export interface Review { id: string; a: string; t: string; tr: string | null; y: number | null; cover: string | null; al: Slim | null; note: number; text: string; at: number; by: ReviewBy | null; pub?: boolean }
export const REVIEW_MAX = 600;
const REVIEWS: Review[] = ld<Review[]>("reviews", []), RECEIVED: Review[] = ld<Review[]>("revin", []);
/** clé d'un avis : disque (artiste + titre) + morceau ; sert aussi d'identifiant dans la Communauté publique */
export const rkey = (x: Pick<Review, "a" | "t" | "tr">) => akey(x) + "#" + ukey(x.tr || "");
/** note ramenée entre 0 et 10, au demi-point */
export const clampNote = (n: unknown) => { const v = Math.round(Number(n) * 2) / 2; return isFinite(v) ? Math.max(0, Math.min(10, v)) : 0; };
export const myReviews = () => REVIEWS;
export const receivedReviews = () => RECEIVED;
/** mon avis sur ce disque / ce morceau (s'il existe) */
export const myReviewOf = (al: Pick<Album, "a" | "t">, tr: string | null = null) => REVIEWS.find(x => rkey(x) === rkey({a: al.a, t: al.t, tr})) || null;
/** tous les avis (miens + reçus) sur un album, morceaux compris */
export const reviewsFor = (al: Pick<Album, "a" | "t">) => REVIEWS.concat(RECEIVED).filter(x => akey(x) === akey(al)).sort((x, y) => y.at - x.at);
/** publie (ou met à jour) mon avis ; un seul avis par disque / par morceau */
export function saveReview(al: Album, tr: string | null, note: number, text: string): Review {
  const old = myReviewOf(al, tr);
  const r: Review = {id: old ? old.id : "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), a: al.a, t: al.t, tr: tr || null, y: Number(al.y0 || al.year) || null,
    cover: al.cover || null, al: slim(al), note: clampNote(note), text: String(text || "").trim().slice(0, REVIEW_MAX), at: Date.now(), by: null};
  if (old && old.pub) r.pub = true;
  if (old) REVIEWS.splice(REVIEWS.indexOf(old), 1);
  REVIEWS.unshift(r); sv("reviews", REVIEWS); emit("review"); return r;
}
/** publié (ou non) dans la Communauté publique */
export function setReviewPub(id: string, on: boolean) { const r = REVIEWS.find(x => x.id === id); if (r && !!r.pub !== on) { if (on) r.pub = true; else delete r.pub; sv("reviews", REVIEWS); emit("review"); } }
export function deleteReview(id: string) { const i = REVIEWS.findIndex(x => x.id === id); if (i >= 0) { REVIEWS.splice(i, 1); sv("reviews", REVIEWS); emit("review"); } }
/** ajoute un avis reçu par lien à mon fil (false s'il y était déjà) */
export function addReceived(r: Review): boolean {
  if (RECEIVED.some(x => x.id === r.id) || REVIEWS.some(x => x.id === r.id)) return false;
  RECEIVED.unshift(r); sv("revin", RECEIVED.slice(0, 500)); emit("review"); return true;
}
export function removeReceived(id: string) { const i = RECEIVED.findIndex(x => x.id === id); if (i >= 0) { RECEIVED.splice(i, 1); sv("revin", RECEIVED); emit("review"); } }
/** lien de partage d'un avis : tout est dans l'adresse (pas de photo, pour garder un lien court) */
export function reviewLink(r: Review, by: ReviewBy) {
  const d = {i: r.id, n: r.note, x: r.text, a: r.a, t: r.t, r: r.tr, y: r.y, b: {n: by.name, g: by.grade, k: by.gi, v: by.v}};
  return location.origin + location.pathname.replace(/[^/]*$/, "") + "#avis=" + b64u(JSON.stringify(d));
}
/** lit un lien d'avis (null si absent ou abîmé) ; tout est borné et nettoyé */
export function readReviewLink(hash: string | null | undefined): Review | null {
  const m = /#avis=([A-Za-z0-9_-]+)/.exec(hash || ""); if (!m) return null;
  try {
    const d = JSON.parse(ub64u(m[1])); if (!d || typeof d.a !== "string" || typeof d.t !== "string" || !d.a || !d.t) return null;
    const s = (v: unknown, n: number) => String(v == null ? "" : v).slice(0, n), b = d.b || {};
    return {id: s(d.i, 40) || "x" + Date.now().toString(36), a: s(d.a, 80), t: s(d.t, 120), tr: d.r ? s(d.r, 120) : null, y: +d.y || null, cover: null, al: null,
      note: clampNote(d.n), text: s(d.x, REVIEW_MAX), at: Date.now(), by: {name: s(b.n, 30) || T("Anonyme"), grade: s(b.g, 30) || "Débutant", gi: Math.max(0, Math.min(6, Math.round(+b.k || 0))), v: Math.max(0, Math.min(100, Math.round(+b.v || 0)))}};
  } catch (e) { return null; }
}

/* ---------- bacs ---------- */
export interface Crate { id: string; name: string; by: string; items: Slim[] }
let CRATES: Crate[] | null = ld<Crate[] | null>("crates", null);
if (!CRATES) { try { CRATES = (raw<{id: string; name: string; items?: Album[]}[]>("vb7:crates", []) || []).map(c => ({id: c.id, name: c.name, by: "", items: (c.items || []).map(x => slim(x))})); } catch (e) { CRATES = []; } sv("crates", CRATES); }
const CR = CRATES as Crate[];
export const crates = () => CR;
export function saveCrates() { sv("crates", CR); emit("crates"); }
export function newCrate(name: string, items: Album[] = [], by = "") { const c: Crate = {id: "c" + Date.now().toString(36), name: String(name).slice(0, 40), by: String(by || "").slice(0, 30), items: items.map(x => slim(x))}; CR.unshift(c); saveCrates(); return c; }
export function toggleInCrate(c: Crate, al: Album) { const k = akey(al), i = c.items.findIndex(x => akey(x) === k); if (i >= 0) c.items.splice(i, 1); else c.items.unshift(slim(al)); saveCrates(); return i < 0; }

/* lien de partage d'un bac : tout est dans l'adresse, aucun serveur */
const b64u = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const ub64u = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));
export interface SharedCrate { name: string; by: string; items: {a: string; t: string; y0: number | null; year: number | null}[] }
export function crateLink(c: Pick<Crate, "name" | "by" | "items">) {
  const data = {n: c.name, b: SET.name || c.by || "", i: c.items.slice(0, 40).map(x => [x.a, x.t, x.year || x.y0 || 0])};
  return location.origin + location.pathname.replace(/[^/]*$/, "") + "#bac=" + b64u(JSON.stringify(data));
}
export function readCrateLink(hash: string | null | undefined): SharedCrate | null {
  const m = /#bac=([A-Za-z0-9_-]+)/.exec(hash || ""); if (!m) return null;
  try { const d = JSON.parse(ub64u(m[1])); if (!d || !Array.isArray(d.i)) return null;
    return {name: String(d.n || T("Bac partagé")).slice(0, 40), by: String(d.b || "").slice(0, 30), items: (d.i as unknown[]).slice(0, 40).filter((x): x is unknown[] => Array.isArray(x) && !!x[0] && !!x[1]).map(x => ({a: String(x[0]).slice(0, 80), t: String(x[1]).slice(0, 80), y0: +(x[2] as number) || null, year: +(x[2] as number) || null}))};
  } catch (e) { return null; }
}

/* ---------- vinyles : possédés + wishlist physique ---------- */
/** édition précise d'un vinyle (pressage Discogs) */
export interface VinylEdition { id: number; y: number | null; c: string; label: string; catno: string; fmt: string; tags?: string[] }
export type Owned = Slim & {ed?: VinylEdition | null; at?: number};
/** dernier prix Discogs observé pour l'édition recherchée (low = plus bas prix, n = exemplaires en vente) */
export interface WantSeen { low: number | null; n: number; at: number; under?: boolean }
/** alerte déclenchée : sous le prix visé, ou remis en vente ; seen = déjà vue par l'utilisateur */
export interface WantHit { kind: "price" | "restock"; low: number | null; at: number; seen: boolean }
export type Wanted = Slim & {target: number | null; ed?: VinylEdition | null; at?: number;
  /** prévenir si l'édition est remise en vente */
  restock?: boolean; last?: WantSeen | null; hit?: WantHit | null};
/** édition enregistrée (les anciennes versions pouvaient stocker autre chose : on ne garde que les éditions valides) */
export const editionOf = (it?: {ed?: unknown} | null): VinylEdition | null => { const e = it && it.ed as VinylEdition | null; return e && typeof e === "object" && typeof e.id === "number" ? e : null; };
let OWN: Owned[] | null = ld<Owned[] | null>("own", null), WANT: Wanted[] | null = ld<Wanted[] | null>("want", null);
if (!OWN) { try { OWN = (raw<Album[]>("vb8:own", []) || []).map(x => slim(x)); } catch (e) { OWN = []; } sv("own", OWN); }
if (!WANT) { try { WANT = (raw<(Album & {target?: number})[]>("vb8:pw", []) || []).map(x => ({...slim(x), target: x.target || null})); } catch (e) { WANT = []; } sv("want", WANT); }
const OW = OWN as Owned[], WA = WANT as Wanted[];
export const owned = () => OW;
export const wanted = () => WA;
export const isOwned = (al?: Album | null) => !!al && OW.some(x => akey(x) === akey(al));
export const isWanted = (al?: Album | null) => !!al && WA.some(x => akey(x) === akey(al));
export function toggleOwned(al: Album, edition?: VinylEdition | null) {
  const k = akey(al), i = OW.findIndex(x => akey(x) === k);
  if (i >= 0) OW.splice(i, 1); else { OW.unshift({...slim(al), ed: edition || null, at: Date.now()}); const j = WA.findIndex(x => akey(x) === k); if (j >= 0) WA.splice(j, 1); }
  sv("own", OW); sv("want", WA); emit("vinyl"); return i < 0;
}
export function toggleWanted(al: Album) {
  const k = akey(al), i = WA.findIndex(x => akey(x) === k);
  if (i >= 0) WA.splice(i, 1); else WA.unshift({...slim(al), target: null, at: Date.now()});
  sv("want", WA); emit("vinyl"); return i < 0;
}
export const ownedEntry = (al?: Album | null) => al ? OW.find(x => akey(x) === akey(al)) || null : null;
export const wantedEntry = (al?: Album | null) => al ? WA.find(x => akey(x) === akey(al)) || null : null;
/** « Je l'ai — cette édition » : ajoute le disque (et le sort de la wishlist) ou change son édition */
export function setOwnedEdition(al: Album, ed: VinylEdition) {
  const it = ownedEntry(al);
  if (it) it.ed = ed;
  else { OW.unshift({...slim(al), ed, at: Date.now()}); const j = WA.findIndex(x => akey(x) === akey(al)); if (j >= 0) WA.splice(j, 1); }
  sv("own", OW); sv("want", WA); emit("vinyl");
}
/** « Wishlist — cette édition » : ajoute le disque à la wishlist ou change l'édition recherchée */
export function setWantedEdition(al: Album, ed: VinylEdition) {
  const it = wantedEntry(al);
  if (it) it.ed = ed; else WA.unshift({...slim(al), target: null, ed, at: Date.now()});
  sv("want", WA); emit("vinyl");
}
/** import (Discogs) : ajoute ce qui manque, ne supprime jamais rien ; complète l'édition si elle n'était pas précisée.
 *  Un disque possédé sort de la wishlist (comme « Je l'ai ») ; un disque déjà possédé n'entre pas dans la wishlist. */
export function mergeVinyl(own: Owned[], want: Wanted[]): {own: number; want: number} {
  let o = 0, w = 0;
  own.forEach(it => {
    const k = akey(it), cur = OW.find(x => akey(x) === k);
    if (cur) { if (!editionOf(cur) && it.ed) cur.ed = it.ed; }
    else { OW.push(it); o++; }
    const j = WA.findIndex(x => akey(x) === k); if (j >= 0) WA.splice(j, 1);
  });
  want.forEach(it => {
    const k = akey(it);
    if (OW.some(x => akey(x) === k)) return;
    const cur = WA.find(x => akey(x) === k);
    if (cur) { if (!editionOf(cur) && it.ed) cur.ed = it.ed; }
    else { WA.push(it); w++; }
  });
  OW.sort((a, b) => (b.at || 0) - (a.at || 0)); WA.sort((a, b) => (b.at || 0) - (a.at || 0));
  sv("own", OW); sv("want", WA); emit("vinyl");
  return {own: o, want: w};
}
/** met à jour les infos d'alerte d'un disque de la wishlist (prévenir si remis en vente, dernier prix vu, alerte) */
export function patchWanted(al: Pick<Album, "a" | "t">, patch: Partial<Pick<Wanted, "restock" | "last" | "hit">>, quiet = false) {
  const it = WA.find(x => akey(x) === akey(al)); if (!it) return;
  Object.assign(it, patch); sv("want", WA); if (!quiet) emit("vinyl");
}
export function setTarget(al: Album, v: number) {
  const it = WA.find(x => akey(x) === akey(al)); if (!it) return;
  it.target = v > 0 ? v : null;
  if (it.last) delete it.last.under;              // nouveau prix visé : on réévalue à la prochaine vérification
  if (it.hit && it.hit.kind === "price") it.hit = null;
  sv("want", WA); emit("vinyl");
}

/* ---------- journal d'écoute (passeport hebdomadaire) ---------- */
export interface LogEntry { k: string; t: number; a: string; al: string; cover: string | null; y: number | null; c: string | null; sc: string | null; g: string | null }
export interface PlayInfo { y?: number | null; c?: string | null; sc?: string | null; g?: string | null }
let LOG: LogEntry[] = ld("log", []);
export function logPlay(al: Album, info: PlayInfo) {
  const k = akey(al), now = Date.now();
  if (LOG.length && LOG[0].k === k && now - LOG[0].t < 3 * 3600e3) return;   // même disque, même session : une seule entrée
  LOG.unshift({k, t: now, a: al.a, al: al.t, cover: al.cover || null, y: info.y || null, c: info.c || null, sc: info.sc || null, g: info.g || null});
  LOG = LOG.slice(0, 1500); sv("log", LOG); emit("log");
}
export const log = () => LOG;
export function weekBounds(d = new Date()): [Date, Date] {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()), dow = (x.getDay() + 6) % 7;
  const a = new Date(+x - dow * 864e5), b = new Date(+a + 7 * 864e5); return [a, b];
}
export function weekStats(d = new Date()) {
  const [a, b] = weekBounds(d), inW = LOG.filter(e => e.t >= +a && e.t < +b), before = LOG.filter(e => e.t < +a);
  const uniq = <T>(f: (e: LogEntry) => T | null | undefined) => [...new Set(inW.map(f).filter((x): x is T => !!x))];
  const known = new Set(before.flatMap(e => [e.sc, e.g].filter(Boolean)));
  const genres = uniq(e => e.sc || e.g), fresh = genres.filter(g => !known.has(g));
  return {from: a, to: new Date(+b - 1), n: inW.length, countries: uniq(e => e.c), decades: uniq(e => e.y ? Math.floor(e.y / 10) * 10 : null).sort(), genres, fresh, items: inW};
}

/* ---------- exploration de l'Atlas (pour le passeport et l'XP) ---------- */
/** genres mondiaux et scènes ouverts (avec la date), pays visités, vols en mode Avion */
export interface Explore { g: Record<string, number>; sc: Record<string, number>; c: Record<string, number>; fl: number; stops: number }
const EXP: Explore = Object.assign({g: {}, sc: {}, c: {}, fl: 0, stops: 0}, ld<Partial<Explore>>("explore", {}));
export const explore = () => EXP;
/** une fiche de genre (g) ou de scène (sc) ouverte dans l'Atlas, avec son pays */
export function markExplore(o: {g?: string; sc?: string; c?: string | null}) {
  const now = Date.now(); let changed = false;
  if (o.g && !EXP.g[o.g]) { EXP.g[o.g] = now; changed = true; }
  if (o.sc && !EXP.sc[o.sc]) { EXP.sc[o.sc] = now; changed = true; }
  if (o.c && !EXP.c[o.c]) { EXP.c[o.c] = now; changed = true; }
  if (changed) { sv("explore", EXP); emit("log"); }
}
/** un vol en mode Avion (n escales) */
export function markFlight(n: number) { EXP.fl++; EXP.stops += n; sv("explore", EXP); emit("log"); }

/** nombre d'avis écrits (onglet Communauté, à venir : clé ph17:reviews) */
export const reviewCount = () => REVIEWS.length;

/* ---------- profil (sur cet appareil) ---------- */
/** photo = petite image (256 px) gardée sur le téléphone ; le pseudo est aussi la signature des bacs partagés (SET.name) */
export interface Profile { bio: string; status: string; photo: string | null }
const PROFILE: Profile = Object.assign({bio: "", status: "", photo: null}, ld<Partial<Profile>>("profile", {}));
export const profile = () => PROFILE;
export function saveProfile(p: Partial<Profile> & {name?: string}) {
  if (p.name !== undefined) { SET.name = String(p.name).trim().slice(0, 30); saveSet(); }
  if (p.bio !== undefined) PROFILE.bio = String(p.bio).slice(0, 160);
  if (p.status !== undefined) PROFILE.status = String(p.status).slice(0, 60);
  if (p.photo !== undefined) PROFILE.photo = p.photo;
  return sv("profile", PROFILE);
}

/* ---------- premier lancement : écran d'accueil, installation, visite guidée (clé ph17:onboarding) ---------- */
export interface Onboarding { seen: boolean; at: number; install: "later" | "tuto" | null; tour: "done" | "skipped" | "left" | null }
export const ONB: Onboarding = Object.assign({seen: false, at: 0, install: null, tour: null}, ld<Partial<Onboarding>>("onboarding", {}));
export function saveOnb(p: Partial<Onboarding>) { Object.assign(ONB, p); return sv("onboarding", ONB); }
/** ce téléphone a-t-il déjà des disques à toi ? (sur iPhone, l'app installée démarre avec sa propre mémoire : on prévient) */
export const hasUserData = () => HEARTS.length + SIDE.length + OW.length + WA.length + CR.length + REVIEWS.length + LOG.length > 0;

/* ---------- sauvegarde : exporter / importer toutes tes données (clés « ph17: » seulement) ---------- */
export const BACKUP_KIND = "phono-sauvegarde";
export function exportData() {
  const data: Record<string, unknown> = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k || !k.startsWith(P)) continue; try { data[k] = JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { data[k] = localStorage.getItem(k); } }
  return {kind: BACKUP_KIND, v: 1, at: new Date().toISOString(), data};
}
/** vérifie une sauvegarde (rien n'est écrit) : nombre de clés valides, ou une erreur lisible */
export function checkBackup(x: unknown): {ok: true; keys: string[]} | {ok: false; why: string} {
  const b = x as {kind?: string; data?: Record<string, unknown>};
  if (!b || typeof b !== "object" || b.kind !== BACKUP_KIND || !b.data || typeof b.data !== "object") return {ok: false, why: T("Ce fichier n'est pas une sauvegarde Tuneaway.")};
  const keys = Object.keys(b.data).filter(k => k.startsWith(P));
  if (!keys.length) return {ok: false, why: T("La sauvegarde est vide.")};
  return {ok: true, keys};
}
/** remplace tes données par celles de la sauvegarde (clés ph17: seulement) ; l'app se recharge ensuite */
export function importData(x: unknown): number {
  const c = checkBackup(x); if (!c.ok) throw new Error(c.why);
  const data = (x as {data: Record<string, unknown>}).data;
  c.keys.forEach(k => localStorage.setItem(k, JSON.stringify(data[k])));
  wrote("*");
  return c.keys.length;
}

/* ---------- reprise de lecture ---------- */
/** t = position (s) ; d = durée de la piste (s), absente dans les reprises écrites par la v18 */
export interface Resume { al: Slim & {dzId?: unknown; appleId?: unknown; cc?: unknown}; i: number; t: number; d?: number; side: number; ctx: unknown; queue: Slim[]; at?: number }
export const RESUME_DAYS = 45;
export const loadResume = (): Resume | null => { const r = ld<Resume | null>("resume", null); return r && Date.now() - (r.at || 0) < RESUME_DAYS * 864e5 ? r : null; };
export const saveResume = (r: Resume) => sv("resume", {...r, at: Date.now()});
export const clearResume = () => { try { localStorage.removeItem(P + "resume"); } catch (e) { /* */ } };
