/* =====================================================================
   ÉCRAN BAC : un bac de disquaire en vue plongeante, plein écran.
   · Tirer vers le bas = feuilleter : le disque de devant bascule vers toi et révèle le suivant ;
     pousser vers le haut = revenir. Élan et calage sur chaque disque.
   · Toucher la pochette du devant = la sortir (vers la Platine) ; toucher sa tranche = fiche album ;
     glisser à gauche = l'écarter.
   · Infini vers le bas : quand la scène n'a plus d'inédit, le bac s'élargit tout seul (autres époques,
     artistes voisins, reste du monde) — anti-boucle respecté, chaque disque dit pourquoi il est là.
   · Disque du jour : badge compact en haut à droite, il ne recouvre jamais le bac.
   ===================================================================== */
import "./bac.css";
import {el, btn, svgBtn, ICON, cover, openSheet, closeSheet, toast} from "../../core/dom";
import * as CUR from "../discovery/curation";
import {makeStream, type Stream} from "../discovery/discover";
import {SET, saveSet, markSeen, akey} from "../../core/store";
import {P} from "../platine/player";
import {keepBtn, albumSheet} from "../../shared/ui-common";
import {dayCard, dayBadge} from "./ui-day";
import {NAV} from "../../app/nav";
import type {Album} from "../../core/types";
import type {Scene, CurItem} from "../discovery/types";
import {metrics, pose, settle, resist, DRAG_PX_PER_RECORD, type CrateMetrics} from "./crate3d";
import {knownTint, readTint, fallbackTint, textOn} from "./tint";

const SCENES10 = CUR.SCENES10 as unknown as Scene[];
const SC = CUR.SC as unknown as Map<string, Scene>;
const itemsFor = CUR.itemsFor as unknown as (sc: Scene, dec: number | null) => CurItem[];
const decLabel = CUR.decLabel as (d: number) => string;

/* ---------- réglages ---------- */
/** glisser à gauche de plus de … px = écarter le disque */
export const DISMISS_PX = 80;
/** un disque resté devant … ms compte comme « proposé » (anti-boucle) */
export const SEEN_AFTER_MS = 1500;
/** quand il reste moins de … disques derrière, on en sort d'autres */
export const REFILL_LEFT = 5;
export const advLabel = (a: number) => a < .25 ? "familier" : a < .55 ? "entre-deux" : a < .8 ? "curieux" : "aventure";
/** paliers d'élargissement quand la scène est épuisée */
export const WIDEN = [
  {msg: "Plus rien d'inédit à cette époque · le bac s'ouvre aux autres époques"},
  {msg: "Plus rien d'inédit dans la Sélection · place aux artistes voisins"},
  {msg: "Scène épuisée · le bac part explorer le reste du monde"}
];

/* ---------- état ---------- */
interface BacState {
  sc: Scene | null; dec: number | null; st: Stream | null; pool: Album[];
  /** position de lecture (0 = premier disque ; peut être fractionnaire pendant un geste) */
  pos: number; i: number; loading: boolean; done: boolean; tok: number;
  seenT: ReturnType<typeof setTimeout> | undefined; adv?: number; gdec?: number | null; widen: number;
}
const B: BacState = {sc: null, dec: null, st: null, pool: [], pos: 0, i: 0, loading: false, done: false, tok: 0, seenT: undefined, widen: 0};
let V: HTMLElement | null = null, M: CrateMetrics = metrics(0, 0);
const front = () => B.pool[B.i] || null;
const scene = () => B.sc as Scene;
const last = () => Math.max(0, B.pool.length - 1);
const $id = (id: string) => document.getElementById(id);

