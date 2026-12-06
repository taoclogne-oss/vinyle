/* =====================================================================
   DISCOGS — compte lié de la personne (via le relais Supabase, voir tools/supabase/functions/discogs).
   · Lier : on part sur Discogs (« autoriser Tuneaway ? »), puis l'appli vient chercher son « pass »
     avec un code tiré au hasard (marche aussi quand l'iPhone ouvre Discogs dans une fenêtre à part).
   · Le pass est le jeton Discogs chiffré par le relais : le téléphone le garde, mais il ne sert
     qu'à travers le relais. Rangé sous « ph17auth: » : jamais dans la sauvegarde exportée.
   · Synchroniser : collection Discogs → Mes vinyles, wantlist → Wishlist (ajouts seulement, rien n'est effacé).
   · Synchro automatique (06/12) dans les deux sens, ajouts seulement : à l'ouverture si la dernière a plus de 6 h,
     et les disques ajoutés dans Tuneaway AVEC une édition Discogs partent vers Discogs (réglable : link.auto).
     « Déjà vus » (ph17auth:dgsk) = éditions déjà présentes des deux côtés : un disque retiré d'un côté n'est jamais
     ré-ajouté par la synchro (ni retiré dans Tuneaway puis ré-importé, ni retiré sur Discogs puis renvoyé).
   · Envoyer : ajouter une édition à sa collection ou à sa wantlist Discogs.
   ===================================================================== */
import {dGet, RELAY_FN, setDiscogsPass} from "./discogs";
import {mergeVinyl, owned, wanted, editionOf, type Owned, type Wanted, type VinylEdition} from "../core/store";

type Json = Record<string, unknown> & {[k: string]: any};   // eslint-disable-line @typescript-eslint/no-explicit-any
export interface DgsLink { pass: string; user: string; at: number; sync?: number; auto?: boolean }
const KEY = "ph17auth:discogs", PEND = "ph17auth:dgsn", PEND_MIN = 15, KNOWN = "ph17auth:dgsk";
/** éditions Discogs déjà vues ou envoyées (c : collection, w : wantlist) */
export interface Known { c: number[]; w: number[] }
/** synchro automatique : toutes les 6 h au plus (règle Discogs : données de moins de 6 h) ; 20 envois au plus par passage */
export const AUTO_EVERY = 6 * 3600e3, PUSH_MAX = 20;

const read = <T>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) || "null") as T | null; } catch (e) { return null; } };
let link: DgsLink | null = read<DgsLink>(KEY);
setDiscogsPass(link ? link.pass : null);
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => { try { f(); } catch (e) { /* écran fermé */ } });
function save(l: DgsLink | null) {
  link = l;
  try { if (l) localStorage.setItem(KEY, JSON.stringify(l)); else localStorage.removeItem(KEY); } catch (e) { /* plein */ }
  setDiscogsPass(l ? l.pass : null); emit();
}

/** liaison possible (relais configuré) */
export const dgsReady = () => !!RELAY_FN;
/** compte Discogs lié sur cet appareil (relu à chaque fois : un autre onglet a pu lier entre-temps) */
export function dgsLink(): DgsLink | null {
  const l = read<DgsLink>(KEY);
  if ((l && l.pass) !== (link && link.pass)) { link = l; setDiscogsPass(l ? l.pass : null); }
  return link;
}
export const onDgs = (f: () => void) => { subs.add(f); return () => subs.delete(f); };
/** liaison commencée il y a moins de 15 min (on attend le retour de Discogs) */
export function dgsPending(): boolean {
  const p = read<{n: string; at: number}>(PEND);
  return !!p && Date.now() - p.at < PEND_MIN * 60e3;
}

