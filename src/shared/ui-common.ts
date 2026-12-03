/* Composants partagés : fiche album, mettre de côté, ranger dans un bac, pochettes typographiques. */
import {el, btn, svgBtn, link, ICON, cover, openSheet, closeSheet, toast} from "../core/dom";
import {isSide, toggleSide, crates, newCrate, toggleInCrate, akey, onChange} from "../core/store";
import {historyText} from "../services/liner";
import {sourceLabel} from "../features/platine/player";
import * as CUR from "../features/discovery/curation";
import {NAV, type PlayOpts} from "../app/nav";
import type {Album} from "../core/types";
import type {Scene} from "../features/discovery/types";
import {reviewsBlock} from "../features/community/ui-community";
import {t as T, tn} from "../i18n/i18n";

const SC = CUR.SC as unknown as Map<string, Scene>;

/* bouton « mettre de côté » : le disque reste consultable, même hors ligne */
const KEEPS = new Set<() => void>();
onChange(w => { if (w === "side") KEEPS.forEach(f => f()); });
export function keepBtn(getAl: () => Album | null | undefined, cls = "ib") {
  const b = svgBtn(cls + " keep", ICON.keep, T("Mettre de côté")) as HTMLButtonElement & {__seen?: boolean};
  const upd = () => { if (!b.isConnected && b.__seen) { KEEPS.delete(upd); return; } if (b.isConnected) b.__seen = true; const al = getAl(); b.classList.toggle("on", !!al && isSide(al)); };
  KEEPS.add(upd); upd();
  b.addEventListener("click", e => {
    e.stopPropagation(); const al = getAl(); if (!al) return;
    const on = toggleSide(al); b.classList.remove("pop"); void b.offsetWidth; if (on) b.classList.add("pop");
    try { if (on && navigator.vibrate) navigator.vibrate(10); } catch (x) { /* non géré (iPhone) */ }
    toast(on ? T("Mis de côté · consultable hors ligne") : T("Retiré de ta sélection"));
  });
  return b;
}

/* ranger dans un de ses bacs */
export function crateSheet(al: Album) {
  const root = el("div", "sh-pad");
  root.append(el("div", "kick", T("Ranger dans un bac")), el("h2", "sh-h", al.t), el("p", "sh-sub", al.a));
  const list = el("div", "crlist"); root.appendChild(list);
  const draw = () => {
    list.textContent = "";
    crates().forEach(c => {
      const inside = c.items.some(x => akey(x) === akey(al));
      const b = btn("crrow" + (inside ? " in" : ""), null, () => { toggleInCrate(c, al); draw(); });
      b.append(el("b", "", c.name), el("span", "", tn(c.items.length, "{n} disque", "{n} disques")), el("i", "", inside ? "✓" : "+")); list.appendChild(b);
    });
    if (!crates().length) list.appendChild(el("p", "empty sm", T("Aucun bac pour l'instant.")));
  };
  draw();
  const f = el("form", "inrow"), inp = el("input"); inp.placeholder = T("Nouveau bac (ex. Dimanche matin)"); inp.maxLength = 40; inp.enterKeyHint = "done";
  const ok = btn("pill cop", T("Créer")); ok.type = "submit"; f.append(inp, ok);
  f.addEventListener("submit", e => { e.preventDefault(); const n = inp.value.trim(); if (!n) return; newCrate(n, [al]); inp.value = ""; draw(); toast(T("Bac « {0} » créé", {0: n})); });
  root.appendChild(f); openSheet(root, {closeButton: true});
}

/* pochette typographique (disque pas encore trouvé, ou introuvable en écoute) */
export function typoSleeve(it: {y?: number | null; t: string; a: string}, sc?: Pick<Scene, "acc"> | null) {
  const d = el("div", "cov typo"); d.style.setProperty("--a", (sc && sc.acc) || "var(--cop)");
  d.append(el("i", "", String(it.y || "")), el("b", "", it.t), el("span", "", it.a)); return d;
}

/* carte d'album : pochette + titre + artiste + année */
export function albumCard(al: Album, opts: {cls?: string; onClick?: (al: Album) => void; ctx?: PlayOpts} = {}) {
  const b = btn("acard" + (opts.cls ? " " + opts.cls : ""), null); b.appendChild(cover(al));
  const m = el("div", "am"); m.append(el("b", "", al.t), el("span", "", al.a + (al.y0 || al.year ? " · " + (al.y0 || al.year) : ""))); b.appendChild(m);
  b.addEventListener("click", () => (opts.onClick ? opts.onClick(al) : albumSheet(al, opts.ctx)));
  return b;
}

/* fiche album (avant de sortir le disque) */
export function albumSheet(al: Album, ctx?: PlayOpts) {
  const root = el("div", "albsheet");
  const top = el("div", "as-top"); top.appendChild(cover(al, true, "as-cov"));
  const m = el("div", "as-meta"); const sc = al.sc ? SC.get(al.sc) : undefined;
  m.append(el("div", "kick", [sc ? sc.nom : null, al.y0 || al.year].filter(Boolean).join(" · ")), el("h2", "", al.t), el("p", "", al.a));
  if (al.why) m.appendChild(el("p", "why", T("Pourquoi ce disque : {0}", {0: al.why})));
  top.appendChild(m); root.appendChild(top);
  const acts = el("div", "as-acts");
  const play = btn("big cop", null, () => { closeSheet(); NAV.play(al, ctx || {}); }); play.innerHTML = ICON.vinyl + "<span>" + T("Sortir le disque") + "</span>";
  acts.append(play, keepBtn(() => al, "rb"), svgBtn("rb", ICON.plus, T("Ranger dans un bac"), () => crateSheet(al)), svgBtn("rb", ICON.crate, T("Vinyle : éditions et prix"), () => { closeSheet(); NAV.shop(al); }));
  root.appendChild(acts);
  const notes = el("div", "as-notes"); notes.appendChild(el("div", "kick", T("Histoire"))); const p = el("p", "", T("Recherche dans Wikipédia…")); notes.appendChild(p); root.appendChild(notes);
  historyText(al, 300).then(h => {
    if (!p.isConnected) return;
    if (h) { p.textContent = h.text; notes.appendChild(link("src", T("Wikipédia") + (h.lang === "en" ? T(" (en anglais)") : "") + " · CC BY-SA ↗", h.url)); }
    else p.textContent = sc ? sc.histoire[0] : T("Pas d'article trouvé pour ce disque.");
  }).catch(() => { p.textContent = ""; });
  root.appendChild(reviewsBlock(al));   // avis (les miens et ceux reçus de proches)
  if (al.url) root.appendChild(link("srcbtn", (sourceLabel(al) === "Deezer" ? T("Ouvrir dans Deezer") : T("Écouter en entier sur Apple Music")) + " ↗", al.url));
  openSheet(root, {closeButton: true});
}
