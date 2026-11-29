"use strict";
/* =====================================================================
   PLATINE : le rituel. Sortir le disque → le poser → baisser le diamant → face A → retourner → face B.
   Glisser la pochette vers le haut = notes de pochette (crédits, histoire, label, année).
   ===================================================================== */
import {el, btn, svgBtn, link, ICON, cover, phono, openSheet, toast, fmtTime, bigCover} from "../../core/dom";
import {P, on, toggle, next, prev, goSide, playTrack, seekFrac, time, sourceLabel, setCrackle, engineInfo, current} from "./player";
import {SET, saveSet} from "../../core/store";
import {credits, historyText} from "../../services/liner";
import {keepBtn, crateSheet} from "../../shared/ui-common";
import {dayCard} from "../bac/ui-day";
import {SC} from "../discovery/curation";
import {NAV} from "../../app/nav";

/* ---------- platine audiophile minimaliste (inspiration Rega), vue de dessus.
   Couleurs pilotées par des variables CSS (--tt-*) : thème via data-theme="graphite|blanc|noir|rouge".
   Bras : axe (300,62) ; repos 5°, début du sillon 31°, fin de face 45°. ---------- */
function rega(al, theme) {
  const w = el("div", "rega"); w.dataset.theme = theme || "graphite";
  w.innerHTML = `<svg class="rg-base" viewBox="0 0 360 280" aria-hidden="true">
<rect class="tt-shadow" x="6" y="10" width="350" height="268" rx="9"/>
<rect class="tt-plinth" x="2" y="2" width="356" height="272" rx="8"/>
<rect class="tt-top" x="2" y="2" width="356" height="272" rx="8"/>
<rect class="tt-edge" x="2.5" y="2.5" width="355" height="271" rx="7.5"/>
<circle class="tt-platter" cx="130" cy="140" r="113"/>
<circle class="tt-rim" cx="130" cy="140" r="112.5"/>
<path class="tt-glint" d="M36 92 A106 106 0 0 1 112 35"/>
<g transform="translate(300 62)"><circle class="tt-base" r="19"/><circle class="tt-ring" r="19"/><circle class="tt-bear" r="7"/></g>
<rect class="tt-rest" x="281" y="178" width="7" height="16" rx="2"/>
<g transform="translate(26 250)"><circle class="tt-ring" r="7"/><circle class="rg-led" r="2.2"/></g>
<text class="tt-speed" x="42" y="253">33 · 45</text>
</svg>
<div class="rg-disc"><div class="rg-grooves"></div><div class="rg-label"></div><i class="rg-spindle"></i></div>
<div class="rg-sheen"></div>
<svg class="rg-arm" viewBox="0 0 360 280" aria-hidden="true"><g class="rg-armg">
<path class="tt-armshadow" d="M304 66 L304 232"/>
<rect class="tt-weight" x="292" y="24" width="16" height="22" rx="4"/>
<path class="tt-tube" d="M300 46 L300 226"/>
<circle class="tt-pivot" cx="300" cy="62" r="4.5"/>
<g transform="translate(300 232)"><rect class="tt-shell" x="-6" y="-8" width="12" height="17" rx="2"/><rect class="tt-cart" x="-4" y="-4" width="8" height="9" rx="1.5"/><path class="tt-lift" d="M-7 -3 h-7"/></g>
</g></svg>`;
  const lab = w.querySelector(".rg-label");
  if (al && al.cover) lab.style.backgroundImage = `url("${al.cover}")`; else if (al) lab.classList.add("blank");
  const plate = el("div", "plate"); plate.appendChild(phono("sm")); w.appendChild(plate);
  return w;
}

let V = null, R = {};
export function mountDeck(view) {
  V = view;
  on("load", () => render()); on("state", () => updState()); on("track", () => { updTrack(); updState(); });
  on("time", () => updTime());
  on("flip", () => { const d = V.querySelector(".rg-disc"); if (d) { d.classList.remove("flipping"); void d.offsetWidth; d.classList.add("flipping"); } renderTracks(); });
  on("error", m => toast(m));
  on("advance", al => toast("Escale suivante : " + al.t));
  render();
}

function header(sub) {
  const h = el("header", "vhead dk-head"), t = el("div");
  t.append(el("div", "kick", sub), el("h1", "", "Platine"));
  const x = svgBtn("ib", ICON.down, "Réduire", () => NAV.go(NAV.back || "atlas")); h.append(t, x); return h;
}

