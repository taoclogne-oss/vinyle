/* =====================================================================
   ÉCRAN BAC : un bac de disquaire en vue plongeante, plein écran.
   · Tirer vers le bas = feuilleter : le disque de devant bascule vers toi et révèle le suivant ;
     pousser vers le haut = revenir. Élan et calage sur chaque disque.
   · Toucher la pochette du devant = la sortir (vers la Platine) ; toucher sa tranche = fiche album ;
     glisser à gauche = l'écarter.
   · Genre strict : un bac de City Pop ne propose QUE de la City Pop (Sélection + tous les albums des artistes
     de la scène). Rechargement anticipé ; si une époque est choisie et épuisée, on passe aux autres époques
     du même genre ; au bout du genre, le bac le dit et propose « Tous les genres » (choix explicite).
   · Disque du jour : badge compact en haut à droite, il ne recouvre jamais le bac.
   ===================================================================== */
import "./bac.css";
import {el, btn, svgBtn, ICON, cover, openSheet, closeSheet, toast} from "../../core/dom";
import * as CUR from "../discovery/curation";
import {makeStream, makeMixStream, sceneById, type Stream} from "../discovery/discover";
import {SET, saveSet, markSeen, akey} from "../../core/store";
import {P} from "../platine/player";
import {keepBtn, albumSheet} from "../../shared/ui-common";
import {dayCard, dayBadge} from "./ui-day";
import {NAV} from "../../app/nav";
import type {Album} from "../../core/types";
import type {Scene, CurItem} from "../discovery/types";
import {metrics, pose, settle, resist, springStep, DRAG_PX_PER_RECORD, MAX_VELOCITY, type CrateMetrics} from "./crate3d";
import {knownTint, readTint, fallbackTint, textOn} from "./tint";
import {t as T, tk, lbl, countryName} from "../../i18n/i18n";
import {WORLD, FAMILIES, familyOf} from "../../data/mondial";
import {WORLD_ARTISTS} from "../../data/mondial-artistes";
import {COUNTRIES as COUNTRIES_JS} from "../../data/countries";
import {ukey} from "../../core/util";

const SCENES10 = CUR.SCENES10 as unknown as Scene[];
const itemsFor = CUR.itemsFor as unknown as (sc: Scene, dec: number | null) => CurItem[];
const decLabel = CUR.decLabel as (d: number) => string;

/* ---------- réglages ---------- */
/** glisser à gauche de plus de … px = écarter le disque */
export const DISMISS_PX = 80;
/** … ou un coup rapide : au moins FLICK_MIN_PX vers la gauche, à plus de FLICK_SPEED px/ms (350 px/s) */
export const FLICK_MIN_PX = 30, FLICK_SPEED = .35;
/** un disque resté devant … ms compte comme « proposé » (anti-boucle) */
export const SEEN_AFTER_MS = 1500;
/** quand il reste moins de … disques derrière, on en sort d'autres */
export const REFILL_LEFT = 8;
/** disques sortis d'affilée quand le bac se remplit */
export const BATCH = 6;
/** nom du bac global (toutes les scènes mélangées, sur choix explicite) */
export const ALL_LABEL = tk("Tous les genres");

/* ---------- état ---------- */
interface BacState {
  sc: Scene | null; dec: number | null; st: Stream | null; pool: Album[];
  /** true = bac « Tous les genres » (mélange explicite) ; false = genre strict de la scène `sc` */
  all: boolean;
  /** position de lecture (0 = premier disque ; peut être fractionnaire pendant un geste) */
  pos: number; i: number; loading: boolean; done: boolean; tok: number;
  seenT: ReturnType<typeof setTimeout> | undefined; gdec?: number | null;
  /** 1 = l'époque choisie est épuisée, on continue sur toutes les époques du même genre */
  widen: number;
}
const B: BacState = {sc: null, dec: null, st: null, pool: [], all: false, pos: 0, i: 0, loading: false, done: false, tok: 0, seenT: undefined, widen: 0};
let V: HTMLElement | null = null, M: CrateMetrics = metrics(0, 0);
const front = () => B.pool[B.i] || null;
const scene = () => B.sc as Scene;
const label = () => B.all ? T(ALL_LABEL) : scene().nom;
const allDecs = () => [...new Set(SCENES10.flatMap(s => s.decs))].sort();
const hasDec = (dec: number | null) => !!dec && (B.all ? SCENES10.some(s => itemsFor(s, dec).length) : itemsFor(scene(), dec).length > 0);
const last = () => Math.max(0, B.pool.length - 1);
const $id = (id: string) => document.getElementById(id);

