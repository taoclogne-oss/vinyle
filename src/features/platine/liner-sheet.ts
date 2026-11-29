/* =====================================================================
   NOTES DE POCHETTE (glisser la pochette vers le haut) :
   histoire Wikipédia (via Wikidata, CC BY-SA, avec lien), label / référence / crédits MusicBrainz (CC0).
   ===================================================================== */
import {el, link, cover, openSheet} from "../../core/dom";
import {credits, historyText} from "../../services/liner";
import {sourceLabel} from "./player";
import {SC} from "../discovery/curation";
import type {Album} from "../../core/types";

export function linerSheet(al: Album) {
  const root = el("div", "liner");
  const top = el("div", "ln-top"); top.appendChild(cover(al, true, "ln-cov"));
  const sc = al.sc ? SC.get(al.sc) : null, m = el("div");
  m.append(el("div", "kick", "Notes de pochette"), el("h2", "", al.t), el("p", "", al.a + (al.y0 || al.year ? " · " + (al.y0 || al.year) : "")));
  top.appendChild(m); root.appendChild(top);
  const block = (t: string) => { const b = el("section", "ln-b"); b.appendChild(el("h3", "", t)); root.appendChild(b); return b; };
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
    const row = (k: string, v?: string | null) => { if (v) dl.append(el("dt", "", k), el("dd", "", v)); };
    if (c.mb.date) dl.querySelector("dd")!.textContent = c.mb.date.slice(0, 4);
    row("Label", c.label); row("Référence", c.catno); row("Pays", c.country); row("Format", c.format); row("Date", c.date);
    if (c.credits && c.credits.length) { cp.remove(); const g = el("dl", "ln-cr"); c.credits.forEach(x => g.append(el("dt", "", x.role), el("dd", "", x.names.join(", ")))); cred.appendChild(g); }
    else cp.textContent = "Pas de crédits détaillés pour ce pressage dans MusicBrainz.";
    sl.appendChild(link("chip", "Crédits : MusicBrainz · CC0", c.url || ("https://musicbrainz.org/release-group/" + c.mb.rg)));
  }).catch(() => { cp.textContent = "MusicBrainz ne répond pas pour l'instant. Réessaie dans un moment."; });
  if (al.url) sl.appendChild(link("chip", (sourceLabel(al) === "Deezer" ? "Deezer" : "Apple Music") + " ↗", al.url));
  openSheet(root, {tall: true, closeButton: true});
  return root;
}