let lastId = null;
function render() {
  if (!V) return; V.textContent = ""; R = {};
  if ((P.al && P.al.id) !== lastId) { lastId = P.al && P.al.id; V.scrollTop = 0; }
  const al = P.al;
  if (!al) {
    V.appendChild(header("Aucun disque"));
    const st = el("div", "dk-stage idle"); st.appendChild(rega(null)); V.appendChild(st);
    V.append(el("p", "empty", "La platine attend un disque.\nSors-en un du bac, ou commence par celui du jour."), dayCard("indeck"));
    const go = btn("big ghost", "Ouvrir l'Atlas", () => NAV.go("atlas")); V.appendChild(go);
    return;
  }
  const sc = al.sc && SC.get(al.sc);
  V.style.setProperty("--a", (sc && sc.acc) || "#C98A5B");
  R.head = header("Face " + (P.sides[P.side] ? P.sides[P.side].l : "A")); V.appendChild(R.head);
  const stage = el("div", "dk-stage"); R.deck = rega(al); stage.appendChild(R.deck);
  R.flip = el("div", "flipcard"); const fl = btn("big cop", null, () => { if (P.state === "flip") toggle(); }); fl.innerHTML = ICON.flip + "<span>Retourner le disque</span>";
  R.flipT = el("b", "", ""); R.flip.append(R.flipT, fl); stage.appendChild(R.flip);
  V.appendChild(stage);

  /* pochette + titre (glisser la pochette vers le haut = notes) */
  const now = el("div", "dk-now");
  const sl = el("button", "dk-sleeve"); sl.type = "button"; sl.setAttribute("aria-label", "Notes de pochette"); sl.appendChild(cover(al, true)); sl.appendChild(el("i", "sw", "↑"));
  let y0 = null; sl.addEventListener("pointerdown", e => { y0 = e.clientY; });
  sl.addEventListener("pointermove", e => { if (y0 != null && y0 - e.clientY > 36) { y0 = null; liner(al); } });
  sl.addEventListener("pointerup", () => { if (y0 != null) liner(al); y0 = null; }); sl.addEventListener("pointercancel", () => { y0 = null; });
  const m = el("div", "dk-meta"); m.append(el("h2", "", al.t), el("p", "", al.a + (al.y0 || al.year ? " · " + (al.y0 || al.year) : "")));
  const srcl = el("div", "srcline"), full = engineInfo().full;
  srcl.appendChild(el("span", "badge", full ? "Écoute intégrale" : "Extrait 30 s · " + sourceLabel(al) + (sourceLabel(al) === "Deezer" ? " (secours)" : "")));
  if (al.url) srcl.appendChild(link("srclink", (sourceLabel(al) === "Deezer" ? "Deezer" : "Apple Music") + " ↗", al.url));
  m.appendChild(srcl); now.append(sl, m, keepBtn(() => P.al, "rb")); V.appendChild(now);
  R.ctx = el("p", "dk-ctx", ""); V.appendChild(R.ctx);

  const prog = el("div", "dk-prog"), tr = el("div", "tr"); R.bar = el("i"); tr.appendChild(R.bar);
  tr.addEventListener("click", e => { const r = tr.getBoundingClientRect(); seekFrac(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))); });
  const tm = el("div", "tm"); R.t1 = el("span", "", "0:00"); R.t2 = el("span", "", "0:30"); R.tt = el("span", "tt", ""); tm.append(R.t1, R.tt, R.t2); prog.append(tr, tm); V.appendChild(prog);
  const ctl = el("div", "dk-ctl"); R.pp = svgBtn("pp", ICON.play, "Lecture / pause", () => toggle());
  ctl.append(svgBtn("rb", ICON.prev, "Piste précédente", () => prev()), R.pp, svgBtn("rb", ICON.next, "Piste suivante", () => next())); V.appendChild(ctl);
  R.msg = el("p", "dk-msg", ""); V.appendChild(R.msg);

  R.sides = el("div", "seg sides"); V.appendChild(R.sides);
  R.list = el("ol", "tracks"); V.appendChild(R.list);
  V.appendChild(el("p", "fine", P.sides.length > 1 ? "Faces estimées d'après la durée des pistes (le découpage réel du vinyle peut différer)." : ""));

  const foot = el("div", "dk-foot");
  const cr = btn("tog" + (SET.crackle ? " on" : ""), "Craquement", () => { SET.crackle = !SET.crackle; saveSet(); setCrackle(SET.crackle); cr.classList.toggle("on", SET.crackle); });
  foot.append(cr, btn("tog", "Notes de pochette", () => liner(al)), btn("tog", "Ranger", () => crateSheet(al)), btn("tog", "Vinyle", () => NAV.shop(al)));
  V.appendChild(foot);
  renderTracks(); updTrack(); updState(); updTime();
}