export function mountBac(view: HTMLElement) {
  V = view;
  if (typeof window !== "undefined") window.addEventListener("resize", () => { measure(); layout(); });
}
export function bacSet(scId: string, dec?: number | null) {
  B.all = false; B.sc = sceneById(scId) || SCENES10[0]; B.dec = dec || null; restart();
}
export function showBac() {
  if (!B.sc) {
    B.all = SET.lastSc === "all";
    B.sc = (!B.all && P.al && P.al.sc && sceneById(P.al.sc)) || sceneById(String(SET.lastSc)) || SCENES10[0];
    B.dec = hasDec(SET.dec) ? SET.dec : null; restart();
  } else if (B.gdec !== SET.dec) {
    if (B.gdec !== SET.dec) B.dec = hasDec(SET.dec) ? SET.dec : B.dec;
    restart();
  } else if (V && !V.firstChild) render();
  requestAnimationFrame(() => { measure(); layout(); });
}
/** langue changée : on redessine l'écran (le contenu du bac reste le même) */
export function refreshBac() { if (V && V.firstChild) { stopAnim(); render(); } }
function newStream() {
  const o = {dec: B.widen >= 1 ? null : B.dec, seenOk: !!SET.showSeen, exclude: B.pool.map(akey)};
  B.st = B.all ? makeMixStream(o) : makeStream({...o, sc: scene().id, strict: true});
}
function restart() {
  B.tok++; B.pool = []; B.pos = 0; B.i = 0; B.done = false; B.loading = false; B.gdec = SET.dec; B.widen = 0;
  stopAnim();
  SET.lastSc = B.all ? "all" : scene().id; saveSet();
  newStream();
  render(); more();
}

/* ---------- écran ---------- */
function kickText() {
  return B.dec && B.widen < 1 ? decLabel(B.dec) : T("Toutes époques");
}
function render() {
  if (!V) return; V.textContent = "";
  const h = el("header", "vhead bac-head"), t = el("div");
  /* le nom de la scène est le bouton « Changer » (scène + époque) */
  const title = btn("bac-title", null, () => chooser()); title.setAttribute("aria-label", T("Changer de scène ou d'époque · {0}", {0: label()}));
  title.append(el("h1", "", label()), el("i", "", "▾"));
  t.append(el("div", "kick", kickText()), title);
  h.append(t, dayBadge(() => openSheet(dayCard("full"), {closeButton: true}))); V.appendChild(h);
  const box = el("div", "binbox"); const bin = el("div", "bin"); bin.id = "bin"; box.appendChild(bin); V.appendChild(box);
  const why = el("button", "bwhy"); why.id = "bwhy"; why.type = "button"; why.addEventListener("click", () => { const al = front(); if (al) albumSheet(al, playCtx()); });
  V.appendChild(why);
  const end = el("div", "bend"); end.id = "bend"; V.appendChild(end);
  const row = el("div", "crow");
  const go = btn("big cop", null, () => takeOut()); go.innerHTML = ICON.vinyl + "<span>" + T("Sortir le disque") + "</span>";
  row.append(svgBtn("rb", ICON.x, T("Écarter ce disque"), () => dismiss(B.i)), go, keepBtn(() => front(), "rb")); V.appendChild(row);
  initBin(bin); drawBin(); measure(); layout(); updInfo();
  /* la place change sans redimensionner la fenêtre (mini-lecteur qui apparaît, barres de Safari) : on recalcule */
  binRO?.disconnect();
  if (typeof ResizeObserver !== "undefined") { binRO = new ResizeObserver(() => { measure(); layout(); }); binRO.observe(box); }
}
let binRO: ResizeObserver | null = null;
const playCtx = () => ({ctx: {kind: "bac", ...lbl(tk("Bac {0}"), {0: label() + (B.dec && B.widen < 1 ? " · " + decLabel(B.dec) : "")})}});

