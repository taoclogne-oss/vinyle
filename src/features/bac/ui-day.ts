/* =====================================================================
   DISQUE DU JOUR : un album, quelques lignes d'histoire. Le même pour tout le monde, chaque jour.
   Trois formats : « strip » (bandeau en haut du Bac, ne bloque jamais le bac), « full » (fiche), « indeck » (Platine vide).
   ===================================================================== */
import "./bac.css";
import {el, btn, ICON, cover} from "../../core/dom";
import {resolveItem} from "../../services/data";
import {historyText} from "../../services/liner";
import {dayPick} from "../discovery/discover";
import {markSeen} from "../../core/store";
import {typoSleeve, keepBtn} from "../../shared/ui-common";
import {NAV} from "../../app/nav";
import type {Album} from "../../core/types";
import type {CurItem} from "../discovery/types";
import {t as T, tk, lbl, locale} from "../../i18n/i18n";

const resolve = resolveItem as unknown as (it: CurItem, prio?: number) => Promise<Album | null>;
let cache: {key: string; p: Promise<Album | null>} | null = null;

/** pastille compacte (en haut à droite du Bac, sur la ligne du titre) : petite pochette ronde + « Du jour » ; un appui ouvre la fiche complète.
    Elle ne prend aucune hauteur au bac. */
export function dayBadge(onOpen: () => void) {
  const {sc, it, key} = dayPick();
  const b = btn("daybadge", null, onOpen); b.setAttribute("aria-label", T("Disque du jour : {0} · {1}", {0: it.t, 1: it.a}));
  b.style.setProperty("--a", sc.acc);
  const art = el("span", "db-art"); art.appendChild(typoSleeve(it, sc)); b.append(art, el("span", "db-t", T("Du jour")));
  const p = cache && cache.key === key ? cache.p : (cache = {key, p: resolve(it, -5)}).p;
  p.then(al => { if (al && al.cover) { art.textContent = ""; art.appendChild(cover(al)); } });
  return b;
}

export type DayFormat = "strip" | "full" | "indeck";
export function dayCard(cls?: DayFormat) {
  const {sc, it, key} = dayPick();
  const card = el("article", "daycard" + (cls ? " " + cls : "")); card.style.setProperty("--a", sc.acc);
  const art = el("div", "dc-art"); art.appendChild(typoSleeve(it, sc)); card.appendChild(art);
  const body = el("div", "dc-body");
  const d = new Date();
  body.append(el("div", "kick", T("Disque du jour · {0}", {0: d.toLocaleDateString(locale(), {day: "numeric", month: "long"})})), el("h3", "", it.t), el("p", "dc-by", it.a + " · " + it.y + " · " + sc.lieu.split(" · ")[0]));
  const txt = el("p", "dc-txt", sc.histoire[0]); body.appendChild(txt);
  const row = el("div", "dc-row"); const play = btn("pill cop", null); play.innerHTML = ICON.vinyl + "<span>" + T("Sortir le disque") + "</span>"; play.disabled = true;
  row.appendChild(play); body.appendChild(row); card.appendChild(body);
  /* une seule recherche par jour, partagée entre les cartes */
  const p = cache && cache.key === key ? cache.p : (cache = {key, p: resolve(it, -5)}).p;
  p.then(al => {
    if (!card.isConnected && !card.parentNode) return;
    if (!al) { play.textContent = T("Introuvable en écoute"); return; }
    const full: Album = {...al, y0: it.y, year: it.y, sc: sc.id, cc2: sc.pays, why: T("Disque du jour")};
    art.textContent = ""; art.appendChild(cover(full, true)); play.disabled = false;
    play.onclick = () => { markSeen(full); NAV.play(full, {ctx: {kind: "day", ...lbl(tk("Disque du jour"))}}); };
    row.appendChild(keepBtn(() => full, "rb"));
    historyText(full, 260).then(h => { if (h && txt.isConnected) { txt.textContent = h.text; txt.classList.add("wk"); } }).catch(() => {});
  });
  return card;
}
