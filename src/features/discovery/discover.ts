/* =====================================================================
   DÉCOUVERTE ANTI-BOUCLE
   · Tout ce qui t'a été proposé est mémorisé (store.ts) et ne revient jamais, sauf si tu le demandes (« revoir »).
   · Curseur familier ↔ aventure : familier = la Sélection Tuneaway de la scène ; aventure = artistes voisins,
     puis d'autres scènes du monde.
   · « Ailleurs » saute loin sur la planète ; l'avion enchaîne trois escales (ville + année).
   Aucun algorithme de recommandation opaque : chaque disque dit pourquoi il est là (champ `why`).
   ===================================================================== */
import * as CUR from "./curation";
import {resolveItem, resolvedSync, loadArtist, dzRelated, srcOf, itunesDown} from "../../services/data";
import {isSeen, akey, SET} from "../../core/store";
import {ARTISTS as ARTISTS_JS} from "../../data/artists";
import {ukey as norm} from "../../core/util";
import type {Album} from "../../core/types";
import type {CurItem, Scene, Artist} from "./types";
import {worldById} from "../../data/mondial";
import {t as T} from "../../i18n/i18n";
import {WORLD_ARTISTS} from "../../data/mondial-artistes";

/* données de curation encore en JavaScript : on leur donne ici leur forme */
const SCENES10 = CUR.SCENES10 as unknown as Scene[];
const SC = CUR.SC as unknown as Map<string, Scene>;
const itemsFor = CUR.itemsFor as unknown as (sc: Scene, dec: number | null) => CurItem[];
const decOf = CUR.decOf as (y: unknown) => number | null;
const ARTISTS = ARTISTS_JS as unknown as Artist[];
type Resolved = Album | null;
const resolve = resolveItem as unknown as (it: CurItem, prio?: number) => Promise<Resolved>;
const artistAlbums = loadArtist as unknown as (a: Artist, prio?: number) => Promise<Album[]>;
const related = dzRelated as unknown as (name: string) => Promise<string[]>;

const shuffle = <T>(a: T[]) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
/** compilations, best-of, karaoké… : jamais proposés */
const COMP = /best of|greatest|collection|essential|anthology|hits|ultimate|platinum|gold|karaoke|tribute|remix(es)?\b|the great |grandes [eé]xitos|[eé]xitos|lo mejor|sus mejores|o melhor|grandes sucessos|meilleur|succ[eè]s|int[eé]gral|antolog|colecci[oó]n|cole[cç][aã]o|i grandi successi|il meglio|a[nñ]os sin/i;
const rad = (d: number) => d * Math.PI / 180;
/** distance angulaire (radians) entre deux points [lon, lat] */
export const dist = (a: [number, number], b: [number, number]) => { const [l1, p1] = a.map(rad), [l2, p2] = b.map(rad); return Math.acos(Math.min(1, Math.sin(p1) * Math.sin(p2) + Math.cos(p1) * Math.cos(p2) * Math.cos(l1 - l2))); };
const unseenIn = (sc: Scene, dec: number | null) => itemsFor(sc, dec).filter(it => !isSeen(it)).length;

/* artistes rattachés à une scène : ceux de la Sélection + ceux du catalogue.
   Décennies de chaque artiste = celles de la fiche genre, + celles de ses disques de la Sélection. */
export function sceneArtists(sc: Scene): Artist[] {
  if (sc.arts) return sc.arts.map(a => ({...a, dec: [...a.dec]}));   // genre mondial : seulement ses artistes vérifiés
  const names = new Map<string, Artist>();
  sc.items.forEach(it => {
    const k = norm(it.a), d = decOf(it.y), cur = names.get(k);
    if (!cur) names.set(k, {n: it.a, ja: it.ja, c: sc.pays, dec: d ? [d] : [], tier: 3, m: [], sel: true});
    else if (d && !cur.dec.includes(d)) cur.dec.push(d);
  });
  ARTISTS.filter(a => a.g === sc.id).forEach(a => {
    const cur = names.get(norm(a.n));
    if (!cur) names.set(norm(a.n), {...a, dec: [...a.dec]});
    else { a.dec.forEach(d => { if (!cur.dec.includes(d)) cur.dec.push(d); }); if (!cur.ja && a.ja) cur.ja = a.ja; cur.sel = false; }
  });
  return [...names.values()];
}
/** genre strict : un album n'est retenu que s'il est sorti dans une décennie où l'artiste appartient au genre
 *  (date connue obligatoire). Évite qu'un artiste fasse entrer ses autres périodes, d'un autre style. */
