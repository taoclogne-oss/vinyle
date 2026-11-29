/* =====================================================================
   ÉCRAN SHOP : le vinyle physique, côté auditeur.
   · Accueil : recherche d'un disque, celui « Sur la platine », wishlist vinyle (avec prix visé), mes vinyles.
   · Fiche vinyle : « Je l'ai » / « Wishlist », éditions et pressages Discogs (trouvés via le lien MusicBrainz du disque),
     plus bas prix en euros (« Data provided by Discogs », < 6 h), repère du moins cher, recherche directe chez les enseignes.
   · Jamais de « prix conseillé » : une moyenne sur une seule source serait trompeuse.
   (Moteur Discogs : services/discogs.ts)
   ===================================================================== */
import "./shop.css";
import {el, btn, svgBtn, link, ICON, cover, toast, eur, sec} from "../../core/dom";
import {searchAlbumsAny} from "../../services/data";
import {mbAlbum} from "../../services/liner";
import {versions, price, classify, CAT, SHOPS, type ClassedEdition, type Cat} from "../../services/discogs";
import {isOwned, toggleOwned, isWanted, toggleWanted, wanted, owned, setTarget, onChange, akey} from "../../core/store";
import {P} from "../platine/player";
import {albumSheet} from "../../shared/ui-common";
import {NAV} from "../../app/nav";
import type {Album} from "../../core/types";

const MOCK = typeof location !== "undefined" && new URLSearchParams(location.search).has("mock");
const searchAny = searchAlbumsAny as unknown as (q: string) => Promise<Album[]>;
/** attente après la dernière frappe avant de chercher */
export const SEARCH_DEBOUNCE_MS = 380;
/** éditions affichées par catégorie ; prix demandés pour les premières de chaque catégorie */
export const ROWS_PER_CAT = 8, PRICED_PER_CAT = 3, MAX_PRICED = 8;

let V: HTMLElement | null = null, curAl: Album | null = null;
export function mountShop(view: HTMLElement) {
  V = view;
  onChange(w => { if (w === "vinyl" && NAV.view() === "shop" && !curAl) renderShop(); });
}
/** ouvre le Shop (al = un disque → sa fiche vinyle ; null → accueil ; rien → reste où on était) */
export function showShop(al?: Album | null) { if (al !== undefined) curAl = al; if (curAl) renderAlbum(curAl); else renderShop(); }
export const shopKey = (al: Album) => akey(al);

const row2 = (b: string, s: string) => { const d = el("div"); d.append(el("b", "", b), el("span", "", s)); return d; };

/* ---------- accueil ---------- */
function renderShop() {
  if (!V) return;
  curAl = null; V.textContent = "";
  const h = el("header", "vhead"), t = el("div"); t.append(el("div", "kick", "Vinyle physique"), el("h1", "", "Shop")); h.appendChild(t); V.appendChild(h);
  V.appendChild(el("p", "honest", "Prix Discogs en direct (plus bas prix, en euros). Les autres enseignes ne publient pas leurs prix : PHØNO ouvre leur recherche."));
  const s = el("label", "search"); s.innerHTML = ICON.search;
  const inp = el("input"); inp.type = "search"; inp.placeholder = "Artiste ou album…"; inp.enterKeyHint = "search"; inp.autocomplete = "off"; inp.setAttribute("aria-label", "Chercher un disque");
  s.appendChild(inp); V.appendChild(s);
  const res = el("div", "shopres"); V.appendChild(res);
  let tm: ReturnType<typeof setTimeout> | undefined, tok = 0;
  inp.addEventListener("input", () => {
    clearTimeout(tm);
    tm = setTimeout(async () => {
      const q = inp.value.trim(), my = ++tok; res.textContent = ""; if (q.length < 2) return;
      res.appendChild(el("p", "muted", "Recherche…"));
      let list: Album[] = []; try { list = await searchAny(q); } catch (e) { list = []; }
      if (my !== tok) return; res.textContent = "";
      if (!list.length) { res.appendChild(el("p", "muted", "Rien trouvé.")); return; }
      list.slice(0, 12).forEach(al => { const r = btn("lrow", null, () => showShop(al)); r.append(cover(al), row2(al.t, al.a + (al.year ? " · " + al.year : ""))); res.appendChild(r); });
    }, SEARCH_DEBOUNCE_MS);
  });
  inp.addEventListener("keydown", e => { if (e.key === "Enter") inp.blur(); });
  if (P.al) {
    const al = P.al as Album;
    V.appendChild(sec("", "Sur la platine"));
    const r = btn("lrow big", null, () => showShop(al)); r.append(cover(al), row2(al.t, al.a + " · éditions et prix")); V.appendChild(r);
  }
  const W = wanted(); V.appendChild(sec("01", "Wishlist vinyle", W.length));
  if (!W.length) V.appendChild(el("p", "empty sm", "Vide. Sur un disque : « Vinyle » → « Wishlist »."));
  W.forEach(it => {
    const al = it as unknown as Album;
    const r = el("div", "wrow"), c = cover(al), d = row2(al.t, al.a);
    const ti = el("input", "tgt"); ti.type = "number"; ti.inputMode = "decimal"; ti.step = "0.5"; ti.min = "0"; ti.placeholder = "Prix visé €"; ti.setAttribute("aria-label", "Prix visé");
    if (it.target) ti.value = String(it.target);
    ti.addEventListener("change", () => setTarget(al, parseFloat(ti.value)));
    c.addEventListener("click", () => showShop(al)); d.addEventListener("click", () => showShop(al));
    r.append(c, d, ti); V!.appendChild(r);
  });
  const O = owned(); V.appendChild(sec("02", "Mes vinyles", O.length));
  if (!O.length) V.appendChild(el("p", "empty sm", "Aucun pour l'instant. « Je l'ai en vinyle » sur la fiche d'un disque."));
  else {
    const sh = el("div", "shelf");
    O.forEach(it => { const al = it as unknown as Album; const b = btn("own", null, () => showShop(al)); b.setAttribute("aria-label", al.t + " · " + al.a); b.appendChild(cover(al)); sh.appendChild(b); });
    V.appendChild(sh);
  }
}

