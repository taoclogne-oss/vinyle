/* =====================================================================
   ÉCRAN PLATINE : le rituel. Touche lecture → le plateau tourne → le bras se pose → la musique part.
   Face A → « Retourner le disque » → face B. Pas de bouton « poser le diamant », pas d'aléatoire.
   Glisser la pochette vers le haut = notes de pochette (crédits, histoire, label, année).
   ===================================================================== */
import {appleAff} from "../money/money";
import "./platine.css";
import {el, btn, svgBtn, link, ICON, cover, toast, fmtTime, emptyState} from "../../core/dom";
import {P, on, toggle, next, prev, goSide, playTrack, seekFrac, time, sourceLabel, setCrackle, engineInfo, current, ARM_SWING_MS, type PlayerModel} from "./player";
import {openListen, closeListen, ICON_LISTEN} from "./listen-out";
import {openPressage} from "./vinyl-panel";
import {SET, saveSet, isHeart, toggleHeart, onChange} from "../../core/store";
import {keepBtn, crateSheet} from "../../shared/ui-common";
import {dayCard} from "../bac/ui-day";
import {SC} from "../discovery/curation";
import {NAV} from "../../app/nav";
import type {Album} from "../../core/types";
import {turntable, armAngle, ttTheme} from "./turntable";
import {linerSheet} from "./liner-sheet";
import {pickForReview} from "../community/ui-community";
import {t as T, tk, tn} from "../../i18n/i18n";

/** contexte d'écoute (scène, vol, disque du jour…) transmis par l'écran qui a lancé le disque
    (lk / lv : texte français et variables, pour retraduire l'étiquette si la langue change) */
interface PlayCtx { label?: string; kind?: string; lk?: string; lv?: Record<string, string | number> }
/** disque en cours enregistré avant les langues (étiquette française seule) : on retrouve sa clé pour la retraduire */
const OLD_CTX: Record<string, [RegExp, string]> = {
  bac: [/^Bac (.+)$/, tk("Bac {0}")], crate: [/^Bac · (.+)$/, tk("Bac · {0}")], far: [/^Ailleurs · (.+)$/, tk("Ailleurs · {0}")], review: [/^Avis · (.+)$/, tk("Avis · {0}")],
  day: [/^Disque du jour$/, tk("Disque du jour")], side: [/^Mis de côté$/, tk("Mis de côté")], heart: [/^Coup de cœur$/, tk("Coup de cœur")], shop: [/^Scanné en magasin$/, tk("Scanné en magasin")]};
function ctxLabel(c: PlayCtx): string {
  if (c.lk) return T(c.lk, c.lv);
  const o = c.kind ? OLD_CTX[c.kind] : undefined, m = o && c.label ? o[0].exec(c.label) : null;
  return o && m ? T(o[1], {0: m[1] || ""}) : c.label || "";
}

/* ---------- textes affichés (purs : testés dans tests/deck.test.ts) ---------- */
const hasPreview = (p: PlayerModel) => p.tracks.some(t => t.src);
const sideL = (p: PlayerModel, s = p.side) => p.sides[s] ? p.sides[s].l : "A";