export const inArtistEra = (al: Pick<Album, "year">, a: Pick<Artist, "dec" | "anyEra">) => {
  if (a.anyEra) return true;
  const y = Number(al.year); if (!y || !a.dec.length) return false;
  return a.dec.includes(Math.floor(y / 10) * 10);
};
/* ---------- genres de l'Atlas mondial qui ont des artistes vérifiés : un « bac » strict comme une scène ---------- */
const WSC = new Map<string, Scene>();
export function worldScene(id: string): Scene | null {
  const hit = WSC.get(id); if (hit) return hit;
  const g = worldById.get(id), arts = WORLD_ARTISTS.get(id); if (!g || !arts || !arts.length) return null;
  const sc: Scene = {id, nom: g.nom, lieu: g.ville + " · " + g.pays, pays: g.pays, ll: g.ll, annees: g.annees, acc: g.acc, photo: g.photo,
    histoire: [g.origine], items: [], decs: [], world: true,
    arts: arts.map(a => ({n: a.n, ja: null, c: g.pays, dec: a.dec, tier: 2, m: [], dz: a.dz, am: a.am, anyEra: !a.dec.length}))};
  /* textes relus à chaque affichage : ils suivent la langue choisie */
  Object.defineProperties(sc, {nom: {get: () => g.nom, enumerable: true}, lieu: {get: () => g.ville + " · " + g.pays, enumerable: true}, histoire: {get: () => [g.origine], enumerable: true}});
  WSC.set(id, sc); return sc;
}
/** une scène signée, ou un genre mondial vérifié */
export const sceneById = (id: string | null | undefined): Scene | null => id ? (SC.get(id) || worldScene(id)) : null;
const withSc = (al: Album, sc: Scene, why: string): Album => ({...al, src: al.src || srcOf(al), sc: al.sc || sc.id, cc2: al.cc2 || sc.pays, why});

/* ---------- flux de propositions pour une scène (+ décennie) ---------- */
/** strict = rester EXCLUSIVEMENT dans le genre de la scène : Sélection + tous les albums des artistes de la scène,
 *  jamais d'artistes « voisins » (genre non garanti) ni d'autres scènes. Utilisé par le Bac. */
/** degré d'exploration, désormais fixe (le curseur familier ↔ aventure a été retiré) :
 *  la Sélection Tuneaway + les artistes de la même scène, sans voisins ni reste du monde */
export const ADV = 0.35;
export interface StreamOpts { sc: string; dec?: number | null; adv?: number; seenOk?: boolean; exclude?: string[]; strict?: boolean }
export interface Stream { sc: Scene; dec: number | null; adv: number; seenOk: boolean; done: boolean; next(n?: number): Promise<Album[]>; give(al: Album): void }
interface Source { name: string; dead: boolean; pull(): Promise<Album | null> }

