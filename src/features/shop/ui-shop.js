"use strict";
/* =====================================================================
   SHOP : le vinyle physique, côté auditeur.
   · Éditions et pressages : Discogs (données CC0), trouvés via le lien MusicBrainz du disque.
   · Prix : plus bas prix Discogs en euros + nombre d'exemplaires en vente (données « restreintes » :
     affichées avec « Data provided by Discogs », jamais plus vieilles que 6 h, usage non commercial).
   · Fnac, Cultura, E.Leclerc, leboncoin, Vinted : pas d'accès public aux prix → recherche directe chez eux.
   Limite Discogs sans compte : 25 requêtes / minute → file d'attente, une requête toutes les 2,6 s.
   ===================================================================== */
import {el, btn, svgBtn, link, ICON, cover, toast, eur, sec} from "../../core/dom";
import {jsonp, searchAlbumsAny} from "../../services/data";
import {mbAlbum} from "../../services/liner";
import {isOwned, toggleOwned, isWanted, toggleWanted, wanted, owned, setTarget, onChange, akey} from "../../core/store";
import {P} from "../platine/player";
import {albumSheet} from "../../shared/ui-common";
import {NAV} from "../../app/nav";

const MOCK = new URLSearchParams(location.search).has("mock");
const sleep = ms => new Promise(r => setTimeout(r, ms));
let dLast = 0, dChain = Promise.resolve();
function dGet(path) {
  const run = async () => { const w = Math.max(0, dLast + 2600 - Date.now()); if (w) await sleep(w); dLast = Date.now(); const r = await jsonp("https://api.discogs.com/" + path); if (!r || !r.meta || r.meta.status >= 400) throw new Error("discogs " + (r && r.meta && r.meta.status)); return r.data; };
  const p = dChain.then(run, run); dChain = p.catch(() => {}); return p;
}
const rd = (k, h) => { try { const c = JSON.parse(localStorage.getItem(k) || "null"); if (c && Date.now() - c.at < h * 3600e3) return c.v; } catch (e) { /* */ } return undefined; };
const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify({at: Date.now(), v})); } catch (e) { /* plein */ } };

/* éditions vinyle d'un master Discogs (données CC0 : cache 7 jours) */
async function versions(master) {
  const k = "ph17dv:" + master, c = rd(k, 168); if (c) return c;
  const d = await dGet(`masters/${master}/versions?per_page=100&sort=released&sort_order=asc`);
  const v = ((d && d.versions) || []).filter(x => /vinyl|lp/i.test((x.major_formats || []).join(" ") + " " + (x.format || ""))).map(x => ({id: x.id, y: +String(x.released || "").slice(0, 4) || null, c: x.country || "", label: x.label || "", catno: x.catno || "", fmt: x.format || "", t: x.title || ""}));
  wr(k, v); return v;
}
/* prix le plus bas en euros (données restreintes : 6 h maximum) */
async function price(id) {
  const k = "ph17dp:" + id, c = rd(k, 6); if (c !== undefined) return c;
  const d = await dGet(`marketplace/stats/${id}?curr_abbr=EUR`);
  const v = d && !d.blocked_from_sale ? {low: d.lowest_price && d.lowest_price.value != null ? +d.lowest_price.value : null, cur: d.lowest_price && d.lowest_price.currency || "EUR", n: d.num_for_sale || 0} : {low: null, n: 0, blocked: !!(d && d.blocked_from_sale)};
  wr(k, v); return v;
}
const COLL = /limited|numbered|colou?red|picture disc|deluxe|box set|splatter|marbled|clear|transparent|translucent|special edition|anniversary/i;
const REIS = /reissue|repress|remaster|re-?release|unofficial/i;
export function classify(list) {
  const first = Math.min(...list.map(v => v.y || 9999));
  return list.map(v => {
    const txt = v.fmt + " " + v.t;
    const cat = /\blive\b/i.test(txt) ? "live" : COLL.test(txt) ? "coll" : REIS.test(txt) ? "reis" : (v.y && first < 9999 && v.y <= first + 2 ? "orig" : "reis");
    return {...v, cat, jp: /japan/i.test(v.c), unoff: /unofficial/i.test(txt)};
  });
}
const CAT = [["orig", "Originaux", "Pressages d'époque"], ["reis", "Rééditions", "Rééditions et remasters"], ["coll", "Collector & couleur", "Éditions limitées, couleur, picture disc"], ["live", "Live", "Éditions live"]];
const q8 = s => encodeURIComponent(s);
export const SHOPS = [
  ["Discogs", t => `https://www.discogs.com/search/?q=${q8(t)}&type=release&format_exact=Vinyl`],
  ["Fnac", t => `https://www.fnac.com/SearchResult/ResultList.aspx?Search=${q8(t + " vinyle")}`],
  ["Cultura", t => `https://www.cultura.com/search/results?search_query=${q8(t + " vinyle")}`],
  ["E.Leclerc", t => `https://www.e.leclerc/recherche?q=${q8(t + " vinyle")}`],
  ["leboncoin", t => `https://www.leboncoin.fr/recherche?text=${q8(t + " vinyle")}`],
  ["Vinted", t => `https://www.vinted.fr/catalog?search_text=${q8(t + " vinyle")}`],
  ["iMusic", t => `https://www.google.com/search?q=${q8("site:imusic.fr " + t + " vinyle")}`],
  ["Disquaires proches", t => `https://www.google.com/maps/search/${q8("disquaire vinyle")}`]
];

