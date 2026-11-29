/* =====================================================================
   ÉCRAN BAC : feuilleter des disques jamais proposés.
   Feuilletage vertical en 3D légère · toucher la pochette du devant = la sortir (vers la Platine)
   · glisser à gauche = l'écarter · pochettes 100 % opaques, ombre nette.
   Le disque du jour est un bandeau en haut : il ne bloque jamais le bac.
   ===================================================================== */
import "./bac.css";
import {el, btn, svgBtn, ICON, cover, openSheet, closeSheet} from "../../core/dom";
import * as CUR from "../discovery/curation";
import {makeStream, type Stream} from "../discovery/discover";
import {SET, saveSet, markSeen, seenCount, akey} from "../../core/store";
import {P} from "../platine/player";
import {keepBtn, albumSheet} from "../../shared/ui-common";
import {dayCard} from "./ui-day";
import {NAV} from "../../app/nav";
import type {Album} from "../../core/types";
import type {Scene, CurItem} from "../discovery/types";

const SCENES10 = CUR.SCENES10 as unknown as Scene[];
const SC = CUR.SC as unknown as Map<string, Scene>;
const itemsFor = CUR.itemsFor as unknown as (sc: Scene, dec: number | null) => CurItem[];
const decLabel = CUR.decLabel as (d: number) => string;

/* ---------- réglages du feuilletage (purs : testés) ---------- */
/** glisser à gauche de plus de … px = écarter le disque */
export const DISMISS_PX = 80;
/** un disque resté devant … ms compte comme « proposé » (anti-boucle) */
export const SEEN_AFTER_MS = 1500;
/** quand il reste moins de … disques derrière, on en sort d'autres */
export const REFILL_LEFT = 5;
export const advLabel = (a: number) => a < .25 ? "familier" : a < .55 ? "entre-deux" : a < .8 ? "curieux" : "aventure";
/** position 3D d'une pochette selon sa distance au centre (d, en « pas ») ; null = trop loin, masquée sans fondu */
export function recPose(d: number) {
  if (d < -7 || d > 1.6) return null;
  const ad = Math.abs(d);
  const rx = d < 0 ? Math.max(-52, d * 16) : Math.min(68, d * 26), ty = d < 0 ? d * 6 : d * 4, s = 1 - Math.min(ad, 6) * .035;
  return {transform: `translateY(${ty}px) rotateX(${rx}deg) scale(${s})`, z: 500 - Math.round(ad * 10), filter: ad > .5 ? `brightness(${Math.max(.62, 1 - ad * .06)})` : ""};
}
const plural = (n: number, w: string) => n + " " + w + (n > 1 ? "s" : "");

/* ---------- état ---------- */
interface BacState { sc: Scene | null; dec: number | null; st: Stream | null; pool: Album[]; i: number; loading: boolean; done: boolean; tok: number; seenT: ReturnType<typeof setTimeout> | undefined; adv?: number; gdec?: number | null }
const B: BacState = {sc: null, dec: null, st: null, pool: [], i: 0, loading: false, done: false, tok: 0, seenT: undefined};
let V: HTMLElement | null = null;
const front = () => B.pool[B.i] || null;
const scene = () => B.sc as Scene;

export function mountBac(view: HTMLElement) { V = view; }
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
  requestAnimationFrame(layout);
}
function restart() {
  B.tok++; B.pool = []; B.i = 0; B.done = false; B.loading = false; B.adv = SET.adv; B.gdec = SET.dec;
  SET.lastSc = scene().id; saveSet();
  B.st = makeStream({sc: scene().id, dec: B.dec, seenOk: !!SET.showSeen});
  render(); more();
}