/** message sous les commandes, selon l'état du lecteur */
export function deckMessage(p: PlayerModel): string {
  const s = p.state;
  if (s === "loading") return T("Je sors le disque de sa pochette…");
  if (s === "starting") return T("Le bras se pose…");
  if (s === "ready") return hasPreview(p) ? T("Touche lecture : le disque tourne, le bras se pose, la musique part.") : p.msg;
  if (s === "end") return T("Fin du disque. Touche lecture pour le réécouter.");
  if (s === "paused" && p.msg) return p.msg;     // problème signalé (son bloqué, lecture refusée…)
  if (s === "paused" && p.pendingSeek != null) {
    const side = p.sides[p.side] || {idx: []}, n = Math.max(0, side.idx.indexOf(p.i)) + 1;
    return T("Reprise · face {0}, piste {1}", {0: sideL(p), 1: n}) + (p.pendingSeek > 2 ? T(" à {0}", {0: fmtTime(p.pendingSeek)}) : "");
  }
  return "";
}
/** texte de la carte « Retourner le disque » */
export const flipText = (p: PlayerModel) => (p.msg || T("Fin de la face")) + " · " + T("face {0} ensuite", {0: p.sides[p.side + 1] ? p.sides[p.side + 1].l : "B"});
/** pourquoi ce disque est là */
export function contextLine(p: PlayerModel): string {
  const ctx = p.ctx as PlayCtx | null;
  if (ctx && (ctx.lk || ctx.label)) return ctxLabel(ctx) + (p.al && p.al.why && ctx.kind !== "day" ? " · " + p.al.why : "");
  return p.al && p.al.why ? T("Pourquoi ce disque : {0}", {0: p.al.why}) : "";
}
/** badge de source : on dit honnêtement « Extrait 30 s » */
export function sourceBadge(al: Album, full: boolean) {
  if (full) return T("Écoute intégrale");
  const s = sourceLabel(al);
  return T("Extrait 30 s · {0}", {0: s}) + (s === "Deezer" ? T(" (secours)") : "");
}
/** avancée du bras dans la face (0 → 1) */
export function sideProgress(p: PlayerModel, t: number, d: number) {
  const s = p.sides[p.side]; if (!s) return 0;
  const f = Math.max(0, Math.min(1, d ? t / d : 0)), k = Math.max(0, s.idx.indexOf(p.i));
  return (k + f) / Math.max(1, s.idx.length);
}

/* ---------- écran ---------- */
interface Refs {
  head?: HTMLElement; deck?: HTMLElement; flip?: HTMLElement; flipT?: HTMLElement; ctx?: HTMLElement;
  bar?: HTMLElement; t1?: HTMLElement; t2?: HTMLElement; tt?: HTMLElement; pp?: HTMLButtonElement; msg?: HTMLElement; heart?: HTMLButtonElement;
  sides?: HTMLElement; list?: HTMLOListElement;
}
let V: HTMLElement | null = null, R: Refs = {};
export function mountDeck(view: HTMLElement) {
  V = view;
  on("load", () => render()); on("state", () => updState()); on("track", () => { updTrack(); updState(); });
  on("time", () => updTime());
  on("flip", () => { const d = V?.querySelector<HTMLElement>(".rg-flip"); if (d) { d.classList.remove("flipping"); void d.offsetWidth; d.classList.add("flipping"); } renderTracks(); });
  on("error", (m: string) => toast(m));
  on("advance", (al: Album) => toast(T("Escale suivante : {0}", {0: al.t})));
  onChange(w => { if (w === "heart") updHeart(); });   // retiré depuis l'onglet Coups de cœur : le cœur s'éteint
  render();
}

/** langue changée : on redessine la platine (même disque, même lecture) */
export function refreshDeck() { render(); }

function header(sub: string) {
  const h = el("header", "vhead dk-head"), t = el("div");
  t.append(el("div", "kick", sub), el("h1", "", T("Platine")));
  /* « Pressage » : la matière du disque, réglée en direct (on remonte pour voir la platine au-dessus du tiroir) */
  const vy = svgBtn("ib dk-press", ICON.vinyl, T("Pressage du vinyle"), () => openPressage());
  const x = svgBtn("ib", ICON.down, T("Réduire"), () => NAV.go(NAV.back || "atlas"));
  const acts = el("div", "dk-acts"); acts.append(vy, x); h.append(t, acts); return h;
}
/** « Écouter en entier » : le morceau en cours (ou le disque) sur Deezer, Spotify, Apple Music ou YouTube Music */
function listenBtn(al: Album) {
  const b = btn("pill lbtn", null) as HTMLButtonElement; b.innerHTML = ICON_LISTEN + "<span>" + T("Écouter en entier") + "</span>";
  b.setAttribute("aria-haspopup", "menu"); b.setAttribute("aria-expanded", "false");
  b.addEventListener("click", () => {
    const t = current();
    openListen(b, {a: (t && t.a) || al.a, t: t ? t.t : al.t, url: t ? t.url : null},
      () => { if (P.state === "playing" || P.state === "starting") toggle(); });   // jamais deux sons en même temps
  });
  return b;
}