function renderTracks() {
  if (!R.list) return;
  R.sides.textContent = "";
  P.sides.forEach((s, k) => { const b = btn(k === P.side ? "on" : "", "Face " + s.l, () => { if (k === P.side) return; if (P.state === "ready") { P.side = k; P.i = s.idx[0]; renderTracks(); updState(); } else goSide(k); }); R.sides.appendChild(b); });
  R.sides.hidden = P.sides.length < 2;
  R.list.textContent = "";
  const side = P.sides[P.side]; if (!side) { if (!P.tracks.length) R.list.appendChild(el("li", "empty sm", P.state === "loading" ? "Je sors la liste des pistes…" : (P.msg || ""))); return; }
  side.idx.forEach((i, k) => {
    const t = P.tracks[i], li = el("li", "trk" + (t.src ? "" : " off") + (i === P.i ? " cur" : "")); li.dataset.i = i;
    li.append(el("i", "", side.l + (k + 1)), el("b", "", t.t), el("span", "", t.ms ? fmtTime(t.ms / 1000) : ""), el("u", "eq"));
    if (t.src) li.addEventListener("click", () => playTrack(i)); R.list.appendChild(li);
  });
}
function updTrack() {
  if (!R.list) return;
  R.list.querySelectorAll(".trk").forEach(li => li.classList.toggle("cur", +li.dataset.i === P.i));
  const t = current(), s = P.sides[P.side]; if (R.tt) R.tt.textContent = t ? (s ? s.l + (s.idx.indexOf(t.i) + 1) + " · " : "") + t.t : "";
  if (R.head) R.head.querySelector(".kick").textContent = "Face " + (s ? s.l : "A") + (P.queue.length ? " · " + P.queue.length + " escale" + (P.queue.length > 1 ? "s" : "") + " ensuite" : "");
  if (R.sides && s && !R.sides.querySelector(".on")?.textContent.endsWith(s.l)) renderTracks();
}
function updState() {
  if (!V) return;
  const s = P.state, deck = R.deck;
  document.body.classList.toggle("playing", s === "playing");
  if (!deck) return;
  deck.classList.toggle("spin", s === "playing" || s === "starting"); deck.classList.toggle("armdown", s === "playing" || s === "paused" || s === "starting");
  R.flip.classList.toggle("on", s === "flip");
  if (s === "flip") R.flipT.textContent = (P.msg || "Fin de la face") + " · face " + (P.sides[P.side + 1] ? P.sides[P.side + 1].l : "B") + " ensuite";
  R.pp.innerHTML = s === "playing" || s === "starting" ? ICON.pause : ICON.play;
  R.pp.classList.toggle("resume", (s === "paused" && P.pendingSeek != null) || (s === "ready" && P.tracks.some(t => t.src)));
  R.msg.textContent = s === "loading" ? "Je sors le disque de sa pochette…" : s === "starting" ? "Le bras se pose…" : (s === "ready" && P.tracks.some(t => t.src)) ? "Touche lecture : le disque tourne, le bras se pose, la musique part." : (s === "end" ? "Fin du disque. Touche lecture pour le réécouter." : (s === "ready" && !P.tracks.some(t => t.src) ? P.msg : (s === "paused" && P.pendingSeek != null ? "Reprise · face " + (P.sides[P.side] ? P.sides[P.side].l : "A") + ", piste " + (Math.max(0, (P.sides[P.side] || {idx: []}).idx.indexOf(P.i)) + 1) + (P.pendingSeek > 2 ? " à " + fmtTime(P.pendingSeek) : "") : "")));
  if (R.ctx) R.ctx.textContent = P.ctx && P.ctx.label ? P.ctx.label + (P.al && P.al.why && P.ctx.kind !== "day" ? " · " + P.al.why : "") : (P.al && P.al.why ? "Pourquoi ce disque : " + P.al.why : "");
  updTime();
}
function updTime() {
  if (!R.bar) return; const {t, d} = time(); const f = Math.max(0, Math.min(1, d ? t / d : 0));
  R.bar.style.width = (f * 100).toFixed(2) + "%"; R.t1.textContent = fmtTime(t); R.t2.textContent = fmtTime(d || 30);
  const s = P.sides[P.side]; if (!s || !R.deck) return;
  const k = Math.max(0, s.idx.indexOf(P.i)), prog = (k + f) / Math.max(1, s.idx.length);
  const down = P.state === "playing" || P.state === "paused" || P.state === "starting";
  R.deck.style.setProperty("--arm", (down ? 31 + (P.state === "starting" ? 0 : prog) * 14 : 5) + "deg");
}