const $id = (id: string) => document.getElementById(id);
function render() {
  if (!V) return; V.textContent = "";
  const h = el("header", "vhead bac-head"), t = el("div");
  t.append(el("div", "kick", "Bac · " + (B.dec ? decLabel(B.dec) : "toutes époques") + " · " + advLabel(SET.adv)), el("h1", "", scene().nom));
  h.append(t, btn("pill", "Changer", () => chooser())); V.appendChild(h);
  const strip = dayCard("strip");
  strip.addEventListener("click", e => { if ((e.target as Element).closest("button")) return; openSheet(dayCard("full"), {closeButton: true}); });
  V.appendChild(strip);
  const box = el("div", "binbox"); const bin = el("div", "bin"); bin.id = "bin"; box.appendChild(bin); V.appendChild(box);
  const info = el("div", "cinfo"); info.id = "cinfo"; V.appendChild(info);
  const row = el("div", "crow");
  const go = btn("big cop", null, () => takeOut()); go.innerHTML = ICON.vinyl + "<span>Sortir le disque</span>";
  row.append(svgBtn("rb", ICON.x, "Écarter ce disque", () => dismiss(B.i)), go, keepBtn(() => front(), "rb")); V.appendChild(row);
  const foot = el("div", "bfoot"); foot.id = "bfoot"; V.appendChild(foot);
  initBin(bin); drawBin(); updInfo();
}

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

/* ---------- remplir le bac (flux anti-boucle) ---------- */
function footText() { return plural(B.pool.length, "disque") + " sortis · " + seenCount() + " déjà proposés au total"; }
async function more() {
  if (B.loading || B.done || !B.st) return; B.loading = true; const tok = B.tok;
  const got = await B.st.next(6);
  if (tok !== B.tok) return; B.loading = false;
  if (!got.length) { B.done = true; updInfo(); drawEnd(); return; }
  const from = B.pool.length; B.pool.push(...got); appendBin(from);
  if (!from) { updInfo(); requestAnimationFrame(layout); }
  const f = $id("bfoot"); if (f) f.textContent = footText();
}
function drawEnd() {
  const f = $id("bfoot"); if (!f || B.pool.length > B.i + 1) return;
  f.textContent = "";
  f.append(el("span", "", "Plus rien d'inédit ici. "), btn("lnk", "Changer de scène", () => chooser()), btn("lnk", "Revoir les déjà proposés", () => { SET.showSeen = true; saveSet(); restart(); }));
}

