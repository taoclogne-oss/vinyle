/* =====================================================================
   DISCOGS — éditions et prix du vinyle (moteur du Shop, sans interface).
   · Éditions (versions d'un master) : cache 5 h 30 (clé ph17dv:) — conditions Discogs : rien d'affiché de plus de 6 h (relais compris).
   · Prix (plus bas prix en euros + nombre en vente) : données « restreintes » → jamais plus vieilles que 6 h (clé ph17dp:),
     toujours affichées avec « Data provided by Discogs », usage non commercial, aucun « prix conseillé » calculé.
   · Depuis décembre 2026, Discogs exige une clé : on passe par le relais Supabase (tools/supabase/functions/discogs),
     qui la garde secrète. File d'attente : une requête toutes les 2,6 s par appareil (la clé est partagée par tous).
   ===================================================================== */
import {jsonp as jsonpJS} from "./data";
import {ukey} from "../core/util";
import {akey} from "../core/store";
import {tk} from "../i18n/i18n";
import {SUPABASE_URL} from "../features/account/config";

type Json = Record<string, unknown> & {[k: string]: any};   // eslint-disable-line @typescript-eslint/no-explicit-any
const jsonp = (url: string) => (jsonpJS as unknown as (url: string) => Promise<{meta?: {status?: number}; data?: Json} | null>)(url);

/** écart minimal entre deux requêtes Discogs (25 / minute sans compte) */
export const DISCOGS_GAP_MS = 2600;
/** durée de vie des caches sur le téléphone. Conditions Discogs : aucune donnée affichée plus vieille que 6 h.
 *  5 h 30 ici + au plus 30 min dans le relais (tools/supabase/functions/discogs) = 6 h au total. */
export const VERSIONS_TTL_H = 5.5, PRICE_TTL_H = 5.5;

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
/** relais Discogs sur Supabase (tools/supabase/functions/discogs) : depuis décembre 2026, Discogs exige une clé,
 *  gardée secrète côté serveur. Relais absent ou injoignable → null (on tente alors Discogs en direct, comme avant). */
/** nom de la fonction dans Supabase (choisi par Supabase au déploiement : on le garde) */
export const DISCOGS_FN = "clever-api";
/** adresse du relais (vide sans Supabase configuré) */
export const RELAY_FN = SUPABASE_URL ? SUPABASE_URL + "/functions/v1/" + DISCOGS_FN : "";
const RELAY = RELAY_FN ? RELAY_FN + "?p=" : "";
/** options d'une requête : méthode, et « pass » Discogs de la personne (compte lié) pour agir en son nom */
export interface DOpts { method?: "GET" | "POST" | "PUT" | "DELETE"; pass?: string }
async function viaRelay(path: string, o?: DOpts): Promise<Response | null> {
  if (!RELAY) return null;
  try {
    const r = o && o.pass ? await fetch(RELAY + encodeURIComponent(path), {method: o.method || "GET", headers: {"x-dgs": o.pass}})
      : await fetch(RELAY + encodeURIComponent(path));
    return r.headers.get("x-phono-relay") ? r : null;   // la réponse vient bien du relais (pas d'une page d'erreur Supabase)
  } catch (e) { return null; }
}
let dLast = 0, dChain: Promise<unknown> = Promise.resolve();
/** une requête Discogs, dans la file d'attente (jamais deux à moins de 2,6 s).
 *  Requête directe (Discogs l'autorise depuis une page web) ; l'ancienne méthode JSONP reste en secours
 *  (elle ne marche pas pour la fiche d'une édition, d'où le changement). */
