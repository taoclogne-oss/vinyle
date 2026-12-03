/* =====================================================================
   ÉCRAN COUPS DE CŒUR : les morceaux aimés depuis la platine (cœur à gauche de « Précédent »).
   · Chacun : le relancer sur la platine (au bon morceau), voir sa fiche vinyle (Shop), le retirer.
   · Gardés dans ph17:heart (jamais perdus à la fermeture de l'app).
   ===================================================================== */
import "./hearts.css";
import {el, btn, svgBtn, ICON, cover, toast, emptyState} from "../../core/dom";
import {hearts, toggleHeart, onChange, type Heart} from "../../core/store";
import {NAV} from "../../app/nav";
import type {Album} from "../../core/types";
import {t as T, tk, tn, lbl, locale} from "../../i18n/i18n";

let V: HTMLElement | null = null;
export function mountHearts(view: HTMLElement) {
  V = view;
  onChange(w => { if (w === "heart" && NAV.view() === "heart") showHearts(); });
}
/** « il y a 3 j » (date d'ajout) */
const when = (t: number) => { const d = Math.round((Date.now() - t) / 864e5); return d < 1 ? T("aujourd'hui") : d === 1 ? T("hier") : d < 31 ? T("il y a {0} j", {0: d}) : new Date(t).toLocaleDateString(locale(), {day: "numeric", month: "short", year: "numeric"}); };

export function showHearts() {
  if (!V) return;
  const view = V; view.textContent = "";
  const H = hearts();
  const h = el("header", "vhead"), t = el("div");
  t.append(el("div", "kick", heartsCount(H.length)), el("h1", "", T("Coups de cœur")));
  h.appendChild(t); view.appendChild(h);
  drawHearts(view);
}
/** « 3 morceaux aimés » */
export const heartsCount = (n: number) => n ? tn(n, "{n} morceau aimé", "{n} morceaux aimés") : T("Rien pour l'instant");
/** la liste (ou l'état vide) dans un conteneur : utilisé ici et dans Collection › Bibliothèque */
export function drawHearts(box: HTMLElement, limit?: number) {
  const H = limit ? hearts().slice(0, limit) : hearts();
  if (!H.length) {
    box.appendChild(emptyState({cls: "hempty", icon: ICON.heart, title: T("Ton espace coups de cœur est vide"),
      text: T("Pendant l'écoute, touche le cœur à gauche de « Précédent » sur la platine : le morceau arrive ici, et tu pourras le relancer ou chercher son vinyle."),
      action: btn("big ghost", T("Ouvrir la platine"), () => NAV.go("deck"))}));
    return;
  }
  const list = el("div", "hlist");
  H.forEach(it => list.appendChild(row(it)));
  box.appendChild(list);
}

function row(it: Heart) {
  const al = it as unknown as Album;
  const r = el("div", "hrow");
  const play = () => { NAV.play(al, {ctx: {kind: "heart", ...lbl(tk("Coup de cœur"))}, at: it.tr ? {i: it.tr.i} : undefined}); };
  const main = btn("hmain", null, play); main.setAttribute("aria-label", T("Écouter {0} sur la platine", {0: (it.tr ? it.tr.t : it.t)}));
  const d = el("div"); d.append(el("b", "", it.tr ? it.tr.t : it.t), el("span", "", (it.tr ? it.t + " · " : "") + it.a), el("i", "", when(it.at)));
  main.append(cover(al), d);
  const acts = el("div", "hacts");
  acts.append(
    svgBtn("hb play", ICON.play, T("Relancer sur la platine"), play),
    svgBtn("hb", ICON.bag, T("Fiche vinyle (Shop)"), () => NAV.shop(al)),
    svgBtn("hb", ICON.x, T("Retirer des coups de cœur"), () => { toggleHeart(al, it.tr); toast(T("Retiré de tes coups de cœur")); }));
  r.append(main, acts);
  return r;
}