/** pochette : toucher ou glisser vers le haut = notes de pochette */
function sleeve(al: Album) {
  const sl = el("button", "dk-sleeve"); sl.type = "button"; sl.setAttribute("aria-label", T("Notes de pochette"));
  sl.append(cover(al, true), el("i", "sw", "↑"));
  let y0: number | null = null;
  sl.addEventListener("pointerdown", e => { y0 = e.clientY; });
  sl.addEventListener("pointermove", e => { if (y0 != null && y0 - e.clientY > 36) { y0 = null; linerSheet(al); } });
  sl.addEventListener("pointerup", () => { if (y0 != null) linerSheet(al); y0 = null; });
  sl.addEventListener("pointercancel", () => { y0 = null; });
  return sl;
}

let lastId: string | null | undefined = null;
function render() {
  if (!V) return; closeListen(); V.textContent = ""; R = {};
  if ((P.al && P.al.id) !== lastId) { lastId = P.al && P.al.id; V.scrollTop = 0; }
  const al = P.al;
  if (!al) {
    V.appendChild(header(T("Aucun disque")));
    const st = el("div", "dk-stage idle"); st.appendChild(turntable(null, ttTheme(SET.ttTheme))); V.appendChild(st);
    /* message + les deux chemins (bac, atlas) groupés sous le message, puis le disque du jour */
    const ways = el("div", "deck-ways");
    ways.append(btn("pill ghost", T("Ouvrir le Bac"), () => NAV.go("bac")), btn("pill ghost", T("Ouvrir l'Atlas"), () => NAV.go("atlas")));
    V.append(emptyState({cls: "deck-empty", title: T("La platine attend un disque."), text: T("Sors-en un du bac, ou commence par celui du jour."), action: ways}), dayCard("indeck"));
    return;
  }
  const sc = al.sc ? SC.get(al.sc) : null;
  V.style.setProperty("--a", (sc && sc.acc) || "var(--cop)");
  R.head = header(T("Face {0}", {0: sideL(P)})); V.appendChild(R.head);
  const stage = el("div", "dk-stage"); R.deck = turntable(al, ttTheme(SET.ttTheme), {onStartStop: () => toggle()}); stage.appendChild(R.deck);
  R.flip = el("div", "flipcard"); const fl = btn("big cop", null, () => { if (P.state === "flip") toggle(); }); fl.innerHTML = ICON.flip + "<span>" + T("Retourner le disque") + "</span>";
  R.flipT = el("b", "", ""); R.flip.append(R.flipT, fl); stage.appendChild(R.flip);
  V.appendChild(stage);

  /* pochette + titre */
  const now = el("div", "dk-now");
  const m = el("div", "dk-meta"); m.append(el("h2", "", al.t), el("p", "", al.a + (al.y0 || al.year ? " · " + (al.y0 || al.year) : "")));
  const srcl = el("div", "srcline");
  srcl.appendChild(el("span", "badge", sourceBadge(al, engineInfo().full)));
  if (al.url) srcl.appendChild(link("srclink", (sourceLabel(al) === "Deezer" ? "Deezer" : "Apple Music") + " ↗", appleAff(al.url)));
  m.append(srcl, listenBtn(al)); now.append(sleeve(al), m); V.appendChild(now);   // (« Mettre de côté » est passé à côté de « Suivant »)
  R.ctx = el("p", "dk-ctx", ""); V.appendChild(R.ctx);

  /* progression + commandes */
  const prog = el("div", "dk-prog"), tr = el("div", "tr"); R.bar = el("i"); tr.appendChild(R.bar);
  tr.addEventListener("click", e => { const r = tr.getBoundingClientRect(); seekFrac(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))); });
  const tm = el("div", "tm"); R.t1 = el("span", "", "0:00"); R.t2 = el("span", "", "0:30"); R.tt = el("span", "tt", ""); tm.append(R.t1, R.tt, R.t2); prog.append(tr, tm); V.appendChild(prog);
  /* une seule ligne, sous le pouce : ❤ coup de cœur · ⏮ · ⏯ · ⏭ · 🔖 mettre de côté */
  const ctl = el("div", "dk-ctl"); R.pp = svgBtn("pp", ICON.play, T("Lecture / pause"), () => toggle());
  R.heart = svgBtn("rb heart", ICON.heart, T("Coup de cœur"), () => {
    const t = current(); if (!P.al) return;
    const on = toggleHeart(P.al, t ? {i: t.i, t: t.t} : null);
    R.heart!.classList.remove("pop"); void R.heart!.offsetWidth; if (on) R.heart!.classList.add("pop");
    try { if (on && navigator.vibrate) navigator.vibrate(10); } catch (x) { /* non géré (iPhone) */ }
    toast(on ? T("Coup de cœur{0}", {0: (t ? " · " + t.t : "")}) : T("Retiré de tes coups de cœur")); updHeart();
  }) as HTMLButtonElement;
  ctl.append(R.heart, svgBtn("rb", ICON.prev, T("Piste précédente"), () => prev()), R.pp, svgBtn("rb", ICON.next, T("Piste suivante"), () => next()), keepBtn(() => P.al, "rb"));
  V.appendChild(ctl);
  R.msg = el("p", "dk-msg", ""); V.appendChild(R.msg);

  /* faces + pistes */
  R.sides = el("div", "seg sides"); V.appendChild(R.sides);
  R.list = el("ol", "tracks"); V.appendChild(R.list);
  V.appendChild(el("p", "fine", P.sides.length > 1 ? T("Faces estimées d'après la durée des pistes (le découpage réel du vinyle peut différer).") : ""));

  /* réglages rapides */
  const foot = el("div", "dk-foot");
  const cr = btn("tog" + (SET.crackle ? " on" : ""), T("Craquement"), () => { SET.crackle = !SET.crackle; saveSet(); setCrackle(SET.crackle); cr.classList.toggle("on", SET.crackle); });
  foot.append(cr, btn("tog", T("Notes de pochette"), () => linerSheet(al)), btn("tog", T("Ranger"), () => crateSheet(al)), btn("tog", T("Vinyle"), () => NAV.shop(al)), btn("tog", T("Mon avis"), () => pickForReview()));
  V.appendChild(foot);
  renderTracks(); updTrack(); updState(); updTime();
}