/* ---------- fiche vinyle d'un disque ---------- */
async function renderAlbum(al: Album) {
  if (!V) return;
  const view = V; view.textContent = ""; view.scrollTop = 0;
  const h = el("header", "vhead"), t = el("div"); t.append(el("div", "kick", "Shop · éditions vinyle"), el("h1", "", "Le vinyle"));
  h.append(t, svgBtn("ib", ICON.left, "Retour au Shop", () => { curAl = null; renderShop(); })); view.appendChild(h);
  const top = el("div", "sh-album"); top.appendChild(cover(al, true));
  const m = el("div"); m.append(el("h2", "", al.t), el("p", "", al.a + (al.y0 || al.year ? " · " + (al.y0 || al.year) : "")));
  const ownTxt = (on: boolean) => on ? "✓ Je l'ai en vinyle" : "Je l'ai en vinyle";
  const own = btn("tog" + (isOwned(al) ? " on" : ""), ownTxt(isOwned(al)), () => {
    const on = toggleOwned(al); own.classList.toggle("on", on); own.textContent = ownTxt(on); want.classList.toggle("on", isWanted(al));
    toast(on ? "Ajouté à tes vinyles" : "Retiré de tes vinyles");
  });
  const want = btn("tog" + (isWanted(al) ? " on" : ""), "Wishlist vinyle", () => { const on = toggleWanted(al); want.classList.toggle("on", on); toast(on ? "Ajouté à ta wishlist vinyle" : "Retiré de ta wishlist"); });
  const togs = el("div", "togs"); togs.append(own, want); m.appendChild(togs);
  if (al.id) m.appendChild(btn("lnk", "Écouter / fiche du disque", () => albumSheet(al)));
  top.appendChild(m); view.appendChild(top);

  const ref = el("div", "pref"); view.appendChild(ref);
  const box = el("div", "eds"); box.appendChild(el("p", "muted", "Je cherche les éditions dans MusicBrainz puis Discogs…")); view.appendChild(box);
  view.appendChild(sec("", "Chez les enseignes"));
  const tbl = el("div", "retail"), term = al.a + " " + al.t;
  SHOPS.forEach(([n, f]) => { const r = link("rt", "", f(term)); r.textContent = ""; r.append(el("b", "", n), el("span", "", n === "Discogs" ? "toutes les annonces" : "prix sur leur site"), el("i", "", "↗")); tbl.appendChild(r); });
  view.appendChild(tbl);
  view.appendChild(el("p", "fine", "Pas de « prix conseillé » calculé : seules les données Discogs sont accessibles librement. Une moyenne sur une seule source serait trompeuse."));

  /* 1) MusicBrainz : le lien vers le master Discogs */
  let m0: Awaited<ReturnType<typeof mbAlbum>> | undefined = null;
  try { m0 = MOCK ? null : await mbAlbum(al); } catch (e) { m0 = undefined; }
  if (!box.isConnected) return;
  box.textContent = "";
  if (m0 === undefined) { box.appendChild(el("p", "muted", "MusicBrainz ne répond pas pour l'instant. Réessaie dans un moment.")); return; }
  if (!m0 || !m0.discogsMaster) {
    box.appendChild(el("p", "muted", "Pas de fiche Discogs reliée à ce disque dans MusicBrainz. Les annonces restent consultables sur Discogs."));
    box.appendChild(link("srcbtn", "Chercher sur Discogs ↗", SHOPS[0][1](term))); return;
  }
  /* 2) Discogs : les éditions vinyle, rangées par catégorie */
  const masterUrl = "https://www.discogs.com/master/" + m0.discogsMaster;
  let list: ClassedEdition[] = [];
  try { list = classify(await versions(m0.discogsMaster)); }
  catch (e) { box.appendChild(el("p", "muted", "Discogs ne répond pas pour l'instant (limite : 25 requêtes par minute).")); box.appendChild(link("srcbtn", "Voir sur Discogs ↗", masterUrl)); return; }
  if (!box.isConnected) return;
  if (!list.length) { box.appendChild(el("p", "muted", "Aucune édition vinyle répertoriée.")); return; }
  const by: Partial<Record<Cat, ClassedEdition[]>> = {}; list.forEach(v => (by[v.cat] = by[v.cat] || []).push(v));
  const priced: {v: ClassedEdition; pc: HTMLElement}[] = [];
  CAT.forEach(([id, name, sub]) => {
    const arr = by[id]; if (!arr) return;
    const s = el("section", "ed-sec"); const hh = el("div", "ed-h"); hh.append(el("b", "", name), el("span", "", sub + " · " + arr.length)); s.appendChild(hh);
    const head = el("div", "ed-row th"); ["Année", "Pays · label", "Édition", "Prix Discogs"].forEach(x => head.appendChild(el("span", "", x))); s.appendChild(head);
    arr.slice(0, ROWS_PER_CAT).forEach((v, k) => {
      const r = link("ed-row", "", "https://www.discogs.com/release/" + v.id); r.textContent = "";
      const pc = el("span", "pc", k < PRICED_PER_CAT ? "…" : "voir ↗");
      r.append(el("span", "y", v.y ? String(v.y) : "?"), el("span", "lb", [v.c, v.label, v.catno].filter(Boolean).join(" · ")), el("span", "fm", (v.jp ? "Japon · " : "") + v.fmt.replace(/^Vinyl,?\s*/i, "").slice(0, 60)), pc);
      s.appendChild(r); if (k < PRICED_PER_CAT) priced.push({v, pc});
    });
    if (arr.length > ROWS_PER_CAT) s.appendChild(link("lnk", "Les " + arr.length + " éditions sur Discogs ↗", masterUrl));
    box.appendChild(s);
  });
  const attr = el("p", "attr"); attr.append(document.createTextNode("Data provided by "), link("", "Discogs", masterUrl), document.createTextNode(" · données fournies par Discogs.")); box.appendChild(attr);
  /* 3) prix, un par un (file d'attente Discogs) ; le moins cher devient le « repère » */
  let best: number | null = null;
  for (const {v, pc} of priced.slice(0, MAX_PRICED)) {
    if (!pc.isConnected) return;
    try {
      const p = await price(v.id); const has = p.low != null && p.n > 0;
      pc.textContent = has ? "dès " + eur(p.low!) + " · " + p.n + " en vente" : (p.blocked ? "vente bloquée" : "aucune en vente"); pc.classList.toggle("ok", has);
      if (!has) continue;
      if (best == null || p.low! < best) {
        best = p.low!; ref.textContent = "";
        ref.append(el("span", "kick", "Repère"), el("b", "", "dès " + eur(p.low!)), el("span", "", "Discogs · " + (CAT.find(c => c[0] === v.cat) || ["", ""])[1].toLowerCase() + " " + (v.y || "") + " · Data provided by Discogs"));
        ref.classList.add("on");
      }
    } catch (e) { pc.textContent = "indisponible"; }
  }
  for (const {pc} of priced.slice(MAX_PRICED)) pc.textContent = "voir ↗";
}