let V = null, curAl = null;
export function mountShop(view) { V = view; onChange(w => { if (w === "vinyl" && NAV.view() === "shop" && !curAl) renderShop(); }); }
export function showShop(al) { if (al !== undefined) curAl = al; if (curAl) renderAlbum(curAl); else renderShop(); }

function renderShop() {
  curAl = null; V.textContent = "";
  const h = el("header", "vhead"), t = el("div"); t.append(el("div", "kick", "Vinyle physique"), el("h1", "", "Shop")); h.appendChild(t); V.appendChild(h);
  V.appendChild(el("p", "honest", "Prix Discogs en direct (plus bas prix, en euros). Les autres enseignes ne publient pas leurs prix : PHØNO ouvre leur recherche."));
  const s = el("label", "search"); s.innerHTML = ICON.search; const inp = el("input"); inp.type = "search"; inp.placeholder = "Artiste ou album…"; inp.enterKeyHint = "search"; inp.autocomplete = "off"; s.appendChild(inp); V.appendChild(s);
  const res = el("div", "shopres"); V.appendChild(res); let tm = 0, tok = 0;
  inp.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(async () => {
    const q = inp.value.trim(), my = ++tok; res.textContent = ""; if (q.length < 2) return; res.appendChild(el("p", "muted", "Recherche…"));
    let list = []; try { list = await searchAlbumsAny(q); } catch (e) { list = []; }
    if (my !== tok) return; res.textContent = "";
    if (!list.length) { res.appendChild(el("p", "muted", "Rien trouvé.")); return; }
    list.slice(0, 12).forEach(al => { const r = btn("lrow"); r.append(cover(al), (() => { const d = el("div"); d.append(el("b", "", al.t), el("span", "", al.a + (al.year ? " · " + al.year : ""))); return d; })()); r.addEventListener("click", () => showShop(al)); res.appendChild(r); });
  }, 380); });
  inp.addEventListener("keydown", e => { if (e.key === "Enter") inp.blur(); });
  if (P.al) { V.appendChild(sec("", "Sur la platine")); const r = btn("lrow big"); r.append(cover(P.al), (() => { const d = el("div"); d.append(el("b", "", P.al.t), el("span", "", P.al.a + " · éditions et prix")); return d; })()); r.addEventListener("click", () => showShop(P.al)); V.appendChild(r); }
  const W = wanted(); V.appendChild(sec("01", "Wishlist vinyle", W.length));
  if (!W.length) V.appendChild(el("p", "empty sm", "Vide. Sur un disque : « Vinyle » → « Wishlist »."));
  W.forEach(it => {
    const r = el("div", "wrow"), c = cover(it), d = el("div"); d.append(el("b", "", it.t), el("span", "", it.a));
    const ti = el("input", "tgt"); ti.type = "number"; ti.inputMode = "decimal"; ti.step = "0.5"; ti.min = "0"; ti.placeholder = "Prix visé €"; if (it.target) ti.value = it.target; ti.setAttribute("aria-label", "Prix visé");
    ti.addEventListener("change", () => setTarget(it, parseFloat(ti.value)));
    r.append(c, d, ti); c.addEventListener("click", () => showShop(it)); d.addEventListener("click", () => showShop(it)); V.appendChild(r);
  });
  const O = owned(); V.appendChild(sec("02", "Mes vinyles", O.length));
  if (!O.length) V.appendChild(el("p", "empty sm", "Aucun pour l'instant. « Je l'ai en vinyle » sur la fiche d'un disque."));
  else { const sh = el("div", "shelf"); O.forEach(al => { const b = btn("own"); b.appendChild(cover(al)); b.addEventListener("click", () => showShop(al)); sh.appendChild(b); }); V.appendChild(sh); }
}

