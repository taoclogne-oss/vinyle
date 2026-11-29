/* =====================================================================
   ÉCRAN SHOP : le vinyle physique, côté auditeur.
   · Accueil en sous-onglets : Comparer (recherche, disque sur la platine) · Wishlist (prix visé) · Collection (mes vinyles).
   · Fiche vinyle d'un disque :
     – « Meilleur prix Discogs » en haut (édition la moins chère parmi celles vérifiées ; + frais de port selon le vendeur),
     – éditions et pressages Discogs par catégorie ; toucher une édition = sa fiche (étiquettes de pressage, note et
       communauté Discogs, prix) et « Je l'ai » / « Wishlist » pour CETTE édition,
     – enseignes filtrables Neuf / Occasion / Disquaire (elles ne publient pas leurs prix : PHØNO ouvre leur recherche).
   · « Data provided by Discogs » partout où un prix Discogs apparaît ; jamais de « prix conseillé ».
   (Moteur Discogs : services/discogs.ts)
   ===================================================================== */
import "./shop.css";
import {el, btn, svgBtn, link, ICON, cover, toast, eur, sec, openSheet, closeSheet} from "../../core/dom";
import {searchAlbumsAny} from "../../services/data";
import {mbAlbum} from "../../services/liner";
import {versions, price, release, classify, byBarcode, CAT, SHOPS, SHOP_KIND, SHOP_SUB, type ClassedEdition, type Cat, type ShopKind, type Price, type BarcodeHit} from "../../services/discogs";
import {eanOk, digits, startCamera, type CameraScan, type CamError} from "./scanner";
import {isOwned, toggleOwned, isWanted, toggleWanted, wanted, owned, setTarget, onChange, akey, SET, saveSet,
  ownedEntry, wantedEntry, editionOf, setOwnedEdition, setWantedEdition, type VinylEdition} from "../../core/store";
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
/** sous-onglets de l'accueil (mémorisés dans les réglages ph17:set) */
export const TABS: [string, string][] = [["compare", "Comparer"], ["scan", "Scanner"], ["wish", "Wishlist"], ["coll", "Collection"]];
const CAT_NAME = (c: Cat) => (CAT.find(x => x[0] === c) || ["", ""])[1];

let V: HTMLElement | null = null, curAl: Album | null = null;
export function mountShop(view: HTMLElement) {
  V = view;
  onChange(w => { if (w === "vinyl" && NAV.view() === "shop" && !curAl) renderShop(); });
}
/** ouvre le Shop (al = un disque → sa fiche vinyle ; null → accueil ; rien → reste où on était) */
export function showShop(al?: Album | null) { if (al !== undefined) curAl = al; if (curAl) renderAlbum(curAl); else renderShop(); }
export const shopKey = (al: Album) => akey(al);

const row2 = (b: string, s: string) => { const d = el("div"); d.append(el("b", "", b), el("span", "", s)); return d; };
/** « 1982 · Japon · Moon · MOON-28008 » */
export const editionLine = (e: Pick<VinylEdition, "y" | "c" | "label" | "catno">) => [e.y ? String(e.y) : "", e.c, e.label, String(e.catno || "").split(",")[0].trim()].filter(Boolean).join(" · ");
const tabNow = () => (TABS.some(t => t[0] === SET.shopTab) ? SET.shopTab : "compare") as string;

