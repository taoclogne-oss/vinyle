"use strict";
/* =====================================================================
   DÉCOUVERTE ANTI-BOUCLE
   · Tout ce qui t'a été proposé est mémorisé (store.js) et ne revient jamais, sauf si tu le demandes.
   · Curseur familier ↔ aventure : familier = la sélection signée de la scène ; aventure = artistes voisins,
     puis d'autres scènes du monde.
   · « Ailleurs » saute loin sur la planète ; l'avion enchaîne trois escales (ville + année).
   Aucun algorithme de recommandation opaque : chaque disque dit pourquoi il est là.
   ===================================================================== */
import {SCENES10, SC, itemsFor, decOf} from "./curation";
import {resolveItem, resolvedSync, loadArtist, dzRelated, srcOf, itunesDown} from "../../services/data";
import {isSeen, akey, SET} from "../../core/store";
import {ARTISTS} from "../../data/artists";
import {ukey as norm} from "../../core/util";

const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const COMP = /best of|greatest|collection|essential|anthology|hits|ultimate|platinum|gold|karaoke|tribute|remix(es)?\b/i;
const rad = d => d * Math.PI / 180;
export const dist = (a, b) => { const [l1, p1] = a.map(rad), [l2, p2] = b.map(rad); return Math.acos(Math.min(1, Math.sin(p1) * Math.sin(p2) + Math.cos(p1) * Math.cos(p2) * Math.cos(l1 - l2))); };
const unseenIn = (sc, dec) => itemsFor(sc, dec).filter(it => !isSeen(it)).length;

/* artistes rattachés à une scène : ceux de la sélection + ceux du catalogue */
function sceneArtists(sc) {
  const names = new Map();
  sc.items.forEach(it => { if (!names.has(norm(it.a))) names.set(norm(it.a), {n: it.a, ja: it.ja, c: sc.pays, dec: [], tier: 3, m: []}); });
  ARTISTS.filter(a => a.g === sc.id).forEach(a => { if (!names.has(norm(a.n))) names.set(norm(a.n), a); });
  return [...names.values()];
}
const withSc = (al, sc, why) => al && ({...al, src: al.src || srcOf(al), sc: al.sc || sc.id, cc2: al.cc2 || sc.pays, why});