/** adresse qui lance la liaison sur Discogs (garde le code tiré au hasard pour récupérer le pass ensuite) */
export function dgsStartUrl(back = location.origin + location.pathname): string {
  const b = new Uint8Array(24); crypto.getRandomValues(b);
  const n = Array.from(b, x => "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"[x & 63]).join("");
  try { localStorage.setItem(PEND, JSON.stringify({n, at: Date.now()})); } catch (e) { /* plein */ }
  return RELAY_FN + "/oauth/start?n=" + n + "&back=" + encodeURIComponent(back);
}
/** vient chercher le pass après l'autorisation sur Discogs ; true si le compte vient d'être lié */
export async function dgsClaim(): Promise<boolean> {
  const p = read<{n: string; at: number}>(PEND);
  if (!p || !RELAY_FN) return false;
  if (Date.now() - p.at > PEND_MIN * 60e3) { localStorage.removeItem(PEND); return false; }
  try {
    const r = await fetch(RELAY_FN + "/oauth/claim?n=" + encodeURIComponent(p.n));
    if (!r.ok) return false;
    const j = await r.json() as {pass?: string; user?: string};
    if (!j.pass || !j.user) return false;
    localStorage.removeItem(PEND);
    save({pass: j.pass, user: j.user, at: Date.now()});
    return true;
  } catch (e) { return false; }
}
export function dgsCancelPending() { try { localStorage.removeItem(PEND); } catch (e) { /* */ } emit(); }
/** oublie l'accès sur cet appareil (les disques importés restent) */
export function dgsUnlink() { save(null); try { localStorage.removeItem(KNOWN); } catch (e) { /* */ } }
/** envoyer aussi les ajouts faits dans Tuneaway vers Discogs (oui par défaut) */
export const dgsAuto = () => { const l = dgsLink(); return !!l && l.auto !== false; };
export function setDgsAuto(on: boolean) { const l = dgsLink(); if (l) save({...l, auto: on}); }
const readKnown = (): Known | null => { const k = read<Known>(KNOWN); return k && Array.isArray(k.c) && Array.isArray(k.w) ? k : null; };
const saveKnown = (k: Known) => { try { localStorage.setItem(KNOWN, JSON.stringify(k)); } catch (e) { /* plein */ } };

/** disques Tuneaway à envoyer : ceux qui ont une édition Discogs, ni déjà vus/envoyés, ni déjà sur Discogs */
export function toPush(own: Owned[], want: Wanted[], known: Known, remote: Known = {c: [], w: []}, max = PUSH_MAX): Known {
  const kc = new Set([...known.c, ...remote.c]), kw = new Set([...known.w, ...remote.w]);
  const c: number[] = [], w: number[] = [];
  own.forEach(it => { const e = editionOf(it); if (e && !kc.has(e.id) && !c.includes(e.id)) c.push(e.id); });
  want.forEach(it => { const e = editionOf(it); if (e && !kw.has(e.id) && !kc.has(e.id) && !c.includes(e.id) && !w.includes(e.id)) w.push(e.id); });
  const nc = c.slice(0, max);
  return {c: nc, w: w.slice(0, Math.max(0, max - nc.length))};
}
let pushing = false;
/** envoie vers Discogs ce qui manque (ajouts seulement) ; renvoie le nombre envoyé. S'arrête à la première erreur. */
async function pushList(l: DgsLink, list: Known, known: Known): Promise<{c: number; w: number}> {
  const u = encodeURIComponent(l.user); let c = 0, w = 0;
  try {
    for (const id of list.c) {
      /* déjà dans la collection Discogs (ajouté sur le site entre-temps) : on ne crée pas de doublon */
      const have = await dGet(`users/${u}/collection/releases/${id}`, {pass: l.pass}).catch(() => null);
      if (!(have && Array.isArray(have.releases) && have.releases.length)) { await dGet(`users/${u}/collection/folders/1/releases/${id}`, {method: "POST", pass: l.pass}); c++; }
      known.c.push(id);
    }
    for (const id of list.w) { await dGet(`users/${u}/wants/${id}`, {method: "PUT", pass: l.pass}); known.w.push(id); w++; }
  } catch (e) { /* Discogs ne répond pas : le reste partira la prochaine fois */ }
  saveKnown(known);
  return {c, w};
}
/** après un ajout dans Tuneaway : envoie seulement les nouveaux disques (sans relire tout Discogs) */
export async function dgsPushNew(): Promise<{c: number; w: number}> {
  const l = dgsLink(), known = readKnown();
  if (!l || l.auto === false || !known || pushing) return {c: 0, w: 0};   // pas encore de synchro complète : elle s'en chargera
  const list = toPush(owned(), wanted(), known);
  if (!list.c.length && !list.w.length) return {c: 0, w: 0};
  pushing = true;
  try { return await pushList(l, list, known); } finally { pushing = false; }
}
/** la synchro automatique est-elle due (compte lié, dernière synchro de plus de 6 h) ? */
export const dgsDue = (now = Date.now()) => { const l = dgsLink(); return !!l && now - (l.sync || 0) > AUTO_EVERY; };