/* ---------- accueil : sous-onglets ---------- */
function renderShop() {
  if (!V) return;
  const view = V; curAl = null; view.textContent = "";
  const h = el("header", "vhead"), t = el("div"); t.append(el("div", "kick", "Vinyle physique"), el("h1", "", "Shop")); h.appendChild(t); view.appendChild(h);
  const bar = el("div", "shtabs"); bar.setAttribute("role", "tablist"); view.appendChild(bar);
  const body = el("div", "shbody"); view.appendChild(body);
  const counts: Record<string, number> = {wish: wanted().length, coll: owned().length};
  const draw = () => {
    bar.textContent = ""; const cur = tabNow();
    TABS.forEach(([id, name]) => {
      const b = btn("shtab" + (id === cur ? " on" : ""), null, () => { SET.shopTab = id; saveSet(); draw(); });
      b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(id === cur));
      b.append(name); if (counts[id]) b.appendChild(el("i", "", String(counts[id]))); bar.appendChild(b);
    });
    body.textContent = "";
    if (cur === "wish") drawWish(body); else if (cur === "coll") drawColl(body); else if (cur === "scan") drawScan(body); else drawCompare(body);
  };
  draw();
}
function drawCompare(body: HTMLElement) {
  body.appendChild(el("p", "honest", "Prix Discogs en direct (plus bas prix, en euros, hors frais de port). Les autres enseignes ne publient pas leurs prix : PHØNO ouvre leur recherche."));
  const s = el("label", "search"); s.innerHTML = ICON.search;
  const inp = el("input"); inp.type = "search"; inp.placeholder = "Artiste ou album…"; inp.enterKeyHint = "search"; inp.autocomplete = "off"; inp.setAttribute("aria-label", "Chercher un disque");
  s.appendChild(inp); body.appendChild(s);
  const res = el("div", "shopres"); body.appendChild(res);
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
    body.appendChild(sec("", "Sur la platine"));
    const r = btn("lrow big", null, () => showShop(al)); r.append(cover(al), row2(al.t, al.a + " · éditions et prix")); body.appendChild(r);
  }
}
/* icône code-barres (traits fins, comme les autres icônes) */
const CAM_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 8v8M10 8v8M13 8v8M16 8v8"/></svg>';
/* ---------- Scanner : code-barres (caméra ou saisie) → l'édition exacte, « déjà à toi ? », prix, prix en rayon ---------- */
function drawScan(body: HTMLElement) {
  body.appendChild(el("p", "honest", "En magasin : scanne le code-barres au dos du disque (ou tape ses chiffres). PHØNO retrouve l'édition exacte sur Discogs, te dit si tu l'as déjà et compare avec le prix en rayon."));
  const cam = btn("big cop scan-cam", null, () => openCamera(code => { inp.value = code; lookup(code, out); }));
  cam.innerHTML = CAM_ICON + "<span>Scanner avec la caméra</span>"; body.appendChild(cam);
  const form = el("form", "scan-form"); form.setAttribute("action", "#");
  const inp = el("input", "scan-in"); inp.type = "text"; inp.inputMode = "numeric"; inp.autocomplete = "off"; inp.enterKeyHint = "search"; inp.placeholder = "Code-barres (EAN, 13 chiffres)"; inp.setAttribute("aria-label", "Code-barres");
  const go = btn("pill", "Chercher"); go.type = "submit";
  form.append(inp, go); body.appendChild(form);
  const out = el("div", "scanres"); body.appendChild(out);
  form.addEventListener("submit", e => { e.preventDefault(); inp.blur(); lookup(inp.value, out); });
}
/** feuille caméra : vise le code-barres ; se ferme toute seule quand un code est lu */
function openCamera(onCode: (code: string) => void) {
  const root = el("div", "sh-pad camsheet");
  root.append(el("div", "kick", "Scanner"), el("h2", "sh-h", "Vise le code-barres"));
  const frame = el("div", "camframe"), video = el("video") as HTMLVideoElement; video.setAttribute("playsinline", ""); video.muted = true;
  frame.append(video, el("i", "camaim")); root.appendChild(frame);
  const st = el("p", "camst", "J'ouvre la caméra…"); root.appendChild(st);
  root.appendChild(el("p", "fine", "L'image reste sur ton téléphone : rien n'est envoyé. Le code est ensuite cherché sur Discogs."));
  let scan: CameraScan | null = null, closed = false;
  const msg: Record<CamError, string> = {
    unsupported: "La caméra n'est pas disponible ici. Tape le code-barres à la place.",
    denied: "Accès à la caméra refusé. Tu peux l'autoriser dans Réglages › Safari › Caméra, ou taper le code-barres.",
    failed: "La caméra n'a pas pu démarrer. Tape le code-barres à la place."
  };
  openSheet(root, {tall: true, closeButton: true, onClose: () => { closed = true; scan?.stop(); }});
  startCamera(video, code => { if (closed) return; closeSheet(); onCode(code); }, e => { st.textContent = msg[e]; st.classList.add("err"); })
    .then(s => { scan = s; if (closed) s.stop(); else if (!st.classList.contains("err")) st.textContent = "Tiens le disque à 15–20 cm, code-barres à l'horizontale."; });
}
/** cherche un code-barres sur Discogs et affiche le résultat */
async function lookup(raw: string, out: HTMLElement) {
  const code = digits(raw); out.textContent = "";
  if (!eanOk(code)) { out.appendChild(el("p", "muted", code ? "Ce code-barres ne semble pas valide (vérifie les chiffres)." : "Tape les chiffres sous le code-barres.")); return; }
  out.appendChild(el("p", "muted", "Je cherche le " + code + " sur Discogs…"));
  let hits: BarcodeHit[] = [];
  try { hits = await byBarcode(code); }
  catch (e) { out.textContent = ""; out.append(el("p", "muted", "Discogs ne répond pas pour l'instant (limite : 25 requêtes par minute)."), link("srcbtn", "Chercher ce code sur Discogs ↗", "https://www.discogs.com/search/?q=" + code + "&type=release")); return; }
  if (!out.isConnected) return;
  out.textContent = "";
  if (!hits.length) { out.append(el("p", "muted", "Aucun disque Discogs ne porte ce code-barres."), link("srcbtn", "Chercher sur Discogs ↗", "https://www.discogs.com/search/?q=" + code + "&type=release")); return; }
  const card = el("div", "scancard"); out.appendChild(card);
  const others = el("div", "scanothers"); out.appendChild(others);
  drawHit(card, hits[0]);
  if (hits.length > 1) {
    others.appendChild(el("p", "fine", hits.length + " éditions portent ce code-barres :"));
    hits.slice(0, 6).forEach(h => {
      const r = btn("lrow", null, () => { drawHit(card, h); card.scrollIntoView({block: "start", behavior: "smooth"}); });
      r.append(row2((h.y || "?") + " · " + (h.c || "?"), h.formats.join(", ") + (h.labels.length ? " · " + h.labels[0] : ""))); others.appendChild(r);
    });
  }
}
/** carte d'une édition scannée */
function drawHit(card: HTMLElement, h: BarcodeHit) {
  card.textContent = "";
  const al: Album = {t: h.t, a: h.a, year: h.y, cover: h.thumb};
  const ed: VinylEdition = {id: h.id, y: h.y, c: h.c, label: h.labels[0] || "", catno: h.catno, fmt: h.formats.join(", "), tags: []};
  const top = el("div", "sh-album"); top.appendChild(cover(al, true));
  const m = el("div"); m.append(el("h2", "", h.t || "Sans titre"), el("p", "", h.a), el("p", "edl", editionLine(ed)));
  if (!h.vinyl) m.appendChild(el("p", "warn", "Attention : ce code correspond à un " + (h.formats[0] || "autre format") + ", pas à un vinyle."));
  top.appendChild(m); card.appendChild(top);
  /* déjà à toi ? */
  const status = el("p", "scanst"); card.appendChild(status);
  const drawStatus = () => {
    const oe = editionOf(ownedEntry(al)), we = editionOf(wantedEntry(al));
    status.className = "scanst";
    if (isOwned(al)) { status.classList.add("own"); status.textContent = oe && oe.id === h.id ? "✓ Tu l'as déjà — cette édition exacte" : "✓ Tu as déjà ce disque" + (oe ? " (autre édition : " + editionLine(oe) + ")" : " (édition non précisée)"); }
    else if (isWanted(al)) { status.classList.add("want"); status.textContent = "★ Dans ta wishlist" + (we ? (we.id === h.id ? " — c'est l'édition que tu cherches" : " (tu cherches : " + editionLine(we) + ")") : ""); }
    else status.textContent = "Pas encore dans tes vinyles";
  };
  drawStatus();
  /* prix Discogs et prix en rayon */
  const pr = el("div", "edprice"); pr.appendChild(el("span", "kick", "Prix Discogs")); pr.appendChild(el("b", "", "…")); card.appendChild(pr);
  const rayon = el("div", "rayon"), ri = el("input", "tgt"); ri.type = "number"; ri.inputMode = "decimal"; ri.step = "0.5"; ri.min = "0"; ri.placeholder = "Prix en rayon €"; ri.setAttribute("aria-label", "Prix en rayon");
  const rv = el("p", "rayv"); rayon.append(el("span", "", "Prix en rayon"), ri); card.append(rayon, rv);
  let low: number | null = null;
  const compare = () => {
    const x = parseFloat(ri.value); rv.textContent = ""; rv.className = "rayv";
    if (!(x > 0)) return;
    if (low == null) { rv.textContent = "Pas de prix Discogs pour comparer."; return; }
    const d = Math.round((x - low) * 100) / 100;
    rv.textContent = d === 0 ? "Même prix que le moins cher sur Discogs (hors port)." : eur(Math.abs(d)) + (d < 0 ? " de moins" : " de plus") + " que le moins cher sur Discogs (hors port).";
    rv.classList.add(d <= 0 ? "lo" : "hi");
  };
  ri.addEventListener("input", compare);
  price(h.id).then(p => {
    if (!pr.isConnected) return;
    const has = p.low != null && p.n > 0; low = has ? p.low : null;
    pr.textContent = "";
    pr.append(el("span", "kick", "Prix Discogs · cette édition"), el("b", "", has ? "dès " + eur(p.low!) : p.blocked ? "Vente bloquée" : "Aucune en vente"),
      el("span", "", (has ? p.n + " en vente · + frais de port selon le vendeur · " : "") + "Data provided by Discogs"));
    compare();
  }, () => { pr.textContent = ""; pr.append(el("span", "kick", "Prix Discogs"), el("b", "", "Indisponible"), el("span", "", "Discogs ne répond pas pour l'instant")); });
  /* actions */
  const acts = el("div", "edacts"); card.appendChild(acts);
  const listen = btn("big cop", null, async () => {
    listen.disabled = true; listen.lastChild!.textContent = "Je cherche l'album…";
    let found: Album | null = null;
    try { const res = await searchAny(h.a + " " + h.t); found = res.find(x => akey(x) === akey(al)) || res.find(x => akey({a: x.a, t: ""}) === akey({a: h.a, t: ""})) || null; } catch (e) { found = null; }
    listen.disabled = false; listen.lastChild!.textContent = "Écouter sur la platine";
    if (!found) { toast("Pas trouvé en écoute pour l'instant"); return; }
    NAV.play(found, {ctx: {kind: "shop", label: "Scanné en magasin"}});
  });
  listen.innerHTML = ICON.vinyl + "<span>Écouter sur la platine</span>";
  const mine = btn("big ghost", "Je l'ai — cette édition", () => { setOwnedEdition(al, ed); toast("Ajouté à tes vinyles : " + editionLine(ed)); drawStatus(); });
  const wish = btn("big ghost", "Wishlist — cette édition", () => { setWantedEdition(al, ed); toast("Ajouté à ta wishlist : " + editionLine(ed)); drawStatus(); });
  acts.append(listen, mine, wish, btn("lnk", "Toutes les éditions et les enseignes ›", () => showShop(al)));
  card.appendChild(link("srcbtn", "Voir cette édition sur Discogs ↗", "https://www.discogs.com/release/" + h.id));
}

