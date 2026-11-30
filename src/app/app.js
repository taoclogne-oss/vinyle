"use strict";
/* =====================================================================
   PHØNO v17 · découvrir la musique du monde, lieu × époque × genre, disque par disque.
   Écrans : Atlas · Bac · Platine · Shop · Collection
   Sources : Apple (extraits 30 s) · secours Deezer · MusicBrainz · Wikipédia · Discogs · NASA
   ===================================================================== */
import {$, el, btn, svgBtn, ICON, cover, closeSheet, sheetIsOpen, toast} from "../core/dom";
import {NAV} from "./nav";
import {P, on, load, toggle, restore, time, current} from "../features/platine/player";
import {mountAtlas, startGlobe, stopGlobe, openScene, atlasGlobe} from "../features/atlas/ui-atlas";
import {mountBac, showBac, bacSet} from "../features/bac/ui-bac";
import {mountDeck} from "../features/platine/ui-deck";
import {mountShop, showShop} from "../features/shop/ui-shop";
import {mountColl, showColl, importCrate} from "../features/collection/ui-coll";
import {mountCommunity, showCommunity, importReview} from "../features/community/ui-community";
import {readCrateLink, readReviewLink, SET} from "../core/store";
import {quickProbe} from "../services/data";

let view = "", back = "atlas";
const VIEWS = ["atlas", "bac", "deck", "shop", "comm", "coll"];
function go(v) {
  if (v === "heart") { go("coll"); showColl("hearts"); return; }   // les coups de cœur sont dans Collection › Bibliothèque
  if (!VIEWS.includes(v)) v = "atlas";
  closeSheet();
  if (v === "deck" && view && view !== "deck") back = view;
  NAV.back = back;
  const was = view; view = v;
  document.querySelectorAll(".view").forEach(s => s.classList.toggle("on", s.id === "v-" + v));
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.v === v));
  document.body.dataset.view = v;
  if (v === "atlas") startGlobe(); else stopGlobe();
  if (v === "bac") showBac();
  if (v === "shop" && was !== "shop") showShop();
  if (v === "coll") showColl();
  if (v === "comm") showCommunity();
  mini();
}
NAV.go = go; NAV.view = () => view;
NAV.play = (al, o = {}) => { load(al, {queue: o.queue || [], ctx: o.ctx || null, autoplay: !!o.autoplay, ...(o.at ? {at: o.at} : {})}); go("deck"); };
NAV.shop = al => { go("shop"); showShop(al || null); };
NAV.scene = (id, o) => { go("atlas"); openScene(id, o || {}); };
NAV.bac = (id, dec) => { bacSet(id, dec); go("bac"); };
NAV.refresh = () => { if (view === "coll") showColl(); };

/* ---------- mini-lecteur (au-dessus des onglets, hors platine) ---------- */
const M = $("mini");
function mini() {
  const show = !!P.al && view !== "deck";
  M.hidden = !show; document.body.classList.toggle("hasmini", show);
  if (!show) return;
  if (M.__al !== P.al) {
    M.__al = P.al; M.textContent = "";
    const c = cover(P.al); c.classList.add("mv");
    const d = el("div", "mt"); d.append(el("b", "", P.al.t), el("span", "", P.al.a));
    const pp = svgBtn("mp", ICON.play, "Lecture / pause", e => { e.stopPropagation(); toggle(); });
    const bar = el("div", "mbar"); bar.appendChild(el("i"));
    M.append(c, d, pp, bar);
  }
  const pp = M.querySelector(".mp"); if (pp) pp.innerHTML = P.state === "playing" ? ICON.pause : ICON.play;
  const sp = M.querySelector(".mt span"); const t = current(); if (sp) sp.textContent = P.al.a + (t && P.state !== "ready" ? " · " + t.t : "");
  M.classList.toggle("pl", P.state === "playing");
}
M.addEventListener("click", () => { if (P.al) go("deck"); });
on("state", mini); on("track", mini); on("load", () => { M.__al = null; mini(); });
on("time", () => { if (M.hidden) return; const {t, d} = time(); const i = M.querySelector(".mbar i"); if (i) i.style.width = Math.min(100, d ? t / d * 100 : 0) + "%"; });

/* ---------- onglets ---------- */
document.querySelectorAll("#tabs button").forEach(b => b.addEventListener("click", () => {
  const v = b.dataset.v;
  if (v === view) { const s = $("v-" + v); if (v === "atlas") { const g = atlasGlobe(); if (g) g.reset(); } else if (s) s.scrollTo({top: 0, behavior: "smooth"}); if (v === "shop") showShop(null); return; }
  go(v);
}));
$("scrim").addEventListener("click", () => closeSheet());
document.addEventListener("keydown", e => { if (e.key === "Escape" && sheetIsOpen()) closeSheet(); });

/* ---------- démarrage ---------- */
mountAtlas($("v-atlas")); mountBac($("v-bac")); mountDeck($("v-deck")); mountShop($("v-shop")); mountCommunity($("v-comm")); mountColl($("v-coll"));
quickProbe();
go("atlas");
restore().then(ok => { if (ok) mini(); }).catch(() => {});
/* liens reçus : un bac (#bac=…) ou un avis (#avis=…) */
const sharedRev = readReviewLink(location.hash);
if (sharedRev) { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* */ } setTimeout(() => importReview(sharedRev), 400); }
const shared = readCrateLink(location.hash);
if (shared) { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* */ } setTimeout(() => importCrate(shared), 400); }
window.addEventListener("hashchange", () => { const rv = readReviewLink(location.hash); if (rv) { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* */ } importReview(rv); return; } const d = readCrateLink(location.hash); if (d) { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* */ } importCrate(d); } });
if ("serviceWorker" in navigator && /^https?:/.test(location.protocol) && !/localhost|127\.0\.0\.1/.test(location.hostname)) navigator.serviceWorker.register("sw.js").catch(() => {});
window.addEventListener("online", () => toast("De retour en ligne"));
window.addEventListener("offline", () => toast("Hors ligne · ta sélection reste consultable"));
window.__app = {P, go, NAV, get view() { return view; }, SET, globe: () => atlasGlobe()};
