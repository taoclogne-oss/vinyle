/* =====================================================================
   DISCOGS — compte lié de la personne (via le relais Supabase, voir tools/supabase/functions/discogs).
   · Lier : on part sur Discogs (« autoriser Tuneaway ? »), puis l'appli vient chercher son « pass »
     avec un code tiré au hasard (marche aussi quand l'iPhone ouvre Discogs dans une fenêtre à part).
   · Le pass est le jeton Discogs chiffré par le relais : le téléphone le garde, mais il ne sert
     qu'à travers le relais. Rangé sous « ph17auth: » : jamais dans la sauvegarde exportée.
   · Synchroniser : collection Discogs → Mes vinyles, wantlist → Wishlist (ajouts seulement, rien n'est effacé).
   · Envoyer : ajouter une édition à sa collection ou à sa wantlist Discogs.
   ===================================================================== */
import {dGet, RELAY_FN, setDiscogsPass} from "./discogs";
import {mergeVinyl, type Owned, type Wanted, type VinylEdition} from "../core/store";

type Json = Record<string, unknown> & {[k: string]: any};   // eslint-disable-line @typescript-eslint/no-explicit-any
export interface DgsLink { pass: string; user: string; at: number; sync?: number }
const KEY = "ph17auth:discogs", PEND = "ph17auth:dgsn", PEND_MIN = 15;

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
export function dgsUnlink() { save(null); }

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
/** collection + wantlist Discogs → Tuneaway ; renvoie ce qui a été ajouté */
export async function dgsSync(onProgress?: (n: number) => void): Promise<{own: number; want: number; seen: number}> {
  const l = dgsLink(); if (!l) throw new Error("discogs link");
  const u = encodeURIComponent(l.user);
  const coll = await pages(`users/${u}/collection/folders/0/releases`, "releases", onProgress);
  const wants = await pages(`users/${u}/wants`, "wants", n => onProgress && onProgress(coll.length + n));
  const own = coll.map(fromDiscogs).filter(Boolean) as Owned[], want = wants.map(fromDiscogs).filter(Boolean) as Wanted[];
  const r = mergeVinyl(own, want);
  save({...l, sync: Date.now()});
  return {...r, seen: coll.length + wants.length};
}

/* ---------- envoyer vers Discogs ---------- */
/** ajoute une édition à la collection (« Uncategorized ») ou à la wantlist Discogs de la personne */
export async function dgsAdd(kind: "coll" | "want", releaseId: number): Promise<"added" | "already"> {
  const l = dgsLink(); if (!l) throw new Error("discogs link");
  const u = encodeURIComponent(l.user);
  if (kind === "want") { await dGet(`users/${u}/wants/${releaseId}`, {method: "PUT", pass: l.pass}); return "added"; }
  const have = await dGet(`users/${u}/collection/releases/${releaseId}`, {pass: l.pass}).catch(() => null);
  if (have && Array.isArray(have.releases) && have.releases.length) return "already";
  await dGet(`users/${u}/collection/folders/1/releases/${releaseId}`, {method: "POST", pass: l.pass});
  return "added";
}