/* ---------- « Changer » : quelle scène (ou tous les genres), quelle époque ---------- */
function chooser() {
  const root = el("div", "sh-pad bac-pick");
  root.append(el("div", "kick", T("Remplir le bac")), el("h2", "sh-h", T("Quel genre, quelle époque ?")));
  const g = el("div", "scgrid"); root.appendChild(g);
  /* sc = null → « Tous les genres » */
  let sc: Scene | null = B.all ? null : scene(), dec = B.dec, fam: string | null = null;
  const allBtn = el("div"); root.insertBefore(allBtn, g);
  const decs = el("div", "sc-decs"); root.appendChild(decs);
  const decsOf = (s: Scene | null) => s ? s.decs : allDecs();
  const draw = () => {
    allBtn.textContent = "";
    const a = btn("scbtn wide" + (sc === null ? " on" : ""), null, () => { sc = null; draw(); });
    a.append(el("b", "", T(ALL_LABEL)), el("span", "", T("Découverte libre · toutes les scènes mélangées"))); allBtn.appendChild(a);
    g.textContent = "";
    SCENES10.forEach(s => {
      const b = btn("scbtn" + (s === sc ? " on" : ""), null, () => { sc = s; if (dec && !itemsFor(s, dec).length) dec = null; draw(); });
      b.style.setProperty("--a", s.acc); b.append(el("b", "", s.nom), el("span", "", s.lieu.split(" · ")[0] + " · " + s.annees.replace(/\s/g, ""))); g.appendChild(b);
    });
    decs.textContent = "";
    [null, ...decsOf(sc)].forEach(d => decs.appendChild(btn("dchip" + (dec === d ? " on" : ""), d ? decLabel(d) : T("Toutes"), () => { dec = d; draw(); })));
    list.querySelectorAll<HTMLElement>(".gs-row").forEach(r => r.classList.toggle("on", !!sc && r.dataset.id === sc.id));
  };
  /* tous les genres du monde qui ont des disques vérifiés (Atlas) : recherche + familles, toucher = choisir */
  const n = bacGenres("", null).length;
  root.append(el("div", "kick bac-pick-h", T("Tous les genres du monde · {n}", {n})));
  const inp = el("input", "gs-in"); inp.type = "search"; inp.placeholder = T("Genre, ville, pays, artiste…"); inp.enterKeyHint = "search"; inp.autocapitalize = "none"; inp.autocomplete = "off"; inp.spellcheck = false; inp.setAttribute("aria-label", T("Chercher un genre"));
  const fams = el("div", "sc-decs gs-fams"), list = el("div", "gs-res");
  root.append(inp, fams, list);
  const drawFams = () => {
    fams.textContent = "";
    [null, ...FAMILIES.map(f => f[0])].forEach(id => {
      const f = id ? familyOf(id) : null, b = btn("dchip" + (fam === id ? " on" : ""), f ? f[1] : T("Toutes familles"), () => { fam = id; drawFams(); drawList(); });
      if (f) b.style.setProperty("--f", f[2]); fams.appendChild(b);
    });
  };
  const drawList = () => {
    list.textContent = "";
    const hits = bacGenres(inp.value, fam);
    if (!hits.length) { list.appendChild(el("p", "empty sm", T("Aucun genre trouvé."))); return; }
    const frag = document.createDocumentFragment();
    hits.forEach(h => {
      const r = btn("gs-row" + (sc && sc.id === h.id ? " on" : ""), null, () => { const w = sceneById(h.id); if (!w) return; sc = w; dec = null; draw(); });
      r.dataset.id = h.id; r.style.setProperty("--a", h.acc);
      const d = el("div"); d.append(el("b", "", h.nom), el("span", "", h.sub)); r.append(el("i", "gs-dot"), d); frag.appendChild(r);
    });
    list.appendChild(frag);
  };
  inp.addEventListener("input", drawList);
  drawFams(); drawList(); draw();
  const go = btn("big cop bac-pick-go", T("Remplir le bac"), () => { closeSheet(); B.all = sc === null; if (sc) B.sc = sc; B.dec = dec; restart(); });
  root.appendChild(go);
  openSheet(root, {tall: true, closeButton: true});
}