function drawWish(body: HTMLElement) {
  const W = wanted();
  if (!W.length) { body.appendChild(el("p", "empty sm", "Vide. Sur la fiche vinyle d'un disque : « Wishlist vinyle »."));  return; }
  body.appendChild(el("p", "fine top", "Prix visé : enregistré pour les alertes (bientôt)."));
  W.forEach(it => {
    const al = it as unknown as Album, ed = editionOf(it);
    const r = el("div", "wrow"), c = cover(al), d = row2(al.t, al.a + (ed ? " · " + editionLine(ed) : ""));
    const ti = el("input", "tgt"); ti.type = "number"; ti.inputMode = "decimal"; ti.step = "0.5"; ti.min = "0"; ti.placeholder = "Prix visé €"; ti.setAttribute("aria-label", "Prix visé");
    if (it.target) ti.value = String(it.target);
    ti.addEventListener("change", () => setTarget(al, parseFloat(ti.value)));
    c.addEventListener("click", () => showShop(al)); d.addEventListener("click", () => showShop(al));
    r.append(c, d, ti); body.appendChild(r);
  });
}
function drawColl(body: HTMLElement) {
  const O = owned();
  if (!O.length) { body.appendChild(el("p", "empty sm", "Aucun pour l'instant. « Je l'ai en vinyle » sur la fiche d'un disque.")); return; }
  const list = el("div", "olist");
  O.forEach(it => {
    const al = it as unknown as Album, ed = editionOf(it);
    const r = btn("lrow", null, () => showShop(al)); r.append(cover(al), row2(al.t, al.a + " · " + (ed ? editionLine(ed) : "édition non précisée"))); list.appendChild(r);
  });
  body.appendChild(list);
}

