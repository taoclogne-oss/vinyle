/* =====================================================================
   DISCOGS — éditions et prix du vinyle (moteur du Shop, sans interface).
   · Éditions (versions d'un master) : données CC0 → cache 7 jours (clé ph17dv:).
   · Prix (plus bas prix en euros + nombre en vente) : données « restreintes » → jamais plus vieilles que 6 h (clé ph17dp:),
     toujours affichées avec « Data provided by Discogs », usage non commercial, aucun « prix conseillé » calculé.
   · Sans compte : 25 requêtes / minute → file d'attente, une requête toutes les 2,6 s.
   ===================================================================== */
import {jsonp as jsonpJS} from "./data";

type Json = Record<string, unknown> & {[k: string]: any};   // eslint-disable-line @typescript-eslint/no-explicit-any
const jsonp = jsonpJS as unknown as (url: string) => Promise<{meta?: {status?: number}; data?: Json} | null>;

/** écart minimal entre deux requêtes Discogs (25 / minute sans compte) */
export const DISCOGS_GAP_MS = 2600;
/** durée de vie des caches : éditions 7 jours, prix 6 heures (limite des conditions Discogs) */
export const VERSIONS_TTL_H = 168, PRICE_TTL_H = 6;

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
let dLast = 0, dChain: Promise<unknown> = Promise.resolve();
/** une requête Discogs, dans la file d'attente (jamais deux à moins de 2,6 s) */
export function dGet(path: string): Promise<Json> {
  const run = async () => {
    const w = Math.max(0, dLast + DISCOGS_GAP_MS - Date.now()); if (w) await sleep(w); dLast = Date.now();
    const r = await jsonp("https://api.discogs.com/" + path);
    if (!r || !r.meta || (r.meta.status || 0) >= 400) throw new Error("discogs " + (r && r.meta && r.meta.status));
    return r.data as Json;
  };
  const p = dChain.then(run, run); dChain = p.catch(() => {}); return p;
}
const rd = <T>(k: string, h: number): T | undefined => { try { const c = JSON.parse(localStorage.getItem(k) || "null"); if (c && Date.now() - c.at < h * 3600e3) return c.v as T; } catch (e) { /* */ } return undefined; };
const wr = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify({at: Date.now(), v})); } catch (e) { /* plein */ } };

/** une édition vinyle (une « version » du master Discogs) */
export interface Edition { id: number; y: number | null; c: string; label: string; catno: string; fmt: string; t: string }
export interface ClassedEdition extends Edition { cat: Cat; jp: boolean; unoff: boolean }
export interface Price { low: number | null; cur?: string; n: number; blocked?: boolean }
export type Cat = "orig" | "reis" | "coll" | "live";

/** éditions vinyle d'un master (cache 7 jours) */
export async function versions(master: number): Promise<Edition[]> {
  const k = "ph17dv:" + master, c = rd<Edition[]>(k, VERSIONS_TTL_H); if (c) return c;
  const d = await dGet(`masters/${master}/versions?per_page=100&sort=released&sort_order=asc`);
  const v: Edition[] = ((d && d.versions) || []).filter((x: Json) => /vinyl|lp/i.test((x.major_formats || []).join(" ") + " " + (x.format || "")))
    .map((x: Json) => ({id: x.id, y: +String(x.released || "").slice(0, 4) || null, c: x.country || "", label: x.label || "", catno: x.catno || "", fmt: x.format || "", t: x.title || ""}));
  wr(k, v); return v;
}
/** plus bas prix en euros et nombre d'exemplaires en vente (cache 6 h maximum) */
export async function price(id: number): Promise<Price> {
  const k = "ph17dp:" + id, c = rd<Price>(k, PRICE_TTL_H); if (c !== undefined) return c;
  const d = await dGet(`marketplace/stats/${id}?curr_abbr=EUR`);
  const v: Price = d && !d.blocked_from_sale
    ? {low: d.lowest_price && d.lowest_price.value != null ? +d.lowest_price.value : null, cur: (d.lowest_price && d.lowest_price.currency) || "EUR", n: d.num_for_sale || 0}
    : {low: null, n: 0, blocked: !!(d && d.blocked_from_sale)};
  wr(k, v); return v;
}

const COLL = /limited|numbered|colou?red|picture disc|deluxe|box set|splatter|marbled|clear|transparent|translucent|special edition|anniversary/i;
const REIS = /reissue|repress|remaster|re-?release|unofficial/i;
/** range les éditions : originaux (2 ans autour de la 1re sortie), rééditions, collector & couleur, live */
export function classify(list: Edition[]): ClassedEdition[] {
  const first = Math.min(...list.map(v => v.y || 9999));
  return list.map(v => {
    const txt = v.fmt + " " + v.t;
    const cat: Cat = /\blive\b/i.test(txt) ? "live" : COLL.test(txt) ? "coll" : REIS.test(txt) ? "reis" : (v.y && first < 9999 && v.y <= first + 2 ? "orig" : "reis");
    return {...v, cat, jp: /japan/i.test(v.c), unoff: /unofficial/i.test(txt)};
  });
}
/** catégories, dans l'ordre d'affichage : [id, nom, description] */
export const CAT: [Cat, string, string][] = [["orig", "Originaux", "Pressages d'époque"], ["reis", "Rééditions", "Rééditions et remasters"], ["coll", "Collector & couleur", "Éditions limitées, couleur, picture disc"], ["live", "Live", "Éditions live"]];

const q8 = (s: string) => encodeURIComponent(s);
/** enseignes : elles ne publient pas leurs prix → PHØNO ouvre leur recherche */
export const SHOPS: [string, (t: string) => string][] = [
  ["Discogs", t => `https://www.discogs.com/search/?q=${q8(t)}&type=release&format_exact=Vinyl`],
  ["Fnac", t => `https://www.fnac.com/SearchResult/ResultList.aspx?Search=${q8(t + " vinyle")}`],
  ["Cultura", t => `https://www.cultura.com/search/results?search_query=${q8(t + " vinyle")}`],
  ["E.Leclerc", t => `https://www.e.leclerc/recherche?q=${q8(t + " vinyle")}`],
  ["leboncoin", t => `https://www.leboncoin.fr/recherche?text=${q8(t + " vinyle")}`],
  ["Vinted", t => `https://www.vinted.fr/catalog?search_text=${q8(t + " vinyle")}`],
  ["iMusic", t => `https://www.google.com/search?q=${q8("site:imusic.fr " + t + " vinyle")}`],
  ["Disquaires proches", () => `https://www.google.com/maps/search/${q8("disquaire vinyle")}`]
];