/* ---------- genres de l'Atlas qui ont des disques vérifiés (pour le choix du bac ; pur : testé) ---------- */
export interface BacGenre { id: string; nom: string; sub: string; acc: string; fam: string }
const COUNTRY_FR: Record<string, string> = Object.fromEntries((COUNTRIES_JS as unknown as {c: string; name: string}[]).map(c => [c.c, c.name]));
/** cherche par nom, ville, pays ou artiste (sans accents ni majuscules) ; triés par nom */
export function bacGenres(q: string, fam: string | null): BacGenre[] {
  const k = ukey(q), out: (BacGenre & {s: number})[] = [];
  for (const g of WORLD) {
    if (fam && g.fam !== fam) continue;
    const arts = WORLD_ARTISTS.get(g.id); if (!arts || !arts.length) continue;
    const c = countryName(g.pays, COUNTRY_FR[g.pays] || g.pays), n = ukey(g.nom);
    const s = !k ? 1 : n.startsWith(k) ? 3 : n.includes(k) ? 2 : [g.ville, c, COUNTRY_FR[g.pays] || "", ...arts.map(a => a.n)].some(x => ukey(x).includes(k)) ? 1 : 0;
    if (s) out.push({id: g.id, nom: g.nom, sub: (g.ville && g.ville !== c ? g.ville + " · " + c : c) + " · " + g.annees, acc: g.acc, fam: g.fam, s});
  }
  return out.sort((a, b) => b.s - a.s || a.nom.localeCompare(b.nom)).map(({s: _s, ...h}) => h);
}

/* ---------- remplir le bac : flux anti-boucle, puis élargissement automatique ---------- */
async function more(): Promise<void> {
  if (B.loading || B.done || !B.st) return; B.loading = true; const tok = B.tok;
  /* un disque à la fois : chacun apparaît dès qu'il est trouvé (avant : on attendait un lot de 6, jusqu'à une minute) */
  let got = 0;
  /* une recherche vide (artiste sans album utilisable…) ne veut pas dire « fini » : seul le flux décide (st.done) ;
     on réessaie jusqu'à 24 fois, comme le faisait l'ancien lot de 6 */
  for (let k = 0, miss = 0; k < BATCH && miss < BATCH * 4; k++) {
    const one = await B.st.next(1);
    if (tok !== B.tok) return;
    if (!one.length) { if (B.st.done) break; miss++; k--; continue; }
    const from = B.pool.length; B.pool.push(...one); appendBin(from); layout(); if (!from) updInfo();
    got += one.length; if (B.st.done) break;
  }
  B.loading = false;
  if (!got) {
    /* époque choisie épuisée : on continue sur toutes les époques, MÊME genre */
    if (B.widen === 0 && B.dec) {
      toast(T("Plus rien d'inédit en {0} · le bac continue sur toutes les époques ({1})", {0: decLabel(B.dec), 1: label()}));
      B.widen = 1; newStream();
      const k = V?.querySelector(".bac-head .kick"); if (k) k.textContent = kickText();
      return more();
    }
    /* au bout du genre : on le dit, sans jamais mélanger d'autres styles */
    B.done = true; toast(endText()); updInfo(); return;
  }
  layout();   // encore près du bout ? on continue d'en sortir
}