export function mountBac(view: HTMLElement) {
  V = view;
  if (typeof window !== "undefined") window.addEventListener("resize", () => { measure(); layout(); });
}
export function bacSet(scId: string, dec?: number | null) {
  B.sc = SC.get(scId) || SCENES10[0]; B.dec = dec || null; restart();
}
export function showBac() {
  if (!B.sc) {
    B.sc = (P.al && P.al.sc && SC.get(P.al.sc)) || SC.get(String(SET.lastSc)) || SCENES10[0];
    B.dec = SET.dec && itemsFor(B.sc, SET.dec).length ? SET.dec : null; restart();
  } else if (B.adv !== SET.adv || B.gdec !== SET.dec) {
    if (B.gdec !== SET.dec) B.dec = SET.dec && itemsFor(B.sc, SET.dec).length ? SET.dec : B.dec;
    restart();
  } else if (V && !V.firstChild) render();
  requestAnimationFrame(() => { measure(); layout(); });
}
function newStream() {
  const w = B.widen, adv = w >= 3 ? 1 : w === 2 ? Math.max(SET.adv, .75) : SET.adv;
  B.st = makeStream({sc: scene().id, dec: w >= 1 ? null : B.dec, adv, seenOk: !!SET.showSeen, exclude: B.pool.map(akey)});
}
function restart() {
  B.tok++; B.pool = []; B.pos = 0; B.i = 0; B.done = false; B.loading = false; B.adv = SET.adv; B.gdec = SET.dec; B.widen = 0;
  stopAnim();
  SET.lastSc = scene().id; saveSet();
  newStream();
  render(); more();
}

/* ---------- écran ---------- */
function kickText() {
  return (B.dec && B.widen < 1 ? decLabel(B.dec) : "Toutes époques") + " · " + advLabel(SET.adv) + (B.widen >= 2 ? " · élargi" : "");
}
function render() {
  if (!V) return; V.textContent = "";
  const h = el("header", "vhead bac-head"), t = el("div");
  /* le nom de la scène est le bouton « Changer » (scène + époque) */
  const title = btn("bac-title", null, () => chooser()); title.setAttribute("aria-label", "Changer de scène ou d'époque · " + scene().nom);
  title.append(el("h1", "", scene().nom), el("i", "", "▾"));
  t.append(el("div", "kick", kickText()), title);
  h.append(t, dayBadge(() => openSheet(dayCard("full"), {closeButton: true}))); V.appendChild(h);
  const box = el("div", "binbox"); const bin = el("div", "bin"); bin.id = "bin"; box.appendChild(bin); V.appendChild(box);
  const why = el("button", "bwhy"); why.id = "bwhy"; why.type = "button"; why.addEventListener("click", () => { const al = front(); if (al) albumSheet(al, playCtx()); });
  V.appendChild(why);
  const end = el("div", "bend"); end.id = "bend"; V.appendChild(end);
  const row = el("div", "crow");
  const go = btn("big cop", null, () => takeOut()); go.innerHTML = ICON.vinyl + "<span>Sortir le disque</span>";
  row.append(svgBtn("rb", ICON.x, "Écarter ce disque", () => dismiss(B.i)), go, keepBtn(() => front(), "rb")); V.appendChild(row);
  initBin(bin); drawBin(); measure(); layout(); updInfo();
}
const playCtx = () => ({ctx: {kind: "bac", label: "Bac " + scene().nom + (B.dec && B.widen < 1 ? " · " + decLabel(B.dec) : "")}});

/* ---------- « Changer » : quelle scène, quelle époque ---------- */
function chooser() {
  const root = el("div", "sh-pad");
  root.append(el("div", "kick", "Remplir le bac"), el("h2", "sh-h", "Quelle scène, quelle époque ?"));
  const g = el("div", "scgrid"); root.appendChild(g);
  let sc = scene(), dec = B.dec;
  const decs = el("div", "sc-decs"); root.appendChild(decs);
  const draw = () => {
    g.textContent = "";
    SCENES10.forEach(s => {
      const b = btn("scbtn" + (s === sc ? " on" : ""), null, () => { sc = s; if (dec && !itemsFor(sc, dec).length) dec = null; draw(); });
      b.style.setProperty("--a", s.acc); b.append(el("b", "", s.nom), el("span", "", s.lieu.split(" · ")[0] + " · " + s.annees.replace(/\s/g, ""))); g.appendChild(b);
    });
    decs.textContent = "";
    [null, ...sc.decs].forEach(d => decs.appendChild(btn("dchip" + (dec === d ? " on" : ""), d ? decLabel(d) : "Toutes", () => { dec = d; draw(); })));
  };
  draw();
  root.appendChild(btn("big cop", "Remplir le bac", () => { closeSheet(); B.sc = sc; B.dec = dec; restart(); }));
  openSheet(root, {tall: true, closeButton: true});
}