export function dGet(path: string, o?: DOpts): Promise<Json> {
  const run = async () => {
    const w = Math.max(0, dLast + DISCOGS_GAP_MS - Date.now()); if (w) await sleep(w); dLast = Date.now();
    const url = "https://api.discogs.com/" + path;
    let res: Response | null = await viaRelay(path, o);
    if (!res && o && o.pass) throw new Error("discogs relay");                 // au nom de la personne : seulement par le relais
    if (!res) { try { res = await fetch(url); } catch (e) { res = null; } }   // réseau ou blocage : on tente le secours
    if (res) {
      if (!res.ok) throw new Error("discogs " + res.status);
      if (res.status === 204) return {} as Json;
      const txt = await res.text();
      return (txt ? JSON.parse(txt) : {}) as Json;
    }
    const r = await jsonp(url);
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

/** éditions vinyle d'un master (cache 5 h 30) */
export async function versions(master: number): Promise<Edition[]> {
  const k = "ph17dv:" + master, c = rd<Edition[]>(k, VERSIONS_TTL_H); if (c) return c;
  const d = await dGet(`masters/${master}/versions?per_page=100&sort=released&sort_order=asc`);
  const v: Edition[] = ((d && d.versions) || []).filter((x: Json) => /vinyl|lp/i.test((x.major_formats || []).join(" ") + " " + (x.format || "")))
    .map((x: Json) => ({id: x.id, y: +String(x.released || "").slice(0, 4) || null, c: x.country || "", label: x.label || "", catno: x.catno || "", fmt: x.format || "", t: x.title || ""}));
  wr(k, v); return v;
}
/** prix déjà en mémoire (moins de 5 h 30), sans requête ; undefined sinon */
export const priceCached = (id: number) => rd<Price>("ph17dp:" + id, PRICE_TTL_H);
/** fiche d'édition déjà en mémoire (moins de 5 h 30), sans requête */
export const releaseCached = (id: number) => rd<ReleaseInfo>("ph17dr:" + id, VERSIONS_TTL_H);
/** plus bas prix en euros et nombre d'exemplaires en vente (cache 6 h maximum) */
export async function price(id: number): Promise<Price> {
  const k = "ph17dp:" + id, c = rd<Price>(k, PRICE_TTL_H); if (c !== undefined) return c;
  const d = await dGet(`marketplace/stats/${id}?curr_abbr=EUR`);
  const v: Price = d && !d.blocked_from_sale
    ? {low: d.lowest_price && d.lowest_price.value != null ? +d.lowest_price.value : null, cur: (d.lowest_price && d.lowest_price.currency) || "EUR", n: d.num_for_sale || 0}
    : {low: null, n: 0, blocked: !!(d && d.blocked_from_sale)};
  wr(k, v); return v;
}

/* ---------- fiche d'une édition (pressage) ---------- */
/** ce qu'on garde d'une édition Discogs (données de catalogue → cache 5 h 30 ; jamais le prix, voir price()) */
export interface ReleaseInfo {
  id: number; title: string; y: number | null; country: string; labels: string[]; catnos: string[];
  /** formats tels que Discogs les décrit (« Vinyl · LP, Album, Reissue · Gatefold ») */
  formats: string[]; tags: string[];
  /** communauté Discogs : combien l'ont, combien la veulent, note moyenne /5 et nombre de votes */
  have: number; want: number; rating: number | null; votes: number;
  barcodes: string[]; master: number | null;
}
/** étiquettes de pressage, d'après ce que Discogs écrit sur l'édition (rien d'inventé) */
export function pressTags(r: {formats?: Json[]; notes?: string; country?: string}): string[] {
  const fmt = (r.formats || []).map(f => [f.name, ...(f.descriptions || []), f.text || ""].join(" ")).join(" ");
  const notes = String(r.notes || ""), all = fmt + " " + notes, out: string[] = [];
  const add = (cond: boolean, t: string) => { if (cond && !out.includes(t)) out.push(t); };
  const g = /\b(1[4-9]0|2[0-2]0)\s*(?:g\b|gr\b|gram)/i.exec(fmt); add(!!g, g ? g[1] + " g" : "");
  add(/gatefold/i.test(fmt), tk("Gatefold"));
  add(/picture disc/i.test(fmt), tk("Picture disc"));
  add(/\b(red|blue|green|yellow|white|clear|transparent|translucent|marbled|splatter|colou?red|orange|purple|pink|gold|silver|smoke|swirl)\b/i.test(fmt) && !/picture disc/i.test(fmt), tk("Couleur"));
  add(/japan/i.test(r.country || ""), tk("Japon"));
  add(/\bobi\b/i.test(all), tk("OBI"));
  add(/half[- ]speed/i.test(all), tk("Half-speed"));
  add(/\bmono\b/i.test(fmt), tk("Mono"));
  add(/remaster/i.test(fmt), tk("Remasterisé"));
  add(/limited/i.test(fmt), tk("Édition limitée"));
  add(/numbered/i.test(fmt), tk("Numérotée"));
  add(/unofficial/i.test(fmt), tk("Non officielle"));
  return out.filter(Boolean);
}
/** ce qu'on sait déjà d'une édition (liste des éditions) : sert à la retrouver par la recherche */
export interface ReleaseHint { catno?: string; label?: string; t?: string; y?: number | null }
let releaseLocked = false, userPass: string | null = null;
/** pass Discogs de la personne (compte lié) : la fiche complète d'une édition redevient lisible (note comprise) */
export function setDiscogsPass(p: string | null) { userPass = p; if (p) releaseLocked = false; }
/** fiche d'une édition reconstituée depuis la recherche Discogs (même édition : même numéro), sans la note Discogs */
async function releaseBySearch(id: number, h: ReleaseHint): Promise<ReleaseInfo> {
  const e = encodeURIComponent, cat = String(h.catno || "").split(",")[0].trim();   // « 1J 066, 1 J 066 » → le premier numéro
  const byText = [h.t ? `release_title=${e(h.t)}` : "", h.label ? `label=${e(h.label)}` : "", h.y ? `year=${h.y}` : ""].filter(Boolean);
  const tries = [cat && !/^none$/i.test(cat) ? `catno=${e(cat)}` : "", byText.length > 1 ? byText.join("&") : ""].filter(Boolean);
  let x: Json | undefined;
  for (const q of tries) {
    const d = await dGet(`database/search?type=release&${q}&per_page=100`);
    x = ((d && d.results) || []).find((r: Json) => r.id === id);
    if (x) break;
  }
  if (!x) throw new Error("discogs 401");
  const cm = x.community || {};
  return {
    id, title: splitTitle(x.title || "").t, y: +String(x.year || "").slice(0, 4) || null, country: x.country || "",
    labels: [...new Set(((x.label || []) as string[]).map(l => String(l).replace(/\s*\(\d+\)$/, "")).filter(Boolean))].slice(0, 3),
    catnos: x.catno && x.catno !== "none" ? [String(x.catno)] : [],
    formats: ((x.formats || []) as Json[]).map(f => [f.qty && +f.qty > 1 ? f.qty + " × " + f.name : f.name, (f.descriptions || []).join(", "), f.text || ""].filter(Boolean).join(" · ")),
    tags: pressTags({formats: x.formats || [], country: x.country || ""}),
    have: +cm.have || 0, want: +cm.want || 0, rating: null, votes: 0,
    barcodes: [...new Set(((x.barcode || []) as string[]).filter(b => /^\d[\d ]{6,}\d$/.test(String(b).trim())).map(b => String(b).replace(/\D/g, "")))],
    master: x.master_id || null
  };
}
/** fiche d'une édition (cache 5 h 30) */
export async function release(id: number, hint?: ReleaseHint): Promise<ReleaseInfo> {
  const k = "ph17dr:" + id, c = rd<ReleaseInfo>(k, VERSIONS_TTL_H); if (c) return c;
  let d: Json;
  if (releaseLocked && hint && !userPass) { const v = await releaseBySearch(id, hint); wr(k, v); return v; }
  try { d = await dGet(`releases/${id}`, userPass ? {pass: userPass} : undefined); }
  catch (e) {
    /* depuis décembre 2026, la fiche d'une édition exige le compte d'un utilisateur : on la retrouve par la recherche */
    if (!hint || !/401|relay/.test(String((e as Error).message))) throw e;
    if (!userPass) releaseLocked = true;
    const v = await releaseBySearch(id, hint); wr(k, v); return v;
  }
  const cm = (d && d.community) || {};
  const v: ReleaseInfo = {
    id, title: d.title || "", y: +String(d.released || d.year || "").slice(0, 4) || null, country: d.country || "",
    labels: [...new Set(((d.labels || []) as Json[]).map(l => String(l.name || "").replace(/\s*\(\d+\)$/, "")).filter(Boolean))] as string[],
    catnos: [...new Set(((d.labels || []) as Json[]).map(l => String(l.catno || "")).filter(x => x && x !== "none"))] as string[],
    formats: ((d.formats || []) as Json[]).map(f => [f.qty && +f.qty > 1 ? f.qty + " × " + f.name : f.name, (f.descriptions || []).join(", "), f.text || ""].filter(Boolean).join(" · ")),
    tags: pressTags(d),
    have: +cm.have || 0, want: +cm.want || 0, rating: cm.rating && cm.rating.count ? Math.round(+cm.rating.average * 100) / 100 : null, votes: (cm.rating && +cm.rating.count) || 0,
    barcodes: [...new Set(((d.identifiers || []) as Json[]).filter(i => /barcode/i.test(i.type || "")).map(i => String(i.value || "").replace(/\D/g, "")).filter(Boolean))] as string[],
    master: d.master_id || null
  };
  wr(k, v); return v;
}

/* ---------- recherche par code-barres (Scanner) ---------- */
/** une édition trouvée par son code-barres */
export interface BarcodeHit { id: number; a: string; t: string; y: number | null; c: string; labels: string[]; catno: string; formats: string[]; master: number | null; thumb: string | null; vinyl: boolean }
/** « Daft Punk - Discovery » → artiste + titre (sans les « (2) » et « * » de Discogs) */
export function splitTitle(s: string): {a: string; t: string} {
  const clean = (x: string) => x.replace(/\s*\(\d+\)/g, "").replace(/\*+/g, "").trim();
  const i = String(s || "").indexOf(" - ");
  return i < 0 ? {a: "", t: clean(s)} : {a: clean(s.slice(0, i)), t: clean(s.slice(i + 3))};
}
/** éditions Discogs qui portent ce code-barres, vinyles d'abord (cache 5 h 30) */
export async function byBarcode(ean: string): Promise<BarcodeHit[]> {
  const k = "ph17db:" + ean, c = rd<BarcodeHit[]>(k, VERSIONS_TTL_H); if (c) return c;
  const d = await dGet(`database/search?barcode=${encodeURIComponent(ean)}&type=release&per_page=25`);
  const v: BarcodeHit[] = ((d && d.results) || []).map((x: Json) => {
    const {a, t} = splitTitle(x.title || ""), formats: string[] = x.format || [];
    return {id: x.id, a, t, y: +String(x.year || "").slice(0, 4) || null, c: x.country || "", labels: [...new Set((x.label || []) as string[])].slice(0, 3), catno: x.catno || "",
      formats, master: x.master_id || null, thumb: x.cover_image && !/spacer\.gif/.test(x.cover_image) ? x.cover_image : x.thumb || null, vinyl: formats.some(f => /vinyl|lp/i.test(f))};
  }).sort((p: BarcodeHit, q: BarcodeHit) => Number(q.vinyl) - Number(p.vinyl));
  wr(k, v); return v;
}

/* ---------- éditions d'un disque sans lien MusicBrainz → Discogs : recherche directe, contrôlée ---------- */
const nArtist = (s: string) => ukey(s).replace(/^the(?=.)/, "");
const nTitle = (s: string) => akey({a: "", t: s});
/** même disque ? (artiste et titre identiques une fois normalisés : accents, ponctuation, « The », mentions de réédition) */
export function sameAlbum(a: string, t: string, discogsTitle: string): boolean {
  const s = splitTitle(discogsTitle); if (!s.a || !s.t) return false;
  return nArtist(s.a) === nArtist(a) && nTitle(s.t) === nTitle(t);
}
/** éditions vinyle trouvées en cherchant l'artiste + le titre sur Discogs (master d'abord, puis pressages vinyle) ;
 *  rien de « deviné » : seulement ce qui correspond exactement. Cache 5 h 30. */
export async function searchEditions(a: string, t: string): Promise<{master: number | null; list: Edition[]}> {
  const k = "ph17ds:" + nArtist(a) + "|" + nTitle(t), c = rd<{master: number | null; list: Edition[]}>(k, VERSIONS_TTL_H); if (c) return c;
  const e = encodeURIComponent;
  let master: number | null = null, list: Edition[] = [];
  for (const q of [`type=master&artist=${e(a)}&release_title=${e(t)}`, `type=master&q=${e(a + " " + t)}`]) {
    const d = await dGet(`database/search?${q}&per_page=15`);
    const hit = ((d && d.results) || []).find((x: Json) => sameAlbum(a, t, x.title || ""));
    if (hit) { master = hit.id; break; }
  }
  if (master) list = await versions(master);
  else {
    const d = await dGet(`database/search?type=release&format=Vinyl&artist=${e(a)}&release_title=${e(t)}&per_page=50`);
    const hits: Json[] = ((d && d.results) || []).filter((x: Json) => sameAlbum(a, t, x.title || ""));
    const m = hits.find(x => x.master_id);
    if (m) { master = m.master_id; list = await versions(m.master_id); }
    else list = hits.map(x => ({id: x.id, y: +String(x.year || "").slice(0, 4) || null, c: x.country || "", label: (x.label || [])[0] || "", catno: x.catno || "", fmt: (x.format || []).join(", "), t: splitTitle(x.title || "").t}));
  }
  const v = {master, list}; wr(k, v); return v;
}
/** page des annonces Discogs d'une édition précise */
export const sellUrl = (id: number) => "https://www.discogs.com/sell/release/" + id;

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
export const CAT: [Cat, string, string][] = [["orig", tk("Originaux"), tk("Pressages d'époque")], ["reis", tk("Rééditions"), tk("Rééditions et remasters")], ["coll", tk("Collector & couleur"), tk("Éditions limitées, couleur, picture disc")], ["live", tk("Live"), tk("Éditions live")]];

const q8 = (s: string) => encodeURIComponent(s);
/** enseignes : elles ne publient pas leurs prix → Tuneaway ouvre leur recherche */
export const SHOPS: [string, (t: string) => string][] = [
  ["Discogs", t => `https://www.discogs.com/search/?q=${q8(t)}&type=release&format_exact=Vinyl`],
  ["Fnac", t => `https://www.fnac.com/SearchResult/ResultList.aspx?Search=${q8(t + " vinyle")}`],
  ["Cultura", t => `https://www.cultura.com/search/results?search_query=${q8(t + " vinyle")}`],
  ["E.Leclerc", t => `https://www.e.leclerc/recherche?q=${q8(t + " vinyle")}`],
  ["leboncoin", t => `https://www.leboncoin.fr/recherche?text=${q8(t + " vinyle")}`],
  ["Vinted", t => `https://www.vinted.fr/catalog?search_text=${q8(t + " vinyle")}`],
  ["iMusic", t => `https://www.google.com/search?q=${q8("site:imusic.fr " + t + " vinyle")}`],
  [tk("Disquaires proches"), () => `https://www.google.com/maps/search/${q8("disquaire vinyle")}`]
];
/** type d'enseigne, pour le filtre Neuf / Occasion / Disquaire */
export type ShopKind = "neuf" | "occasion" | "local";
export const SHOP_KIND: Record<string, ShopKind> = {"Discogs": "occasion", "Fnac": "neuf", "Cultura": "neuf", "E.Leclerc": "neuf", "leboncoin": "occasion", "Vinted": "occasion", "iMusic": "neuf", "Amazon": "neuf", "Disquaires proches": "local"};
export const SHOP_SUB: Record<string, string> = {"Discogs": tk("neuf & occasion · toutes les annonces"), "leboncoin": tk("occasion · annonces"), "Vinted": tk("occasion · annonces"), "Disquaires proches": tk("carte autour de toi")};