export function makeStream(o: StreamOpts): Stream {
  const sc = sceneById(o.sc)!, dec = o.dec || null, given = new Set(o.exclude || []), strict = !!o.strict;
  const st = {sc, dec, adv: o.adv != null ? o.adv : ADV, seenOk: !!o.seenOk, done: false} as Stream;
  const okAl = (al: Album | null): al is Album => !!al && !!al.t && !given.has(akey(al)) && (st.seenOk || !isSeen(al)) && !COMP.test(al.t);
  const inDec = (al: Album) => !dec || !al.year || decOf(al.year) === dec || (!!al.y0 && decOf(al.y0) === dec);

  /* sources, de la plus familière à la plus lointaine */
  const its = itemsFor(sc, dec);
  const queue = shuffle(its.filter(it => resolvedSync(it))).concat(shuffle(its.filter(it => !resolvedSync(it))));
  let ci = 0;
  const cur: Source = {name: "cur", dead: false,
    async pull() { while (ci < queue.length) { const it = queue[ci++]; if (!st.seenOk && isSeen(it)) continue; const al = await resolve(it, -8); if (al && okAl(al)) return withSc({...al, y0: it.y, year: it.y}, sc, T("Sélection {0}", {0: sc.nom})); } this.dead = true; return null; }};
  const arts = shuffle(sceneArtists(sc));
  let ai = 0; const abuf: Album[] = [];
  /* genre mondial (pas de Sélection) : on fait tourner les artistes, un disque chacun à son tour, au lieu d'enchaîner
     toute la discographie d'un seul */
  const rr = arts.map(a => ({a, list: null as Album[] | null, i: 0}));
  let rk = 0;
  const pullWorld = async (): Promise<Album | null> => {
    for (let guard = 0; guard < 40 && rr.length; guard++) {
      const k = rk % rr.length, slot = rr[k];
      if (!slot.list) { let albums: Album[] = []; try { albums = await artistAlbums(slot.a, -2); } catch (e) { albums = []; } slot.list = shuffle(albums).filter(al => inArtistEra(al, slot.a)); }
      while (slot.i < slot.list.length && !okAl(slot.list[slot.i])) slot.i++;
      if (slot.i < slot.list.length) { rk = k + 1; return withSc(slot.list[slot.i++], sc, sc.nom + " · " + slot.a.n); }
      rr.splice(k, 1);
    }
    return null;
  };
  const art: Source = {name: "art", dead: false,
    async pull() {
      if (sc.world) { const al = await pullWorld(); if (!al && !rr.length) this.dead = true; return al; }
      for (let guard = 0; guard < 6; guard++) {
        if (abuf.length) return abuf.shift()!;
        if (ai >= arts.length) { this.dead = true; return null; }
        const a = arts[ai++]; let albums: Album[] = [];
        if (strict && a.sel) continue;   // genre strict : seuls les artistes de la liste vérifiée apportent leur discographie
        try { albums = await artistAlbums(a, -2); } catch (e) { albums = []; }
        /* strict : tous les albums de l'artiste (le réservoir du genre est fini, on le prend en entier) ; sinon 2 */
        shuffle(albums).filter(al => okAl(al) && (st.adv > .55 || inDec(al)) && (!strict || inArtistEra(al, a))).slice(0, strict ? 99 : 2).forEach(al => abuf.push(withSc(al, sc, T("Même scène · {0}", {0: a.n}))));
      }
      return null;
    }};
  const seeds = shuffle(arts).slice(0, 10), known = new Set(arts.map(a => norm(a.n))), rq: {n: string; from: string}[] = [];
  let si = 0;
  const rel: Source = {name: "rel", dead: false,
    async pull() {
      for (let guard = 0; guard < 8; guard++) {
        if (!rq.length) {
          if (si >= seeds.length) { this.dead = true; return null; }
          const seed = seeds[si++]; let names: string[] = [];
          try { names = await related(seed.n); } catch (e) { names = []; }
          shuffle(names).forEach(n => { if (!known.has(norm(n))) { known.add(norm(n)); rq.push({n, from: seed.n}); } });
          continue;
        }
        const r = rq.shift()!; let albums: Album[] = [];
        try { albums = await artistAlbums({n: r.n, ja: null, dec: [], c: "", tier: 2, m: []}, -2); } catch (e) { albums = []; }
        const al = shuffle(albums).find(x => okAl(x) && (st.adv > .7 || inDec(x)));
        if (al) return withSc(al, sc, T("Voisin de {0}", {0: r.from}));
      }
      return null;
    }};
  const far: Source = {name: "far", dead: false,
    async pull() {
      const pick = farScene(sc.id, []); if (!pick) { this.dead = true; return null; }
      const items = shuffle(itemsFor(pick.sc, pick.dec)).filter(it => st.seenOk || !isSeen(it));
      for (const it of items.slice(0, 4)) { const al = await resolve(it, -7); if (al && okAl(al)) return withSc({...al, y0: it.y, year: it.y}, pick.sc, T("Ailleurs · {0} {1}", {0: pick.sc.lieu, 1: it.y})); }
      return null;
    }};
  const SRC = [cur, art, rel, far];
  /* poids alignés sur le curseur : la Sélection → + même scène → + artistes voisins → + le reste du monde */
  const weight = (s: Source) => {
    const a = st.adv;
    if (s.dead) return 0;
    if (s === cur) return 1.2 - .7 * a;
    if (s === art) return a < .25 ? .08 : .35 + .2 * a;
    if (strict) return 0;                                         // genre strict : ni voisins, ni reste du monde
    if (s === rel) return a < .55 ? 0 : .3 + (a - .55) / .45;
    return a < .8 ? 0 : .6 + 2 * (a - .8);
  };
  st.next = async (n = 6) => {
    const out: Album[] = [];
    for (let guard = 0; out.length < n && guard < n * 4; guard++) {
      const live = SRC.filter(s => weight(s) > 0); if (!live.length) { st.done = true; break; }
      const tot = live.reduce((t, s) => t + weight(s), 0); let r = Math.random() * tot, s = live[0];
      for (const x of live) { r -= weight(x); if (r <= 0) { s = x; break; } }
      let al: Album | null = null; try { al = await s.pull(); } catch (e) { al = null; }
      if (okAl(al)) { given.add(akey(al)); out.push(al); }
      if (!al && SRC.every(x => x.dead || weight(x) === 0)) { st.done = true; break; }
    }
    return out;
  };
  st.give = al => { given.add(akey(al)); };
  return st;
}