/* ---------- le bac en 3D ---------- */
function applyTint(r: HTMLElement, al: Album) {
  const set = (c: string) => { r.style.setProperty("--tint", c); r.style.setProperty("--tint-ink", textOn(c)); };
  set(knownTint(al) || fallbackTint(al));
  if (!knownTint(al)) readTint(al).then(c => { if (c) set(c); });
}
function rec(al: Album, i: number) {
  const r = el("div", "rec"); r.dataset.i = String(i);
  const top = el("div", "rec-top"); top.append(el("b", "", al.t), el("span", "", al.a + (al.y0 || al.year ? " · " + (al.y0 || al.year) : "")));
  r.append(top, cover(al, true), el("i", "shade"));
  /* pochette chargée et décodée d'avance (pas de chargement « paresseux ») : prête quand elle passe devant */
  const im = r.querySelector("img"); if (im) { im.setAttribute("draggable", "false"); im.loading = "eager"; }
  applyTint(r, al);
  return r;
}
function drawBin() {
  const b = $id("bin"); if (!b) return; b.textContent = "";
  if (!B.pool.length) { const r = el("div", "rec skel"); r.append(el("div", "rec-top"), el("div", "cov")); b.appendChild(r); return; }
  syncWindow(b);
}
function appendBin(_from: number) {
  const b = $id("bin"); if (!b) return; b.querySelector(".skel")?.remove(); syncWindow(b);
}
/** seules les pochettes proches du devant existent dans la page (les autres sont retirées, puis recréées si on revient) */
export const WINDOW_BEHIND = 2, WINDOW_AHEAD = 6;
function syncWindow(b: HTMLElement) {
  if (!B.pool.length) return;
  const lo = Math.max(0, Math.floor(B.pos) - WINDOW_BEHIND), hi = Math.min(last(), Math.ceil(B.pos) + WINDOW_AHEAD), have = new Set<number>();
  b.querySelectorAll<HTMLElement>(".rec:not(.skel)").forEach(r => {
    const i = +(r.dataset.i || -1);
    if (i < lo || i > hi) { if (!r.classList.contains("gone") && !r.classList.contains("out")) r.remove(); } else have.add(i);
  });
  for (let i = lo; i <= hi; i++) if (!have.has(i) && B.pool[i]) b.appendChild(rec(B.pool[i], i));
}
function measure() {
  const b = $id("bin"); if (!b) return;
  const r = b.getBoundingClientRect(); M = metrics(r.width, r.height); b.style.setProperty("--w", M.w + "px");
}
/** pendant le geste : un seul calcul d'affichage par image (le doigt envoie souvent plus d'événements que l'écran n'affiche d'images) */
let layoutRaf = 0;
function requestLayout() { if (!layoutRaf) layoutRaf = requestAnimationFrame(() => { layoutRaf = 0; layout(); }); }
function layout() {
  const b = $id("bin"); if (!b) return;
  syncWindow(b);
  b.querySelectorAll<HTMLElement>(".rec").forEach(r => {
    if (r.classList.contains("gone")) return;                                     // en train de sortir : on n'y touche plus
    const i = r.classList.contains("skel") ? 0 : +(r.dataset.i || 0), p = pose(i - B.pos, M);
    if (p.hidden) { r.style.visibility = "hidden"; return; }
    r.style.visibility = ""; r.style.transform = p.transform; r.style.zIndex = String(p.z);
    (r.querySelector(".shade") as HTMLElement | null)?.style.setProperty("opacity", String(p.shade));
    r.classList.toggle("on", i === B.i);
  });
  const i = Math.max(0, Math.min(last(), Math.round(B.pos)));
  if (i !== B.i) { B.i = i; b.querySelectorAll(".rec.on").forEach(x => x.classList.remove("on")); b.querySelector(`.rec[data-i="${i}"]`)?.classList.add("on"); updInfo(); }
  if (B.pool.length && B.i > B.pool.length - REFILL_LEFT) more();
}

/* ---------- animation de calage (interruptible : un doigt posé l'arrête net) ----------
   Ressort amorti sans rebond, qui part de la position ET de la vitesse du doigt au lâcher (v en disques/s) :
   pas de cassure entre le geste et l'animation. */