/* ---------- flux de propositions pour une scène (+ décennie) ---------- */
export function makeStream(o) {
  const sc = SC.get(o.sc), dec = o.dec || null, given = new Set(o.exclude || []);
  const st = {sc, dec, adv: o.adv != null ? o.adv : SET.adv, seenOk: !!o.seenOk, done: false};
  const okAl = al => al && al.t && !given.has(akey(al)) && (st.seenOk || !isSeen(al)) && !COMP.test(al.t);
  const inDec = al => !dec || !al.year || decOf(al.year) === dec || (al.y0 && decOf(al.y0) === dec);

  /* sources, de la plus familière à la plus lointaine */
  const its = itemsFor(sc, dec);
  const cur = {name: "cur", items: shuffle(its.filter(resolvedSync)).concat(shuffle(its.filter(it => !resolvedSync(it)))), k: 0, dead: false,
    async pull() { while (this.k < this.items.length) { const it = this.items[this.k++]; if (!st.seenOk && isSeen(it)) continue; const al = await resolveItem(it, -8); if (al && okAl(al)) return withSc({...al, y0: it.y, year: it.y}, sc, "Sélection " + sc.nom); } this.dead = true; return null; }};
  const arts = shuffle(sceneArtists(sc));
  const art = {name: "art", list: arts, k: 0, buf: [], dead: false,
    async pull() {
      for (let guard = 0; guard < 6; guard++) {
        if (this.buf.length) return this.buf.shift();
        if (this.k >= this.list.length) { this.dead = true; return null; }
        const a = this.list[this.k++]; let albums = [];
        try { albums = await loadArtist(a, -2); } catch (e) { albums = []; }
        shuffle(albums).filter(al => okAl(al) && (st.adv > .55 || inDec(al))).slice(0, 2).forEach(al => this.buf.push(withSc(al, sc, "Même scène · " + a.n)));
      }
      return null;
    }};
  const rel = {name: "rel", seeds: shuffle(arts).slice(0, 10), k: 0, names: new Set(arts.map(a => norm(a.n))), queue: [], buf: [], dead: false,
    async pull() {
      for (let guard = 0; guard < 8; guard++) {
        if (this.buf.length) return this.buf.shift();
        if (!this.queue.length) {
          if (this.k >= this.seeds.length) { this.dead = true; return null; }
          const seed = this.seeds[this.k++]; let names = [];
          try { names = await dzRelated(seed.n); } catch (e) { names = []; }
          shuffle(names).forEach(n => { if (!this.names.has(norm(n))) { this.names.add(norm(n)); this.queue.push({n, from: seed.n}); } });
          continue;
        }
        const r = this.queue.shift(); let albums = [];
        try { albums = await loadArtist({n: r.n, ja: null, dec: [], c: "", tier: 2, m: []}, -2); } catch (e) { albums = []; }
        const al = shuffle(albums).find(x => okAl(x) && (st.adv > .7 || inDec(x)));
        if (al) return withSc(al, sc, "Voisin de " + r.from);
      }
      return null;
    }};
  const far = {name: "far", dead: false,
    async pull() {
      const pick = farScene(sc.id, []); if (!pick) { this.dead = true; return null; }
      const items = shuffle(itemsFor(pick.sc, pick.dec)).filter(it => st.seenOk || !isSeen(it));
      for (const it of items.slice(0, 4)) { const al = await resolveItem(it, -7); if (al && okAl(al)) return withSc({...al, y0: it.y, year: it.y}, pick.sc, "Ailleurs · " + pick.sc.lieu + " " + it.y); }
      return null;
    }};
  const SRC = [cur, art, rel, far];
  /* poids alignés sur le curseur : la sélection → + même scène → + artistes voisins → + le reste du monde */
  const weight = s => {
    const a = st.adv;
    if (s.dead) return 0;
    if (s === cur) return 1.2 - .7 * a;
    if (s === art) return a < .25 ? .08 : .35 + .2 * a;
    if (s === rel) return a < .55 ? 0 : .3 + (a - .55) / .45;
    return a < .8 ? 0 : .6 + 2 * (a - .8);
  };
  st.next = async (n = 6) => {
    const out = [];
    for (let guard = 0; out.length < n && guard < n * 4; guard++) {
      const live = SRC.filter(s => weight(s) > 0); if (!live.length) { st.done = true; break; }
      const tot = live.reduce((t, s) => t + weight(s), 0); let r = Math.random() * tot, s = live[0];
      for (const x of live) { r -= weight(x); if (r <= 0) { s = x; break; } }
      let al = null; try { al = await s.pull(); } catch (e) { al = null; }
      if (al && okAl(al)) { given.add(akey(al)); out.push(al); }
      if (!al && SRC.every(x => x.dead || weight(x) === 0)) { st.done = true; break; }
    }
    return out;
  };
  st.give = al => given.add(akey(al));
  return st;
}

/* ---------- « Ailleurs » : une scène loin d'ici, qui a encore des disques à te proposer ---------- */
export function farScene(fromId, exclude = []) {
  const from = SC.get(fromId);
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
export async function flightRoute(fromId) {
  const stops = [], usedDec = new Set(); let cur = fromId || null;
  for (let k = 0; k < 3; k++) {
    let found = null;
    for (let tries = 0; tries < 4 && !found; tries++) {
      const pick = farScene(cur, stops.map(s => s.sc.id)); if (!pick) break;
      const decs = pick.sc.decs.filter(d => !usedDec.has(d) && unseenIn(pick.sc, d) > 0);
      const dec = decs.length ? decs[Math.floor(Math.random() * decs.length)] : pick.dec;
      for (const it of shuffle(itemsFor(pick.sc, dec)).filter(it => !isSeen(it)).sort((a, b) => resolvedSync(b) - resolvedSync(a)).slice(0, 3)) {
        const al = await resolveItem(it, -7);
        if (al) { found = {sc: pick.sc, dec, y: it.y, al: withSc({...al, y0: it.y, year: it.y}, pick.sc, "Vol · escale " + (k + 1))}; break; }
      }
      if (!found && itunesDown() && tries > 1) break;
    }
    if (!found) break;
    stops.push(found); usedDec.add(found.dec); cur = found.sc.id;
  }
  return stops;
}
export const flightLabel = stops => stops.map(s => s.sc.lieu.split(" · ")[0] + " " + s.y).join(" → ");

/* ---------- disque du jour : le même pour tout le monde, un jour donné ---------- */
export function dayPick(d = new Date()) {
  const key = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  let h = 2166136261; for (const c of key) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h >>>= 0;
  const sc = SCENES10[h % SCENES10.length], it = sc.items[(h >>> 8) % sc.items.length];
  return {sc, it, key};
}