/* ---------- « Tous les genres » : un bac qui mélange TOUTES les scènes (choix explicite) ----------
   Chaque scène garde son flux strict ; on les fait tourner dans un ordre mélangé. */
export function makeMixStream(o: Omit<StreamOpts, "sc" | "strict">): Stream {
  const scenes = shuffle(SCENES10.filter(s => !o.dec || itemsFor(s, o.dec).length));
  const subs = scenes.map(s => makeStream({...o, sc: s.id, strict: true}));
  let k = 0;
  const st = {sc: scenes[0] || SCENES10[0], dec: o.dec || null, adv: o.adv != null ? o.adv : ADV, seenOk: !!o.seenOk, done: false} as Stream;
  st.next = async (n = 6) => {
    const out: Album[] = [];
    for (let guard = 0; out.length < n && guard < n * 6; guard++) {
      const live = subs.filter(s => !s.done); if (!live.length) { st.done = true; break; }
      const s = live[k++ % live.length];
      const got = await s.next(1);
      got.forEach(al => { subs.forEach(x => x.give(al)); out.push(al); });
    }
    if (subs.every(s => s.done) && !out.length) st.done = true;
    return out;
  };
  st.give = al => subs.forEach(s => s.give(al));
  return st;
}

/* ---------- « Ailleurs » : une scène loin d'ici, qui a encore des disques à te proposer ---------- */
export function farScene(fromId: string | null, exclude: string[] = []): {sc: Scene; dec: number} | null {
  const from = fromId ? SC.get(fromId) : undefined;
  const cand = SCENES10.filter(s => s.id !== fromId && !exclude.includes(s.id)).map(s => {
    const decs = s.decs.filter(d => unseenIn(s, d) > 0);
    return {s, d: from ? dist(from.ll, s.ll) : Math.random() * 3, left: decs.length ? decs : s.decs, unseen: unseenIn(s, null)};
  }).filter(x => x.unseen > 0 || SET.showSeen);
  if (!cand.length) return null;
  cand.sort((a, b) => b.d - a.d);
  const top = cand.slice(0, Math.min(4, cand.length)), x = top[Math.floor(Math.random() * top.length)];
  return {sc: x.s, dec: x.left[Math.floor(Math.random() * x.left.length)]};
}

/* ---------- l'avion : trois escales, trois villes, trois époques ---------- */
export interface Stop { sc: Scene; dec: number; y: number; al: Album }
export async function flightRoute(fromId: string | null): Promise<Stop[]> {
  const stops: Stop[] = [], usedDec = new Set<number>(); let cur = fromId || null;
  for (let k = 0; k < 3; k++) {
    let found: Stop | null = null;
    for (let tries = 0; tries < 4 && !found; tries++) {
      const pick = farScene(cur, stops.map(s => s.sc.id)); if (!pick) break;
      const decs = pick.sc.decs.filter(d => !usedDec.has(d) && unseenIn(pick.sc, d) > 0);
      const dec = decs.length ? decs[Math.floor(Math.random() * decs.length)] : pick.dec;
      for (const it of shuffle(itemsFor(pick.sc, dec)).filter(it => !isSeen(it)).sort((a, b) => +resolvedSync(b) - +resolvedSync(a)).slice(0, 3)) {
        const al = await resolve(it, -7);
        if (al) { found = {sc: pick.sc, dec, y: it.y, al: withSc({...al, y0: it.y, year: it.y}, pick.sc, T("Vol · escale {0}", {0: k + 1}))}; break; }
      }
      if (!found && itunesDown() && tries > 1) break;
    }
    if (!found) break;
    stops.push(found); usedDec.add(found.dec); cur = found.sc.id;
  }
  return stops;
}
export const flightLabel = (stops: Stop[]) => stops.map(s => s.sc.lieu.split(" · ")[0] + " " + s.y).join(" → ");

/* ---------- disque du jour : le même pour tout le monde, un jour donné ---------- */
export function dayPick(d = new Date()) {
  const key = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  let h = 2166136261; for (const c of key) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h >>>= 0;
  const sc = SCENES10[h % SCENES10.length], it = sc.items[(h >>> 8) % sc.items.length];
  return {sc, it, key};
}