/* ---------- remplir le bac : flux anti-boucle, puis élargissement automatique ---------- */
async function more(): Promise<void> {
  if (B.loading || B.done || !B.st) return; B.loading = true; const tok = B.tok;
  const got = await B.st.next(6);
  if (tok !== B.tok) return; B.loading = false;
  if (!got.length) {
    /* scène épuisée : palier suivant (on saute « autres époques » si aucune époque n'était choisie) */
    if (B.widen === 0 && !B.dec) B.widen = 1;
    if (B.widen < 3) {
      toast(WIDEN[B.widen].msg); B.widen++; newStream();
      const k = V?.querySelector(".bac-head .kick"); if (k) k.textContent = kickText();
      return more();
    }
    B.done = true; updInfo(); return;
  }
  const from = B.pool.length; B.pool.push(...got); appendBin(from); layout();
  if (!from) updInfo();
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
  r.querySelector("img")?.setAttribute("draggable", "false");
  applyTint(r, al);
  return r;
}
function drawBin() {
  const b = $id("bin"); if (!b) return; b.textContent = "";
  if (!B.pool.length) { const r = el("div", "rec skel"); r.append(el("div", "rec-top"), el("div", "cov")); b.appendChild(r); return; }
  B.pool.forEach((al, i) => b.appendChild(rec(al, i)));
}
function appendBin(from: number) {
  const b = $id("bin"); if (!b) return; b.querySelector(".skel")?.remove();
  for (let i = from; i < B.pool.length; i++) b.appendChild(rec(B.pool[i], i));
}
function measure() {
  const b = $id("bin"); if (!b) return;
  const r = b.getBoundingClientRect(); M = metrics(r.width, r.height); b.style.setProperty("--w", M.w + "px");
}
function layout() {
  const b = $id("bin"); if (!b) return;
  b.querySelectorAll<HTMLElement>(".rec").forEach(r => {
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

/* ---------- animation de calage (interruptible : un doigt posé l'arrête net) ---------- */
let animId = 0, target = 0;
function stopAnim() { if (animId) cancelAnimationFrame(animId); animId = 0; }
export function goTo(t: number) {
  target = Math.max(0, Math.min(last(), t)); stopAnim();
  let prev = performance.now();
  const step = (now: number) => {
    const dt = Math.min(64, now - prev); prev = now;
    B.pos += (target - B.pos) * (1 - Math.exp(-dt / 75));        // approche amortie, sans rebond
    if (Math.abs(target - B.pos) < .002) { B.pos = target; animId = 0; layout(); return; }
    layout(); animId = requestAnimationFrame(step);
  };
  animId = requestAnimationFrame(step);
}

/* ---------- geste ---------- */
function initBin(b: HTMLElement) {
  let sx = 0, sy = 0, sp = 0, down = false, mode = "", r: HTMLElement | null = null, onTop = false, t0 = 0, samples: [number, number][] = [];
  b.addEventListener("pointerdown", e => {
    stopAnim(); down = true; sx = e.clientX; sy = e.clientY; sp = B.pos; mode = ""; t0 = Date.now(); samples = [[e.timeStamp, e.clientY]];
    r = (e.target as Element).closest<HTMLElement>(".rec"); onTop = !!(e.target as Element).closest(".rec-top");
    try { b.setPointerCapture(e.pointerId); } catch (x) { /* */ }
  });
  b.addEventListener("pointermove", e => {
    if (!down) return; const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!mode && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) mode = Math.abs(dx) > Math.abs(dy) * 1.3 && r && +(r.dataset.i || -1) === B.i ? "x" : "y";
    if (mode === "x" && r) { r.classList.add("drag"); r.style.translate = `${Math.min(0, dx)}px 0`; r.style.rotate = `${Math.min(0, dx) / 30}deg`; }
    else if (mode === "y") {
      B.pos = resist(sp + dy / DRAG_PX_PER_RECORD, last()); layout();
      samples.push([e.timeStamp, e.clientY]); if (samples.length > 12) samples.shift();
    }
  });
  const up = (e: PointerEvent, cancel = false) => {
    if (!down) return; down = false; const dx = e.clientX - sx;
    if (mode === "x" && r) {
      const rr = r; rr.classList.remove("drag");
      if (!cancel && dx < -DISMISS_PX) { dismiss(+(rr.dataset.i || 0)); return; }
      rr.classList.add("back"); rr.style.translate = ""; rr.style.rotate = ""; setTimeout(() => rr.classList.remove("back"), 320); return;
    }
    if (mode === "y") {
      /* vitesse sur les 100 dernières ms (au moins 30 ms d'écart, sinon pas d'élan) */
      const end = samples[samples.length - 1], start = samples.find(s => end[0] - s[0] <= 100) || samples[0];
      const dt = end[0] - start[0];
      const v = dt >= 30 ? ((end[1] - start[1]) / dt) * 1000 / DRAG_PX_PER_RECORD : 0;   // disques par seconde
      goTo(settle(B.pos, cancel ? 0 : v, last())); return;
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
    B.pos = resist(B.pos + e.deltaY / (DRAG_PX_PER_RECORD * 1.4), last()); layout();
    clearTimeout(wheelT); wheelT = setTimeout(() => goTo(Math.round(B.pos)), 120);
  }, {passive: false});
}

/** écarter : le disque part à gauche, il est mémorisé comme « proposé » et ne reviendra pas */
function dismiss(i: number) {
  if (!B.pool.length) return; const b = $id("bin"), r = b?.querySelector<HTMLElement>(`.rec[data-i="${i}"]`);
  const al = B.pool[i]; if (al) markSeen(al);
  const kill = () => {
    B.pool.splice(i, 1);
    b?.querySelectorAll<HTMLElement>(".rec").forEach(x => { const j = +(x.dataset.i || -1); if (j > i) x.dataset.i = String(j - 1); });
    r?.remove(); B.pos = Math.min(B.pos, last()); B.i = -1; layout(); updInfo();
  };
  if (r) { r.classList.remove("drag"); r.classList.add("gone"); setTimeout(kill, 340); } else kill();
}
/** sortir le disque : il monte hors du bac, puis part sur la platine */
function takeOut(r?: HTMLElement | null) {
  const al = front(); if (!al) return;
  r = r || document.querySelector<HTMLElement>(`#bin .rec[data-i="${B.i}"]`);
  markSeen(al);
  if (r) { const rr = r; rr.classList.add("out"); setTimeout(() => rr.classList.remove("out"), 900); }
  setTimeout(() => NAV.play(al, playCtx()), r ? 420 : 0);
}
function updInfo() {
  const w = $id("bwhy"), end = $id("bend"); if (!w || !end) return;
  clearTimeout(B.seenT); end.textContent = "";
  const al = front();
  if (!al) {
    w.textContent = B.done ? "Tout ce qui correspond t'a déjà été proposé." : "Je sors le bac…";
    if (B.done) end.append(btn("lnk", "Changer de scène", () => chooser()), btn("lnk", "Revoir les déjà proposés", () => { SET.showSeen = true; saveSet(); restart(); }));
    return;
  }
  w.textContent = al.why ? "Pourquoi ce disque : " + al.why : "";
  if (B.done && B.i >= last()) end.append(btn("lnk", "Changer de scène", () => chooser()), btn("lnk", "Revoir les déjà proposés", () => { SET.showSeen = true; saveSet(); restart(); }));
  /* resté devant assez longtemps = proposé (ne reviendra plus) */
  B.seenT = setTimeout(() => { if (front() === al) markSeen(al); }, SEEN_AFTER_MS);
}
export const bacState = B;
export const bacKey = (al: Album) => akey(al);