/* ---------- notes de pochette ---------- */
export function liner(al) {
  const root = el("div", "liner");
  const top = el("div", "ln-top"); top.appendChild(cover(al, true, "ln-cov"));
  const sc = al.sc && SC.get(al.sc), m = el("div");
  m.append(el("div", "kick", "Notes de pochette"), el("h2", "", al.t), el("p", "", al.a + (al.y0 || al.year ? " · " + (al.y0 || al.year) : "")));
  top.appendChild(m); root.appendChild(top);
  const block = (t) => { const b = el("section", "ln-b"); b.appendChild(el("h3", "", t)); root.appendChild(b); return b; };
  const hist = block("Histoire"), hp = el("p", "", "Recherche dans Wikipédia…"); hist.appendChild(hp);
  const pres = block("Pressage"), dl = el("dl", "ln-dl"); pres.appendChild(dl); dl.append(el("dt", "", "Année"), el("dd", "", String(al.y0 || al.year || "—")));
  const cred = block("Crédits"), cp = el("p", "muted", "Recherche dans MusicBrainz… (1 requête par seconde : quelques secondes)"); cred.appendChild(cp);
  const src = block("Sources"), sl = el("div", "ln-src"); src.appendChild(sl);
  if (sc) { const b = block("La scène · " + sc.nom); b.appendChild(el("p", "", sc.histoire.join(" "))); }
  historyText(al, 640).then(h => {
    if (!hp.isConnected) return;
    if (h) { hp.textContent = h.text; hist.appendChild(link("src", "Lire la suite sur Wikipédia" + (h.lang === "en" ? " (en anglais)" : "") + " ↗", h.url)); sl.appendChild(link("chip", "Texte : Wikipédia · CC BY-SA", h.url)); }
    else hp.textContent = "Pas d'article Wikipédia trouvé pour ce disque.";
  }).catch(() => { hp.textContent = "Wikipédia ne répond pas pour l'instant."; });
  credits(al).then(c => {
    if (!cp.isConnected) return;
    if (!c || !c.mb) { cp.textContent = "Disque introuvable dans MusicBrainz."; return; }
    const row = (k, v) => { if (v) dl.append(el("dt", "", k), el("dd", "", v)); };
    if (c.mb.date) dl.querySelector("dd").textContent = c.mb.date.slice(0, 4);
    row("Label", c.label); row("Référence", c.catno); row("Pays", c.country); row("Format", c.format); row("Date", c.date);
    if (c.credits && c.credits.length) { cp.remove(); const g = el("dl", "ln-cr"); c.credits.forEach(x => g.append(el("dt", "", x.role), el("dd", "", x.names.join(", ")))); cred.appendChild(g); }
    else cp.textContent = "Pas de crédits détaillés pour ce pressage dans MusicBrainz.";
    sl.appendChild(link("chip", "Crédits : MusicBrainz · CC0", c.url || ("https://musicbrainz.org/release-group/" + c.mb.rg)));
  }).catch(() => { cp.textContent = "MusicBrainz ne répond pas pour l'instant. Réessaie dans un moment."; });
  if (al.url) sl.appendChild(link("chip", (sourceLabel(al) === "Deezer" ? "Deezer" : "Apple Music") + " ↗", al.url));
  openSheet(root, {tall: true});
}
export const deckCover = () => P.al ? bigCover(P.al.cover) : null;