/* ---------- le bac en 3D légère ---------- */
const rec = (al: Album, i: number) => {
  const r = el("div", "rec"); r.dataset.i = String(i); r.appendChild(cover(al, true));
  r.querySelector("img")?.setAttribute("draggable", "false");   // le geste « écarter » ne doit pas devenir un glisser-déposer d'image
  return r;
};
function drawBin() {
  const b = $id("bin"); if (!b) return; b.textContent = ""; b.append(el("div", "binpad"));
  if (!B.pool.length) { const r = el("div", "rec skel"); r.appendChild(el("div", "cov")); b.appendChild(r); }
  else B.pool.forEach((al, i) => b.appendChild(rec(al, i)));
  b.append(el("div", "binpad"));
}
function appendBin(from: number) {
  const b = $id("bin"); if (!b) return; const sk = b.querySelector(".skel"); if (sk) sk.remove();
  const end = b.lastElementChild; for (let i = from; i < B.pool.length; i++) b.insertBefore(rec(B.pool[i], i), end);
}
let raf = 0;
function layout() {
  raf = 0; const b = $id("bin"); if (!b || !b.isConnected) return;
  const br = b.getBoundingClientRect(), mid = br.top + br.height / 2; let best = -1, bd = 1e9;
  b.querySelectorAll<HTMLElement>(".rec").forEach(r => {
    const rr = r.getBoundingClientRect(), step = rr.height * .3, d = (rr.top + rr.height / 2 - mid) / step, ad = Math.abs(d);
    const pose = recPose(d);
    /* pochettes toujours 100 % opaques : on masque (sans fondu) celles qui sont trop loin */
    if (!pose) { r.style.visibility = "hidden"; return; } r.style.visibility = "";
    r.style.transform = pose.transform; r.style.opacity = ""; r.style.zIndex = String(pose.z); r.style.filter = pose.filter;
    if (ad < bd && r.dataset.i) { bd = ad; best = +r.dataset.i; }
  });
  if (best >= 0 && best !== B.i) { B.i = best; updInfo(); }
  if (B.pool.length && B.i > B.pool.length - REFILL_LEFT) more();
  if (B.done) drawEnd();
}
function initBin(b: HTMLElement) {
  b.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(layout); }, {passive: true});
  b.addEventListener("wheel", e => { e.preventDefault(); b.scrollBy({top: -e.deltaY}); }, {passive: false});
  let sx = 0, sy = 0, st = 0, down = false, mode = "", r: HTMLElement | null = null, mouse = false, t0 = 0;
  b.addEventListener("pointerdown", e => {
    down = true; mouse = e.pointerType === "mouse"; sx = e.clientX; sy = e.clientY; st = b.scrollTop; mode = ""; t0 = Date.now();
    r = (e.target as Element).closest<HTMLElement>(".rec"); if (mouse) try { b.setPointerCapture(e.pointerId); } catch (x) { /* */ }
  });
  b.addEventListener("pointermove", e => {
    if (!down) return; const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!mode && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) mode = Math.abs(dx) > Math.abs(dy) * 1.3 && r && +(r.dataset.i || -1) === B.i ? "x" : "y";
    if (mode === "x" && r) { r.style.transform = `translateX(${Math.min(0, dx)}px) rotate(${Math.min(0, dx) / 30}deg)`; }
    else if (mode === "y" && mouse) b.scrollTop = st - dy;
  });
  b.addEventListener("pointerup", e => {
    if (!down) return; down = false; const dx = e.clientX - sx;
    if (mode === "x" && r) { if (dx < -DISMISS_PX) dismiss(+(r.dataset.i || 0)); else layout(); return; }
    if (!mode && Date.now() - t0 < 450 && r && r.dataset.i) { const i = +r.dataset.i; if (i === B.i) takeOut(r); else r.scrollIntoView({block: "center", behavior: "smooth"}); }
  });
  b.addEventListener("pointercancel", () => { down = false; if (mode === "x") layout(); });
}
/** écarter : le disque part à gauche, il est mémorisé comme « proposé » et ne reviendra pas */
function dismiss(i: number) {
  if (!B.pool.length) return; const b = $id("bin"), r = b && b.querySelector<HTMLElement>(`.rec[data-i="${i}"]`);
  const al = B.pool[i]; if (al) markSeen(al);
  const kill = () => {
    B.pool.splice(i, 1);
    b?.querySelectorAll<HTMLElement>(".rec").forEach(x => { const j = +(x.dataset.i || -1); if (j > i) x.dataset.i = String(j - 1); });
    if (r) r.remove(); if (B.i >= B.pool.length) B.i = Math.max(0, B.pool.length - 1); layout(); updInfo();
  };
  if (r) { r.style.transition = "transform .35s var(--ease)"; r.style.transform = "translateX(-130%) rotate(-8deg)"; setTimeout(kill, 340); } else kill();
}
/** sortir le disque : la pochette glisse, le vinyle part sur la platine */
function takeOut(r?: HTMLElement | null) {
  const al = front(); if (!al) return;
  r = r || document.querySelector<HTMLElement>(`#bin .rec[data-i="${B.i}"]`);
  markSeen(al);
  if (r) { const rr = r; rr.classList.add("out"); setTimeout(() => rr.classList.remove("out"), 900); }
  setTimeout(() => NAV.play(al, {ctx: {kind: "bac", label: "Bac " + scene().nom + (B.dec ? " · " + decLabel(B.dec) : "")}}), r ? 420 : 0);
}
function updInfo() {
  const i = $id("cinfo"); if (!i) return; i.textContent = "";
  clearTimeout(B.seenT);
  const al = front();
  if (!al) { i.append(el("h2", "", B.done ? "Le bac est vide" : "Je sors le bac…"), el("p", "", B.done ? "Tout ce qui correspond t'a déjà été proposé." : "Quelques secondes")); return; }
  const t = el("button", "ci-t"); t.type = "button"; t.append(el("h2", "", al.t), el("p", "", al.a + (al.y0 || al.year ? " · " + (al.y0 || al.year) : "")));
  t.addEventListener("click", () => albumSheet(al, {ctx: {kind: "bac", label: "Bac " + scene().nom}})); i.appendChild(t);
  if (al.why) i.appendChild(el("p", "why", al.why));
  /* resté devant assez longtemps = proposé (ne reviendra plus) */
  B.seenT = setTimeout(() => { if (front() === al) { markSeen(al); const f = $id("bfoot"); if (f && !B.done) f.textContent = footText(); } }, SEEN_AFTER_MS);
}
export const bacState = B;
export const bacKey = (al: Album) => akey(al);