/* ---------- fiche vinyle d'un disque ---------- */
async function renderAlbum(al: Album) {
  if (!V) return;
  const view = V; view.textContent = ""; view.scrollTop = 0;
  const h = el("header", "vhead"), t = el("div"); t.append(el("div", "kick", "Shop · éditions vinyle"), el("h1", "", "Le vinyle"));
  h.append(t, svgBtn("ib", ICON.left, "Retour au Shop", () => { curAl = null; renderShop(); })); view.appendChild(h);
  const top = el("div", "sh-album"); top.appendChild(cover(al, true));
  const m = el("div"); m.append(el("h2", "", al.t), el("p", "", al.a + (al.y0 || al.year ? " · " + (al.y0 || al.year) : "")));
  const togs = el("div", "togs"), mine = el("p", "mine"); m.append(togs, mine);
  const own = btn("tog", null), want = btn("tog", "Wishlist vinyle");
  const rowsById = new Map<number, HTMLElement>();
  const refresh = () => {
    const o = isOwned(al), w = isWanted(al), oe = editionOf(ownedEntry(al)), we = editionOf(wantedEntry(al));
    rowsById.forEach((r, id) => { r.classList.toggle("mine", o && oe?.id === id); r.classList.toggle("wanted", w && we?.id === id && !(o && oe?.id === id)); });
    own.classList.toggle("on", o); own.textContent = o ? "✓ Je l'ai en vinyle" : "Je l'ai en vinyle"; want.classList.toggle("on", w);
    mine.textContent = o ? (oe ? "Ton édition : " + editionLine(oe) : "Édition non précisée · touche une édition ci-dessous") : w && we ? "Recherchée : " + editionLine(we) : "";
  };
  own.addEventListener("click", () => { const on = toggleOwned(al); refresh(); toast(on ? "Ajouté à tes vinyles" : "Retiré de tes vinyles"); });
  want.addEventListener("click", () => { const on = toggleWanted(al); refresh(); toast(on ? "Ajouté à ta wishlist vinyle" : "Retiré de ta wishlist"); });
  togs.append(own, want); refresh();
  if (al.id) m.appendChild(btn("lnk", "Écouter / fiche du disque", () => albumSheet(al)));
  top.appendChild(m); view.appendChild(top);

  const best = el("button", "pref") as HTMLButtonElement; best.type = "button"; view.appendChild(best);
  const box = el("div", "eds"); box.appendChild(el("p", "muted", "Je cherche les éditions dans MusicBrainz puis Discogs…")); view.appendChild(box);
  view.appendChild(sec("", "Chez les enseignes"));
  drawRetail(view, al.a + " " + al.t);
  view.appendChild(el("p", "fine", "Pas de « prix conseillé » calculé : seules les données Discogs sont accessibles librement. Une moyenne sur une seule source serait trompeuse."));

  /* 1) MusicBrainz : le lien vers le master Discogs */
  const term = al.a + " " + al.t;
  let m0: Awaited<ReturnType<typeof mbAlbum>> | undefined = null;
  try { m0 = MOCK ? null : await mbAlbum(al); } catch (e) { m0 = undefined; }
  if (!box.isConnected) return;
  box.textContent = "";
  if (m0 === undefined) { box.appendChild(el("p", "muted", "MusicBrainz ne répond pas pour l'instant. Réessaie dans un moment.")); return; }
  if (!m0 || !m0.discogsMaster) {
    box.appendChild(el("p", "muted", "Pas de fiche Discogs reliée à ce disque dans MusicBrainz. Les annonces restent consultables sur Discogs."));
    box.appendChild(link("srcbtn", "Chercher sur Discogs ↗", SHOPS[0][1](term))); return;
  }
  /* 2) Discogs : les éditions vinyle, rangées par catégorie ; toucher une édition = sa fiche */
  const masterUrl = "https://www.discogs.com/master/" + m0.discogsMaster;
  let list: ClassedEdition[] = [];
  try { list = classify(await versions(m0.discogsMaster)); }
  catch (e) { box.appendChild(el("p", "muted", "Discogs ne répond pas pour l'instant (limite : 25 requêtes par minute).")); box.appendChild(link("srcbtn", "Voir sur Discogs ↗", masterUrl)); return; }
  if (!box.isConnected) return;
  if (!list.length) { box.appendChild(el("p", "muted", "Aucune édition vinyle répertoriée.")); return; }
  const by: Partial<Record<Cat, ClassedEdition[]>> = {}; list.forEach(v => (by[v.cat] = by[v.cat] || []).push(v));
  const priced: {v: ClassedEdition; pc: HTMLElement}[] = [];
  const known = new Map<number, Price>();
  CAT.forEach(([id, name, sub]) => {
    const arr = by[id]; if (!arr) return;
    const s = el("section", "ed-sec"); const hh = el("div", "ed-h"); hh.append(el("b", "", name), el("span", "", sub + " · " + arr.length)); s.appendChild(hh);
    const head = el("div", "ed-row th"); ["Année", "Pays · label", "Édition", "Prix Discogs"].forEach(x => head.appendChild(el("span", "", x))); s.appendChild(head);
    arr.slice(0, ROWS_PER_CAT).forEach((v, k) => {
      const r = btn("ed-row", null, () => openEdition(al, v, known.get(v.id) || null, refresh));
      r.setAttribute("aria-label", "Édition " + editionLine(v)); rowsById.set(v.id, r);
      const pc = el("span", "pc", k < PRICED_PER_CAT ? "…" : "détails ›");
      r.append(el("span", "y", v.y ? String(v.y) : "?"), el("span", "lb", [v.c, v.label, v.catno].filter(Boolean).join(" · ")), el("span", "fm", (v.jp ? "Japon · " : "") + v.fmt.replace(/^Vinyl,?\s*/i, "").slice(0, 60)), pc);
      s.appendChild(r); if (k < PRICED_PER_CAT) priced.push({v, pc});
    });
    if (arr.length > ROWS_PER_CAT) s.appendChild(link("lnk", "Les " + arr.length + " éditions sur Discogs ↗", masterUrl));
    box.appendChild(s);
  });
  const attr = el("p", "attr"); attr.append(document.createTextNode("Data provided by "), link("", "Discogs", masterUrl), document.createTextNode(" · données fournies par Discogs.")); box.appendChild(attr);
  refresh();   // surligne l'édition possédée / recherchée
  /* 3) prix, un par un (file d'attente Discogs) ; le moins cher devient le « meilleur prix » en haut de la fiche */
  let low: number | null = null, checked = 0;
  for (const {v, pc} of priced.slice(0, MAX_PRICED)) {
    if (!pc.isConnected) return;
    try {
      const p = await price(v.id); known.set(v.id, p); checked++;
      const has = p.low != null && p.n > 0;
      pc.textContent = has ? "dès " + eur(p.low!) + " · " + p.n + " en vente" : (p.blocked ? "vente bloquée" : "aucune en vente"); pc.classList.toggle("ok", has);
      if (has && (low == null || p.low! < low)) { low = p.low!; drawBest(best, al, v, p, refresh); }
      best.dataset.n = String(checked);
      const n = best.querySelector(".pn"); if (n) n.textContent = "Parmi " + checked + " édition" + (checked > 1 ? "s" : "") + " vérifiée" + (checked > 1 ? "s" : "");
    } catch (e) { pc.textContent = "indisponible"; }
  }
  for (const {pc} of priced.slice(MAX_PRICED)) pc.textContent = "détails ›";
  if (low == null && checked) { best.textContent = ""; best.append(el("span", "kick", "Meilleur prix Discogs"), el("b", "", "Aucune en vente"), el("span", "", "Parmi " + checked + " éditions vérifiées · Data provided by Discogs")); best.classList.add("on", "none"); }
}
/** encart « Meilleur prix Discogs » (toucher = fiche de cette édition) */
function drawBest(box: HTMLButtonElement, al: Album, v: ClassedEdition, p: Price, refresh: () => void) {
  box.textContent = ""; box.classList.add("on"); box.classList.remove("none");
  box.append(el("span", "kick", "Meilleur prix Discogs"), el("b", "", "dès " + eur(p.low!)),
    el("span", "", CAT_NAME(v.cat) + " · " + editionLine(v) + " · " + p.n + " en vente"),
    el("span", "pn", ""), el("span", "ship", "+ frais de port selon le vendeur · Data provided by Discogs"));
  box.onclick = () => openEdition(al, v, p, refresh);
}