async function renderAlbum(al) {
  V.textContent = ""; V.scrollTop = 0;
  const h = el("header", "vhead"), t = el("div"); t.append(el("div", "kick", "Shop · éditions vinyle"), el("h1", "", "Le vinyle"));
  h.append(t, svgBtn("ib", ICON.left, "Retour au Shop", () => { curAl = null; renderShop(); })); V.appendChild(h);
  const top = el("div", "sh-album"); top.appendChild(cover(al, true));
  const m = el("div"); m.append(el("h2", "", al.t), el("p", "", al.a + (al.y0 || al.year ? " · " + (al.y0 || al.year) : "")));
  const own = btn("tog" + (isOwned(al) ? " on" : ""), isOwned(al) ? "✓ Je l'ai en vinyle" : "Je l'ai en vinyle", () => { const on = toggleOwned(al); own.classList.toggle("on", on); own.textContent = on ? "✓ Je l'ai en vinyle" : "Je l'ai en vinyle"; want.classList.toggle("on", isWanted(al)); toast(on ? "Ajouté à tes vinyles" : "Retiré de tes vinyles"); });
  const want = btn("tog" + (isWanted(al) ? " on" : ""), "Wishlist vinyle", () => { const on = toggleWanted(al); want.classList.toggle("on", on); toast(on ? "Ajouté à ta wishlist vinyle" : "Retiré de ta wishlist"); });
  const r = el("div", "togs"); r.append(own, want); m.appendChild(r);
  if (al.id) { const l = btn("lnk", "Écouter / fiche du disque", () => albumSheet(al)); m.appendChild(l); }
  top.appendChild(m); V.appendChild(top);

  const ref = el("div", "pref"); V.appendChild(ref);
  const box = el("div", "eds"); box.appendChild(el("p", "muted", "Je cherche les éditions dans MusicBrainz puis Discogs…")); V.appendChild(box);
  V.appendChild(sec("", "Chez les enseignes"));
  const tbl = el("div", "retail"), term = al.a + " " + al.t;
  SHOPS.forEach(([n, f]) => { const row = el("a", "rt"); row.href = f(term); row.target = "_blank"; row.rel = "noopener"; row.append(el("b", "", n), el("span", "", n === "Discogs" ? "toutes les annonces" : "prix sur leur site"), el("i", "", "↗")); tbl.appendChild(row); });
  V.appendChild(tbl);
  V.appendChild(el("p", "fine", "Pas de « prix conseillé » calculé : seules les données Discogs sont accessibles librement. Une moyenne sur une seule source serait trompeuse."));

  let m0 = null; try { m0 = MOCK ? null : await mbAlbum(al); } catch (e) { m0 = undefined; }
  if (!box.isConnected) return;
  box.textContent = "";
  if (m0 === undefined) { box.appendChild(el("p", "muted", "MusicBrainz ne répond pas pour l'instant. Réessaie dans un moment.")); return; }
  if (!m0 || !m0.discogsMaster) {
    box.appendChild(el("p", "muted", "Pas de fiche Discogs reliée à ce disque dans MusicBrainz. Les annonces restent consultables sur Discogs."));
    box.appendChild(link("srcbtn", "Chercher sur Discogs ↗", SHOPS[0][1](term))); return;
  }
  const masterUrl = "https://www.discogs.com/master/" + m0.discogsMaster;
  let list = [];
  try { list = classify(await versions(m0.discogsMaster)); } catch (e) { box.appendChild(el("p", "muted", "Discogs ne répond pas pour l'instant (limite : 25 requêtes par minute).")); box.appendChild(link("srcbtn", "Voir sur Discogs ↗", masterUrl)); return; }
  if (!list.length) { box.appendChild(el("p", "muted", "Aucune édition vinyle répertoriée.")); return; }
  const by = {}; list.forEach(v => (by[v.cat] = by[v.cat] || []).push(v));
  const priced = [];
  CAT.forEach(([id, name, sub]) => {
    const arr = by[id]; if (!arr) return;
    const s = el("section", "ed-sec"); const hh = el("div", "ed-h"); hh.append(el("b", "", name), el("span", "", sub + " · " + arr.length)); s.appendChild(hh);
    const head = el("div", "ed-row th"); ["Année", "Pays · label", "Édition", "Prix Discogs"].forEach(x => head.appendChild(el("span", "", x))); s.appendChild(head);
    arr.slice(0, 8).forEach((v, k) => {
      const row = el("a", "ed-row"); row.href = "https://www.discogs.com/release/" + v.id; row.target = "_blank"; row.rel = "noopener";
      const pc = el("span", "pc", k < 3 ? "…" : "voir ↗");
      row.append(el("span", "y", v.y ? String(v.y) : "?"), el("span", "lb", [v.c, v.label, v.catno].filter(Boolean).join(" · ")), el("span", "fm", (v.jp ? "Japon · " : "") + v.fmt.replace(/^Vinyl,?\s*/i, "").slice(0, 60)), pc);
      s.appendChild(row); if (k < 3) priced.push({v, pc});
    });
    if (arr.length > 8) s.appendChild(link("lnk", "Les " + arr.length + " éditions sur Discogs ↗", masterUrl));
    box.appendChild(s);
  });
  const attr = el("p", "attr"); attr.append(document.createTextNode("Data provided by "), link("", "Discogs", masterUrl), document.createTextNode(" · données fournies par Discogs.")); box.appendChild(attr);
  /* prix, un par un (file d'attente Discogs) */
  let best = null;
  for (const {v, pc} of priced.slice(0, 8)) {
    if (!pc.isConnected) return;
    try { const p = await price(v.id); const has = p.low != null && p.n > 0; pc.textContent = has ? "dès " + eur(p.low) + " · " + p.n + " en vente" : (p.blocked ? "vente bloquée" : "aucune en vente"); pc.classList.toggle("ok", has); if (!has) continue;
      if (!best || p.low < best.low) { best = {...p, v}; ref.textContent = ""; ref.append(el("span", "kick", "Repère"), el("b", "", "dès " + eur(p.low)), el("span", "", "Discogs · " + (CAT.find(c => c[0] === v.cat) || [0, ""])[1].toLowerCase() + " " + (v.y || "") + " · Data provided by Discogs")); ref.classList.add("on"); } }
    catch (e) { pc.textContent = "indisponible"; }
  }
  for (const {pc} of priced.slice(8)) pc.textContent = "voir ↗";
}
export const shopKey = al => akey(al);