let animId = 0, target = 0;
function stopAnim() { if (animId) cancelAnimationFrame(animId); animId = 0; }
export function goTo(t: number, v0 = 0) {
  target = Math.max(0, Math.min(last(), t)); stopAnim();
  let prev = performance.now(), v = Math.max(-MAX_VELOCITY, Math.min(MAX_VELOCITY, v0));
  const step = (now: number) => {
    const dt = Math.min(.064, Math.max(0, now - prev) / 1000); prev = now;
    const [x, nv] = springStep(B.pos - target, v, dt); B.pos = target + x; v = nv;
    if (Math.abs(x) < .002 && Math.abs(v) < .05) { B.pos = target; animId = 0; layout(); return; }
    layout(); animId = requestAnimationFrame(step);
  };
  animId = requestAnimationFrame(step);
}

/* ---------- geste ---------- */
function initBin(b: HTMLElement) {
  let sx = 0, sy = 0, sp = 0, down = false, pid = -1, mode = "", r: HTMLElement | null = null, onTop = false, t0 = 0, ts0 = 0, samples: [number, number][] = [];
  b.addEventListener("pointerdown", e => {
    if (down) return;                                // un 2e doigt pendant le geste est ignoré (sinon le disque saute)
    stopAnim(); b.classList.remove("shift"); down = true; pid = e.pointerId; sx = e.clientX; sy = e.clientY; sp = B.pos; mode = ""; t0 = Date.now(); ts0 = e.timeStamp; samples = [[e.timeStamp, e.clientY]];
    r = (e.target as Element).closest<HTMLElement>(".rec"); onTop = !!(e.target as Element).closest(".rec-top");
    try { b.setPointerCapture(e.pointerId); } catch (x) { /* */ }
  });
  b.addEventListener("pointermove", e => {
    if (!down || e.pointerId !== pid) return; const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!mode && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) mode = Math.abs(dx) > Math.abs(dy) * 1.3 && r && +(r.dataset.i || -1) === B.i ? "x" : "y";
    if (mode === "x" && r) { r.classList.add("drag"); r.style.translate = `${Math.min(0, dx)}px 0`; r.style.rotate = `${Math.min(0, dx) / 30}deg`; }
    else if (mode === "y") {
      B.pos = resist(sp + dy / DRAG_PX_PER_RECORD, last()); requestLayout();
      samples.push([e.timeStamp, e.clientY]); if (samples.length > 12) samples.shift();
    }
  });
  const up = (e: PointerEvent, cancel = false) => {
    if (!down || e.pointerId !== pid) return; down = false; const dx = e.clientX - sx;
    if (mode === "x" && r) {
      const rr = r; rr.classList.remove("drag");
      /* écarter : assez loin, OU un coup rapide (vitesse moyenne du geste) */
      const ms = e.timeStamp - ts0, flick = ms > 0 && dx < -FLICK_MIN_PX && -dx / ms > FLICK_SPEED;
      if (!cancel && (dx < -DISMISS_PX || flick)) { dismiss(+(rr.dataset.i || 0)); return; }
      rr.classList.add("back"); rr.style.translate = ""; rr.style.rotate = ""; setTimeout(() => rr.classList.remove("back"), 220); return;
    }
    if (mode === "y") {
      /* vitesse sur les 100 dernières ms (au moins 30 ms d'écart, sinon pas d'élan) */
      const end = samples[samples.length - 1], start = samples.find(s => end[0] - s[0] <= 100) || samples[0];
      const dt = end[0] - start[0];
      const v = cancel || dt < 30 ? 0 : ((end[1] - start[1]) / dt) * 1000 / DRAG_PX_PER_RECORD;   // disques par seconde
      goTo(settle(B.pos, v, last()), v); return;
    }
    if (!cancel && Date.now() - t0 < 450 && r && !r.classList.contains("skel")) {
      const i = +(r.dataset.i || 0);
      if (i !== B.i) { goTo(i); return; }                                           // toucher un disque derrière : il vient devant
      if (onTop) { const al = front(); if (al) albumSheet(al, playCtx()); return; }   // tranche = fiche album
      takeOut(r);                                                                     // pochette = sortir le disque
    }
  };
  b.addEventListener("pointerup", e => up(e));
  b.addEventListener("pointercancel", e => up(e, true));
  /* molette / trackpad (ordinateur) : un cran = un disque */
  let wheelT: ReturnType<typeof setTimeout> | undefined;
  b.addEventListener("wheel", e => {
    e.preventDefault(); stopAnim();
    B.pos = resist(B.pos + e.deltaY / (DRAG_PX_PER_RECORD * 1.4), last()); requestLayout();
    clearTimeout(wheelT); wheelT = setTimeout(() => goTo(Math.round(B.pos)), 120);
  }, {passive: false});
}