/** égaliseur de la piste en cours : trois barres (animées en transform) */
const eqBars = () => { const u = el("u", "eq"); u.append(el("i"), el("i"), el("i")); return u; };
function renderTracks() {
  if (!R.list || !R.sides) return;
  R.sides.textContent = "";
  P.sides.forEach((s, k) => { const b = btn(k === P.side ? "on" : "", T("Face {0}", {0: s.l}), () => { if (k === P.side) return; if (P.state === "ready") { P.side = k; P.i = s.idx[0]; renderTracks(); updState(); } else goSide(k); }); R.sides!.appendChild(b); });
  R.sides.hidden = P.sides.length < 2;
  R.list.textContent = "";
  const side = P.sides[P.side]; if (!side) { if (!P.tracks.length) R.list.appendChild(el("li", "empty sm", P.state === "loading" ? T("Je sors la liste des pistes…") : (P.msg || ""))); return; }
  side.idx.forEach((i, k) => {
    const t = P.tracks[i], li = el("li", "trk" + (t.src ? "" : " off") + (i === P.i ? " cur" : "")); li.dataset.i = String(i);
    li.append(el("i", "", side.l + (k + 1)), el("b", "", t.t), el("span", "", t.ms ? fmtTime(t.ms / 1000) : ""), eqBars());
    if (t.src) li.addEventListener("click", () => playTrack(i)); R.list!.appendChild(li);
  });
}
/** le cœur s'allume si le morceau en cours est un coup de cœur */
function updHeart() {
  if (!R.heart || !P.al) return;
  const t = current(), on = isHeart(P.al, t ? {i: t.i, t: t.t} : null);
  R.heart.classList.toggle("on", on); R.heart.setAttribute("aria-pressed", String(on));
  R.heart.setAttribute("aria-label", on ? T("Retirer des coups de cœur") : T("Coup de cœur"));
}
function updTrack() {
  updHeart();
  if (!R.list) return;
  R.list.querySelectorAll<HTMLElement>(".trk").forEach(li => li.classList.toggle("cur", +(li.dataset.i || -1) === P.i));
  const t = current(), s = P.sides[P.side]; if (R.tt) R.tt.textContent = t ? (s ? s.l + (s.idx.indexOf(t.i) + 1) + " · " : "") + t.t : "";
  if (R.head) R.head.querySelector(".kick")!.textContent = T("Face {0}", {0: s ? s.l : "A"}) + (P.queue.length ? " · " + tn(P.queue.length, "{n} escale ensuite", "{n} escales ensuite") : "");
  if (R.sides && s && !R.sides.querySelector(".on")?.textContent?.endsWith(s.l)) renderTracks();
}
/* lancement : bras levé pendant le pivot (ARM_SWING_MS), puis il se pose (CUE_DROP_MS), puis le son part (player.ts) */
let cueT: ReturnType<typeof setTimeout> | undefined, cueFor: HTMLElement | null = null;
function cue(deck: HTMLElement, s: string) {
  if (s !== "starting") { clearTimeout(cueT); cueFor = null; deck.classList.remove("cue-up"); return; }
  if (cueFor === deck) return;                      // déjà en cours pour ce lancement
  cueFor = deck; deck.classList.add("cue-up");
  clearTimeout(cueT); cueT = setTimeout(() => deck.classList.remove("cue-up"), ARM_SWING_MS);
}
function updState() {
  if (!V) return;
  const s = P.state, deck = R.deck;
  document.body.classList.toggle("playing", s === "playing");
  if (!deck || !R.flip || !R.flipT || !R.pp || !R.msg) return;
  cue(deck, s);
  deck.classList.toggle("spin", s === "playing" || s === "starting"); deck.classList.toggle("armdown", s === "playing" || s === "paused" || s === "starting");
  R.flip.classList.toggle("on", s === "flip");
  if (s === "flip") R.flipT.textContent = flipText(P);
  R.pp.innerHTML = s === "playing" || s === "starting" ? ICON.pause : ICON.play;
  R.pp.classList.toggle("resume", (s === "paused" && P.pendingSeek != null) || (s === "ready" && hasPreview(P)));
  R.msg.textContent = deckMessage(P);
  if (R.ctx) R.ctx.textContent = contextLine(P);
  updTime();
}
function updTime() {
  if (!R.bar || !R.t1 || !R.t2) return; const {t, d} = time(); const f = Math.max(0, Math.min(1, d ? t / d : 0));
  R.bar.style.width = (f * 100).toFixed(2) + "%"; R.t1.textContent = fmtTime(t); R.t2.textContent = fmtTime(d || 30);
  if (!P.sides[P.side] || !R.deck) return;
  const down = P.state === "playing" || P.state === "paused" || P.state === "starting";
  R.deck.style.setProperty("--arm", armAngle(down, P.state === "starting" ? 0 : sideProgress(P, t, d)) + "deg");
}