/* ---------- import ---------- */
const clean = (s: string) => String(s || "").replace(/\s*\(\d+\)$/, "").replace(/\*+$/, "").trim();
/** artistes Discogs → un nom (« A & B », « A Feat. B ») */
export function artistOf(list: Json[] | undefined): string {
  const a = list || [];
  return a.map((x, i) => clean(x.name) + (i < a.length - 1 ? (x.join && x.join !== "," ? " " + x.join + " " : ", ") : "")).join("").trim();
}
/** une entrée de collection ou de wantlist Discogs → un disque Tuneaway avec son édition */
export function fromDiscogs(it: Json): (Owned & Wanted) | null {
  const b = it.basic_information || {}; if (!b.id || !b.title) return null;
  const a = artistOf(b.artists); if (!a) return null;
  const y = +b.year || null, l = (b.labels || [])[0] || {};
  const cov = [b.cover_image, b.thumb].find((u: string) => typeof u === "string" && /^https:/.test(u) && !/spacer\.gif/.test(u)) || null;
  const ed: VinylEdition = {id: b.id, y, c: "", label: clean(l.name || ""), catno: l.catno && l.catno !== "none" ? String(l.catno) : "",
    fmt: ((b.formats || []) as Json[]).map(f => [f.name, ...(f.descriptions || [])].filter(Boolean).join(", ")).join(" + "), tags: []};
  const at = Date.parse(it.date_added || "") || Date.now();
  return {id: "dg" + b.id, t: String(b.title), a, cover: cov, year: y, y0: y, url: null, src: "discogs", genre: (b.genres || [])[0] || null, sc: null,
    ed, at, target: null} as unknown as Owned & Wanted;
}
async function pages(path: string, key: "releases" | "wants", onPage?: (n: number) => void): Promise<Json[]> {
  const out: Json[] = [];
  for (let p = 1, last = 1; p <= last && p <= 50; p++) {
    const d = await dGet(`${path}?per_page=100&page=${p}&sort=added&sort_order=desc`, {pass: link!.pass});
    out.push(...((d && d[key]) || []));
    last = (d && d.pagination && +d.pagination.pages) || 1;
    if (onPage) onPage(out.length);
  }
  return out;
}
/** synchro complète, dans les deux sens (ajouts seulement) ; renvoie ce qui a été ajouté de chaque côté */
export async function dgsSync(onProgress?: (n: number) => void): Promise<{own: number; want: number; seen: number; sentC: number; sentW: number}> {
  const l = dgsLink(); if (!l) throw new Error("discogs link");
  const u = encodeURIComponent(l.user);
  const coll = await pages(`users/${u}/collection/folders/0/releases`, "releases", onProgress);
  const wants = await pages(`users/${u}/wants`, "wants", n => onProgress && onProgress(coll.length + n));
  const idOf = (it: Json) => +((it.basic_information || {}).id || it.id) || 0;
  const remote: Known = {c: coll.map(idOf).filter(Boolean), w: wants.map(idOf).filter(Boolean)};
  const prev = readKnown(), known: Known = prev ? {c: [...prev.c], w: [...prev.w]} : {c: [], w: []};
  /* Discogs → Tuneaway : seulement ce qui n'a jamais été vu (un disque retiré dans Tuneaway ne revient pas) */
  const isNew = (set: number[]) => { const s = new Set(set); return (it: Json) => !prev || !s.has(idOf(it)); };
  const own = coll.filter(isNew(known.c)).map(fromDiscogs).filter(Boolean) as Owned[];
  const want = wants.filter(isNew(known.w)).map(fromDiscogs).filter(Boolean) as Wanted[];
  known.c = [...new Set([...known.c, ...remote.c])]; known.w = [...new Set([...known.w, ...remote.w])];
  saveKnown(known);                                   // avant mergeVinyl : ses ajouts ne repartent pas vers Discogs
  const r = mergeVinyl(own, want);
  /* Tuneaway → Discogs : disques avec une édition Discogs, absents de Discogs et jamais envoyés */
  let sent = {c: 0, w: 0};
  if (l.auto !== false && !pushing) { pushing = true; try { sent = await pushList(l, toPush(owned(), wanted(), known, remote), known); } finally { pushing = false; } }
  save({...dgsLink() || l, sync: Date.now()});
  return {...r, seen: coll.length + wants.length, sentC: sent.c, sentW: sent.w};
}

/* ---------- envoyer vers Discogs ---------- */
/** ajoute une édition à la collection (« Uncategorized ») ou à la wantlist Discogs de la personne */
export async function dgsAdd(kind: "coll" | "want", releaseId: number): Promise<"added" | "already"> {
  const l = dgsLink(); if (!l) throw new Error("discogs link");
  const k = readKnown(); if (k) { (kind === "want" ? k.w : k.c).push(releaseId); saveKnown(k); }   // la synchro ne le renverra pas
  const u = encodeURIComponent(l.user);
  if (kind === "want") { await dGet(`users/${u}/wants/${releaseId}`, {method: "PUT", pass: l.pass}); return "added"; }
  const have = await dGet(`users/${u}/collection/releases/${releaseId}`, {pass: l.pass}).catch(() => null);
  if (have && Array.isArray(have.releases) && have.releases.length) return "already";
  await dGet(`users/${u}/collection/folders/1/releases/${releaseId}`, {method: "POST", pass: l.pass});
  return "added";
}