/** écarter : le disque part à gauche, il est mémorisé comme « proposé » et ne reviendra pas.
    1) tout de suite : la pochette s'en va (animation GPU) et le disque suivant glisse à sa place ;
    2) après l'animation seulement : la sauvegarde (localStorage). */
export const EXIT_MS = 240;
let shiftT: ReturnType<typeof setTimeout> | undefined;
function dismiss(i: number) {
  if (!B.pool.length) return; const b = $id("bin"), r = b?.querySelector<HTMLElement>(`.rec[data-i="${i}"]:not(.gone)`);
  const al = B.pool[i];
  if (r) {
    /* la position laissée par le doigt est retirée en même temps que la classe « gone » est posée :
       la sortie part de là où le doigt a lâché, sans arrêt */
    r.classList.remove("drag", "back"); r.classList.add("gone"); r.dataset.i = "-1";
    r.style.translate = ""; r.style.rotate = "";
    setTimeout(() => r.remove(), EXIT_MS + 60);
  }
  B.pool.splice(i, 1);
  b?.querySelectorAll<HTMLElement>(".rec:not(.gone)").forEach(x => { const j = +(x.dataset.i || -1); if (j > i) x.dataset.i = String(j - 1); });
  B.pos = Math.min(B.pos, last()); B.i = -1;
  if (b) { b.classList.add("shift"); clearTimeout(shiftT); shiftT = setTimeout(() => b.classList.remove("shift"), EXIT_MS + 20); }
  layout();
  if (al) setTimeout(() => markSeen(al), EXIT_MS + 20);
}
/** sortir le disque : il monte hors du bac, puis part sur la platine */
function takeOut(r?: HTMLElement | null) {
  const al = front(); if (!al) return;
  r = r || document.querySelector<HTMLElement>(`#bin .rec[data-i="${B.i}"]`);
  markSeen(al);
  if (r) { const rr = r; rr.classList.add("out"); setTimeout(() => rr.classList.remove("out"), 900); }
  setTimeout(() => NAV.play(al, playCtx()), r ? 420 : 0);
}
const endText = () => B.all ? T("Tout le catalogue t'a été proposé.") : T("Tout le {0} disponible t'a été proposé.", {0: label()});
/** au bout : proposer « Tous les genres » (choix explicite), une autre scène, ou revoir */
function endChoices(end: HTMLElement) {
  if (!B.all) end.appendChild(btn("lnk", T(ALL_LABEL), () => { B.all = true; B.dec = null; restart(); }));
  end.append(btn("lnk", T("Changer de scène"), () => chooser()), btn("lnk", T("Revoir les déjà proposés"), () => { SET.showSeen = true; saveSet(); restart(); }));
}
function updInfo() {
  const w = $id("bwhy"), end = $id("bend"); if (!w || !end) return;
  clearTimeout(B.seenT); end.textContent = "";
  const al = front();
  if (!al) {
    w.textContent = B.done ? endText() : T("Je sors le bac…");
    if (B.done) endChoices(end);
    return;
  }
  w.textContent = al.why ? T("Pourquoi ce disque : {0}", {0: al.why}) : "";
  if (B.done && B.i >= last()) { w.textContent = endText(); endChoices(end); }
  /* resté devant assez longtemps = proposé (ne reviendra plus) */
  B.seenT = setTimeout(() => { if (front() === al) markSeen(al); }, SEEN_AFTER_MS);
}
export const bacState = B;
export const bacKey = (al: Album) => akey(al);