/* ---------- fiche d'une édition : pressage, communauté Discogs, prix, « Je l'ai » / « Wishlist » pour CETTE édition ---------- */
async function openEdition(al: Album, v: ClassedEdition, p0: Price | null, after: () => void) {
  const root = el("div", "sh-pad edsheet");
  root.append(el("div", "kick", CAT_NAME(v.cat) + " · édition Discogs"), el("h2", "sh-h", (v.y ? v.y + " · " : "") + (v.c || "Pays inconnu")));
  root.appendChild(el("p", "ed-sub", [v.label, String(v.catno || "").split(",")[0].trim()].filter(Boolean).join(" · ")));
  const tags = el("div", "edtags"); root.appendChild(tags);
  const facts = el("div", "edfacts"); facts.appendChild(el("p", "muted", "Je lis la fiche Discogs…")); root.appendChild(facts);
  const pr = el("div", "edprice"); root.appendChild(pr);
  const acts = el("div", "edacts"); root.appendChild(acts);
  root.appendChild(link("srcbtn", "Voir cette édition sur Discogs ↗", "https://www.discogs.com/release/" + v.id));
  root.appendChild(el("p", "attr", "Data provided by Discogs."));
  const tagsOf = (list: string[]) => { tags.textContent = ""; list.forEach(x => tags.appendChild(el("span", "edtag", x))); if (!list.length) tags.remove(); };
  tagsOf(v.jp ? ["Japon"] : []);
  const ed = (extra: string[] = []): VinylEdition => ({id: v.id, y: v.y, c: v.c, label: v.label, catno: v.catno, fmt: v.fmt, tags: extra});
  let curTags: string[] = [];
  const drawActs = () => {
    acts.textContent = "";
    const oe = editionOf(ownedEntry(al)), we = editionOf(wantedEntry(al));
    const isMine = oe?.id === v.id, isWant = we?.id === v.id;
    acts.append(
      btn("big cop" + (isMine ? " on" : ""), isMine ? "✓ C'est mon édition" : "Je l'ai — cette édition", () => { if (isMine) return; setOwnedEdition(al, ed(curTags)); toast("Ton édition : " + editionLine(v)); drawActs(); after(); }),
      btn("big ghost" + (isWant ? " on" : ""), isWant ? "✓ Édition recherchée" : "Wishlist — cette édition", () => { if (isWant) return; setWantedEdition(al, ed(curTags)); toast("Ajoutée à ta wishlist : " + editionLine(v)); drawActs(); after(); }));
  };
  drawActs();
  const showPrice = (p: Price) => {
    pr.textContent = "";
    const has = p.low != null && p.n > 0;
    pr.append(el("span", "kick", "Prix Discogs"), el("b", "", has ? "dès " + eur(p.low!) : p.blocked ? "Vente bloquée" : "Aucune en vente"),
      el("span", "", has ? p.n + " en vente · + frais de port selon le vendeur" : "Personne ne la vend en ce moment"));
  };
  if (p0) showPrice(p0);
  openSheet(root, {tall: true, closeButton: true});
  try {
    const r = await release(v.id);
    if (!root.isConnected) return;
    curTags = r.tags; tagsOf(r.tags);
    facts.textContent = "";
    const fact = (k: string, val: string) => { const d = el("div", "edfact"); d.append(el("span", "", k), el("b", "", val)); facts.appendChild(d); };
    if (r.formats.length) fact("Format", r.formats.join(" + "));
    if (r.labels.length) fact("Label", r.labels.join(", ") + (r.catnos.length ? " · " + r.catnos.join(", ") : ""));
    fact("Communauté", r.have.toLocaleString("fr-FR") + " l'ont · " + r.want.toLocaleString("fr-FR") + " la veulent");
    if (r.rating != null) fact("Note Discogs", String(r.rating).replace(".", ",") + " / 5 · " + r.votes + " vote" + (r.votes > 1 ? "s" : ""));
    if (r.barcodes.length) fact("Code-barres", r.barcodes.slice(0, 2).join(", "));
  } catch (e) { facts.textContent = ""; facts.appendChild(el("p", "muted", "Discogs ne répond pas pour l'instant (limite : 25 requêtes par minute).")); }
  if (!p0) { try { const p = await price(v.id); if (root.isConnected) showPrice(p); } catch (e) { /* pas de prix */ } }
}

/* ---------- enseignes, filtrables Neuf / Occasion / Disquaire ---------- */
const KINDS: [ShopKind | null, string][] = [[null, "Toutes"], ["neuf", "Neuf"], ["occasion", "Occasion"], ["local", "Disquaire"]];
function drawRetail(view: HTMLElement, term: string) {
  const chips = el("div", "sc-decs rt-kinds"), tbl = el("div", "retail"); view.append(chips, tbl);
  let kind: ShopKind | null = null;
  const draw = () => {
    chips.textContent = "";
    KINDS.forEach(([k, name]) => chips.appendChild(btn("dchip" + (kind === k ? " on" : ""), name, () => { kind = k; draw(); })));
    tbl.textContent = "";
    SHOPS.filter(([n]) => !kind || SHOP_KIND[n] === kind).forEach(([n, f]) => {
      const r = link("rt", "", f(term)); r.textContent = "";
      r.append(el("b", "", n), el("span", "", SHOP_SUB[n] || "neuf · prix sur leur site"), el("i", "", "↗")); tbl.appendChild(r);
    });
  };
  draw();
}
