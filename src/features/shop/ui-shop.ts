/* =====================================================================
   ÉCRAN SHOP : le vinyle physique, côté auditeur.
   · Accueil en sous-onglets : Comparer (recherche, disque sur la platine) · Wishlist (prix visé) · Collection (mes vinyles).
   · Fiche vinyle d'un disque :
     – « Meilleur prix Discogs » en haut (édition la moins chère parmi celles vérifiées ; + frais de port selon le vendeur),
     – éditions et pressages Discogs par catégorie ; toucher une édition = sa fiche (étiquettes de pressage, note et
       communauté Discogs, prix) et « Je l'ai » / « Wishlist » pour CETTE édition,
     – enseignes filtrables Neuf / Occasion / Disquaire (elles ne publient pas leurs prix : Tuneaway ouvre leur recherche).
   · « Data provided by Discogs » partout où un prix Discogs apparaît ; jamais de « prix conseillé ».
   (Moteur Discogs : services/discogs.ts)
   ===================================================================== */
import "./shop.css";
import {el, btn, svgBtn, link, ICON, cover, toast, eur, sec, openSheet, closeSheet, infoNote, emptyState} from "../../core/dom";
import {searchAlbumsAny} from "../../services/data";
import {amazonTag, amazonUrl, shopAff} from "../money/money";
import {mbAlbum} from "../../services/liner";
import {versions, price, priceCached, release, classify, byBarcode, searchEditions, sellUrl, CAT, SHOPS, SHOP_KIND, SHOP_SUB, type ClassedEdition, type Cat, type ShopKind, type Price, type BarcodeHit} from "../../services/discogs";
import {eanOk, digits, startCamera, type CameraScan, type CamError} from "./scanner";
import {isOwned, toggleOwned, isWanted, toggleWanted, wanted, owned, setTarget, onChange, akey, SET, saveSet, side, hearts,
  ownedEntry, wantedEntry, editionOf, setOwnedEdition, setWantedEdition, patchWanted, crateLink, type VinylEdition, type Wanted} from "../../core/store";
import {checkAlerts, unseenAlerts, markAlertsSeen} from "./alerts";
import {shelfItems, shelfValue, missing, refreshShelf} from "./shelf";
import {P} from "../platine/player";
import {albumSheet} from "../../shared/ui-common";
import {NAV} from "../../app/nav";
import type {Album} from "../../core/types";
import {t as T, tk, tn, lbl, fmtNum} from "../../i18n/i18n";
import {dgsLink, dgsAdd} from "../../services/discogs-user";

const MOCK = typeof location !== "undefined" && new URLSearchParams(location.search).has("mock");
const searchAny = searchAlbumsAny as unknown as (q: string) => Promise<Album[]>;
/** attente après la dernière frappe avant de chercher */
export const SEARCH_DEBOUNCE_MS = 380;
/** éditions affichées par catégorie ; prix demandés pour les premières de chaque catégorie */
export const ROWS_PER_CAT = 8, PRICED_PER_CAT = 3, MAX_PRICED = 8;
/** sous-onglets de l'accueil (mémorisés dans les réglages ph17:set) */
export const TABS: [string, string][] = [["compare", tk("Comparer")], ["scan", tk("Scanner")], ["wish", tk("Wishlist")], ["coll", tk("Collection")]];
const CAT_NAME = (c: Cat) => T((CAT.find(x => x[0] === c) || ["", ""])[1]);
/** conditions de l'API Discogs : « Data provided by Discogs. » à côté des données, en lien vers la page Discogs qui les porte */
const DGS_ATTR = "Data provided by Discogs";
const dgsAttrLink = (href: string, dot = true) => link("dgsattr", DGS_ATTR + (dot ? "." : ""), href);
/** texte traduit qui finit par « Data provided by Discogs » : le début en texte, la mention en lien */
const withDgsLink = (box: HTMLElement, txt: string, href: string) => {
  const i = txt.lastIndexOf(DGS_ATTR);
  box.append(document.createTextNode(i >= 0 ? txt.slice(0, i) : txt + " "), dgsAttrLink(href, i < 0 || txt.slice(i + DGS_ATTR.length).startsWith(".")));
  return box;
};

let V: HTMLElement | null = null, curAl: Album | null = null;
/** première vérification des alertes, un peu après l'ouverture (laisse l'app démarrer tranquillement) */
export const ALERT_FIRST_CHECK_MS = 6000;
export function mountShop(view: HTMLElement) {
  V = view;
  onChange(w => { if (w === "vinyl" && NAV.view() === "shop" && !curAl) renderShop(); });
  setTimeout(() => runChecks(false), ALERT_FIRST_CHECK_MS);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") runChecks(false); });
  updateBadges();
}
/** vérifie les alertes de la wishlist ; prévient (petit message + pastille sur l'onglet Shop) s'il y en a de nouvelles */
export async function runChecks(force: boolean) {
  let hits: Awaited<ReturnType<typeof checkAlerts>> = [];
  try { hits = await checkAlerts(force); } catch (e) { hits = []; }
  updateBadges();
  if (hits.length) {
    const first = unseenAlerts()[0];
    toast(hits.length > 1 ? T("{0} alertes dans ta wishlist vinyle", {0: hits.length}) : first ? alertText(first) : T("Alerte dans ta wishlist vinyle"));
  }
  if (NAV.view() === "shop" && !curAl && tabNow() === "wish") renderShop();
  return hits;
}
const alertText = (it: Wanted) => it.hit!.kind === "price" ? T("Alerte : {0} dès {1}", {0: it.t, 1: eur(it.hit!.low!)}) + (it.target ? T(" (prix visé {0})", {0: eur(it.target)}) : "") : T("Remis en vente : {0}", {0: it.t}) + (it.hit!.low != null ? T(" dès {0}", {0: eur(it.hit!.low)}) : "");
/** pastille sur l'onglet Shop (alertes non vues) */
function updateBadges() {
  const n = unseenAlerts().length, tab = document.querySelector<HTMLElement>('#tabs button[data-v="shop"]'); if (!tab) return;
  let dot = tab.querySelector<HTMLElement>(".tabdot");
  if (!n) { dot?.remove(); return; }
  if (!dot) { dot = el("i", "tabdot"); tab.appendChild(dot); }
  dot.textContent = String(n); dot.setAttribute("aria-label", tn(n, "{n} alerte", "{n} alertes"));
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
  const h = el("header", "vhead"), t = el("div"); t.append(el("div", "kick", T("Vinyle physique")), el("h1", "", T("Shop"))); h.appendChild(t); view.appendChild(h);
  const bar = el("div", "shtabs"); bar.setAttribute("role", "tablist"); view.appendChild(bar);
  const body = el("div", "shbody"); view.appendChild(body);
  const counts: Record<string, number> = {wish: wanted().length, coll: owned().length};
  const draw = () => {
    bar.textContent = ""; const cur = tabNow();
    TABS.forEach(([id, name]) => {
      const b = btn("shtab" + (id === cur ? " on" : ""), null, () => { SET.shopTab = id; saveSet(); draw(); });
      b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(id === cur));
      b.append(T(name)); if (counts[id]) b.appendChild(el("i", "", String(counts[id])));
      if (id === "wish" && unseenAlerts().length) b.classList.add("alert");
      bar.appendChild(b);
    });
    body.textContent = "";
    if (cur === "wish") drawWish(body); else if (cur === "coll") drawColl(body); else if (cur === "scan") drawScan(body); else drawCompare(body);
  };
  draw();
}
function drawCompare(body: HTMLElement) {
  body.appendChild(infoNote(T("Prix Discogs en direct : le plus bas, hors frais de port."), T("Prix Discogs en direct (plus bas prix, en euros, hors frais de port). Les autres enseignes ne publient pas leurs prix : Tuneaway ouvre leur recherche.")));
  const s = el("label", "search"); s.innerHTML = ICON.search;
  const inp = el("input"); inp.type = "search"; inp.placeholder = T("Artiste ou album…"); inp.enterKeyHint = "search"; inp.autocomplete = "off"; inp.setAttribute("aria-label", T("Chercher un disque"));
  s.appendChild(inp); body.appendChild(s);
  const res = el("div", "shopres"); body.appendChild(res);
  let tm: ReturnType<typeof setTimeout> | undefined, tok = 0;
  inp.addEventListener("input", () => {
    clearTimeout(tm);
    tm = setTimeout(async () => {
      const q = inp.value.trim(), my = ++tok; res.textContent = ""; if (q.length < 2) return;
      res.appendChild(el("p", "muted", T("Recherche…")));
      let list: Album[] = []; try { list = await searchAny(q); } catch (e) { list = []; }
      if (my !== tok) return; res.textContent = "";
      if (!list.length) { res.appendChild(el("p", "muted", T("Rien trouvé."))); return; }
      list.slice(0, 12).forEach(al => { const r = btn("lrow", null, () => showShop(al)); r.append(cover(al), row2(al.t, al.a + (al.year ? " · " + al.year : ""))); res.appendChild(r); });
    }, SEARCH_DEBOUNCE_MS);
  });
  inp.addEventListener("keydown", e => { if (e.key === "Enter") inp.blur(); });
  /* raccourcis tirés de TES listes (rien d'inventé) : masqués pendant une recherche */
  const quick = el("div", "shop-quick"); body.appendChild(quick);
  inp.addEventListener("input", () => { quick.hidden = inp.value.trim().length >= 2; });
  if (P.al) {
    const al = P.al as Album;
    quick.appendChild(sec("", T("Sur la platine")));
    const r = btn("lrow big", null, () => showShop(al)); r.append(cover(al), row2(al.t, al.a + " · " + T("éditions et prix"))); quick.appendChild(r);
  }
  const shelf = (title: string, list: Album[]) => {
    if (!list.length) return;
    quick.appendChild(sec("", title, list.length));
    const row = el("div", "qrow");
    list.slice(0, 12).forEach(al => { const c = btn("acard", null, () => showShop(al)); c.append(cover(al), row2(al.t, al.a)); c.lastElementChild!.className = "am"; row.appendChild(c); });
    quick.appendChild(row);
  };
  const seen = new Set<string>(), uniq = (l: Album[]) => l.filter(al => { const k = akey(al); if (seen.has(k)) return false; seen.add(k); return true; });
  if (P.al) seen.add(akey(P.al as Album));
  shelf(T("Mis de côté"), uniq(side() as unknown as Album[]));
  shelf(T("Tes coups de cœur"), uniq(hearts() as unknown as Album[]));
  if (!quick.childElementCount) quick.appendChild(emptyState({cls: "shop-empty", icon: ICON.search, title: T("Compare les prix d'un vinyle"),
    text: T("Cherche un artiste ou un album : le plus bas prix Discogs, puis la recherche des autres disquaires en un appui.")}));
}
/* icône code-barres (traits fins, comme les autres icônes) */
const CAM_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 8v8M10 8v8M13 8v8M16 8v8"/></svg>';
/* ---------- Scanner : code-barres (caméra ou saisie) → l'édition exacte, « déjà à toi ? », prix, prix en rayon ---------- */
function drawScan(body: HTMLElement) {
  body.appendChild(infoNote(T("En magasin : scanne le code-barres au dos du disque."), T("En magasin : scanne le code-barres au dos du disque (ou tape ses chiffres). Tuneaway retrouve l'édition exacte sur Discogs, te dit si tu l'as déjà et compare avec le prix en rayon.")));
  const cam = btn("big cop scan-cam", null, () => openCamera(code => { inp.value = code; lookup(code, out); }));
  cam.innerHTML = CAM_ICON + "<span>" + T("Scanner avec la caméra") + "</span>"; body.appendChild(cam);
  const form = el("form", "scan-form"); form.setAttribute("action", "#");
  const inp = el("input", "scan-in"); inp.type = "text"; inp.inputMode = "numeric"; inp.autocomplete = "off"; inp.enterKeyHint = "search"; inp.placeholder = T("Code-barres (EAN, 13 chiffres)"); inp.setAttribute("aria-label", T("Code-barres"));
  const go = btn("pill", T("Chercher")); go.type = "submit";
  form.append(inp, go); body.appendChild(form);
  const out = el("div", "scanres"); body.appendChild(out);
  form.addEventListener("submit", e => { e.preventDefault(); inp.blur(); lookup(inp.value, out); });
}
/** feuille caméra : vise le code-barres ; se ferme toute seule quand un code est lu */
function openCamera(onCode: (code: string) => void) {
  const root = el("div", "sh-pad camsheet");
  root.append(el("div", "kick", T("Scanner")), el("h2", "sh-h", T("Vise le code-barres")));
  const frame = el("div", "camframe"), video = el("video") as HTMLVideoElement; video.setAttribute("playsinline", ""); video.muted = true;
  frame.append(video, el("i", "camaim")); root.appendChild(frame);
  const st = el("p", "camst", T("J'ouvre la caméra…")); root.appendChild(st);
  root.appendChild(el("p", "fine", T("L'image reste sur ton téléphone : rien n'est envoyé. Le code est ensuite cherché sur Discogs.")));
  let scan: CameraScan | null = null, closed = false;
  const msg: Record<CamError, string> = {
    unsupported: T("La caméra n'est pas disponible ici. Tape le code-barres à la place."),
    denied: T("Accès à la caméra refusé. Tu peux l'autoriser dans Réglages › Safari › Caméra, ou taper le code-barres."),
    failed: T("La caméra n'a pas pu démarrer. Tape le code-barres à la place.")
  };
  openSheet(root, {tall: true, closeButton: true, onClose: () => { closed = true; scan?.stop(); }});
  startCamera(video, code => { if (closed) return; closeSheet(); onCode(code); }, e => { st.textContent = msg[e]; st.classList.add("err"); })
    .then(s => { scan = s; if (closed) s.stop(); else if (!st.classList.contains("err")) st.textContent = T("Tiens le disque à 15–20 cm, code-barres à l'horizontale."); });
}
/** cherche un code-barres sur Discogs et affiche le résultat */
async function lookup(raw: string, out: HTMLElement) {
  const code = digits(raw); out.textContent = "";
  if (!eanOk(code)) { out.appendChild(el("p", "muted", code ? T("Ce code-barres ne semble pas valide (vérifie les chiffres).") : T("Tape les chiffres sous le code-barres."))); return; }
  out.appendChild(el("p", "muted", T("Je cherche le {0} sur Discogs…", {0: code})));
  let hits: BarcodeHit[] = [];
  try { hits = await byBarcode(code); }
  catch (e) { out.textContent = ""; out.append(el("p", "muted", T("Discogs ne répond pas pour l'instant (limite : 25 requêtes par minute).")), link("srcbtn", T("Chercher ce code sur Discogs ↗"), "https://www.discogs.com/search/?q=" + code + "&type=release")); return; }
  if (!out.isConnected) return;
  out.textContent = "";
  if (!hits.length) { out.append(el("p", "muted", T("Aucun disque Discogs ne porte ce code-barres.")), link("srcbtn", T("Chercher sur Discogs ↗"), "https://www.discogs.com/search/?q=" + code + "&type=release")); return; }
  const card = el("div", "scancard"); out.appendChild(card);
  const others = el("div", "scanothers"); out.appendChild(others);
  drawHit(card, hits[0]);
  if (hits.length > 1) {
    others.appendChild(el("p", "fine", T("{0} éditions portent ce code-barres :", {0: hits.length})));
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
  const m = el("div"); m.append(el("h2", "", h.t || T("Sans titre")), el("p", "", h.a), el("p", "edl", editionLine(ed)));
  if (!h.vinyl) m.appendChild(el("p", "warn", T("Attention : ce code correspond à un {0}, pas à un vinyle.", {0: h.formats[0] || T("autre format")})));
  top.appendChild(m); card.appendChild(top);
  /* déjà à toi ? */
  const status = el("p", "scanst"); card.appendChild(status);
  const drawStatus = () => {
    const oe = editionOf(ownedEntry(al)), we = editionOf(wantedEntry(al));
    status.className = "scanst";
    if (isOwned(al)) { status.classList.add("own"); status.textContent = oe && oe.id === h.id ? T("✓ Tu l'as déjà — cette édition exacte") : T("✓ Tu as déjà ce disque") + (oe ? T(" (autre édition : {0})", {0: editionLine(oe)}) : T(" (édition non précisée)")); }
    else if (isWanted(al)) { status.classList.add("want"); status.textContent = T("★ Dans ta wishlist") + (we ? (we.id === h.id ? T(" — c'est l'édition que tu cherches") : T(" (tu cherches : {0})", {0: editionLine(we)})) : ""); }
    else status.textContent = T("Pas encore dans tes vinyles");
  };
  drawStatus();
  /* prix Discogs et prix en rayon */
  const pr = el("div", "edprice"); pr.appendChild(el("span", "kick", T("Prix Discogs"))); pr.appendChild(el("b", "", "…")); card.appendChild(pr);
  const rayon = el("div", "rayon"), ri = el("input", "tgt"); ri.type = "number"; ri.inputMode = "decimal"; ri.step = "0.5"; ri.min = "0"; ri.placeholder = T("Prix en rayon €"); ri.setAttribute("aria-label", T("Prix en rayon"));
  const rv = el("p", "rayv"); rayon.append(el("span", "", T("Prix en rayon")), ri); card.append(rayon, rv);
  let low: number | null = null;
  const compare = () => {
    const x = parseFloat(ri.value); rv.textContent = ""; rv.className = "rayv";
    if (!(x > 0)) return;
    if (low == null) { rv.textContent = T("Pas de prix Discogs pour comparer."); return; }
    const d = Math.round((x - low) * 100) / 100;
    rv.textContent = d === 0 ? T("Même prix que le moins cher sur Discogs (hors port).") : (d < 0 ? T("{0} de moins que le moins cher sur Discogs (hors port).", {0: eur(Math.abs(d))}) : T("{0} de plus que le moins cher sur Discogs (hors port).", {0: eur(Math.abs(d))}));
    rv.classList.add(d <= 0 ? "lo" : "hi");
  };
  ri.addEventListener("input", compare);
  price(h.id).then(p => {
    if (!pr.isConnected) return;
    const has = p.low != null && p.n > 0; low = has ? p.low : null;
    pr.textContent = "";
    pr.append(el("span", "kick", T("Prix Discogs · cette édition")), el("b", "", has ? T("dès {0}", {0: eur(p.low!)}) : p.blocked ? T("Vente bloquée") : T("Aucune en vente")),
      withDgsLink(el("span"), (has ? T("{0} en vente · + frais de port selon le vendeur · ", {0: p.n}) : "") + T("Data provided by Discogs"), sellUrl(h.id)));
    compare();
  }, () => { pr.textContent = ""; pr.append(el("span", "kick", T("Prix Discogs")), el("b", "", T("Indisponible")), el("span", "", T("Discogs ne répond pas pour l'instant"))); });
  /* actions */
  const acts = el("div", "edacts"); card.appendChild(acts);
  const listen = btn("big cop", null, async () => {
    listen.disabled = true; listen.lastChild!.textContent = T("Je cherche l'album…");
    let found: Album | null = null;
    try { const res = await searchAny(h.a + " " + h.t); found = res.find(x => akey(x) === akey(al)) || res.find(x => akey({a: x.a, t: ""}) === akey({a: h.a, t: ""})) || null; } catch (e) { found = null; }
    listen.disabled = false; listen.lastChild!.textContent = T("Écouter sur la platine");
    if (!found) { toast(T("Pas trouvé en écoute pour l'instant")); return; }
    NAV.play(found, {ctx: {kind: "shop", ...lbl(tk("Scanné en magasin"))}});
  });
  listen.innerHTML = ICON.vinyl + "<span>" + T("Écouter sur la platine") + "</span>";
  const mine = btn("big ghost", T("Je l'ai — cette édition"), () => { setOwnedEdition(al, ed); toast(T("Ajouté à tes vinyles : {0}", {0: editionLine(ed)})); drawStatus(); });
  const wish = btn("big ghost", T("Wishlist — cette édition"), () => { setWantedEdition(al, ed); toast(T("Ajouté à ta wishlist : {0}", {0: editionLine(ed)})); drawStatus(); });
  acts.append(listen, mine, wish, btn("lnk", T("Toutes les éditions et les enseignes ›"), () => showShop(al)));
  card.appendChild(link("srcbtn", T("Voir cette édition sur Discogs ↗"), "https://www.discogs.com/release/" + h.id));
}

/** « il y a 5 min », « il y a 3 h », « il y a 2 j » */
export const ago = (t: number, now = Date.now()) => { const m = Math.max(0, Math.round((now - t) / 60000)); return m < 1 ? T("à l'instant") : m < 60 ? T("il y a {0} min", {0: m}) : m < 1440 ? T("il y a {0} h", {0: Math.round(m / 60)}) : T("il y a {0} j", {0: Math.round(m / 1440)}); };
function drawWish(body: HTMLElement) {
  const W = wanted();
  if (!W.length) { body.appendChild(emptyState({cls: "shop-empty", icon: ICON.heart, title: T("Ta wishlist est vide"), text: T("Sur la fiche vinyle d'un disque : « Wishlist vinyle ».")}));  return; }
  const head = el("div", "whead");
  head.appendChild(el("p", "fine", T("Alertes vérifiées à chaque ouverture de l'app (prix Discogs de l'édition choisie, moins de 6 h, hors port). Pas de notification quand l'app est fermée.")));
  const now = btn("pill", T("Vérifier maintenant"), async () => { now.disabled = true; now.textContent = T("Vérification…"); await runChecks(true); if (now.isConnected) { now.disabled = false; now.textContent = T("Vérifier maintenant"); } });
  head.appendChild(now); body.appendChild(head);
  const share = btn("big ghost wshare", null, () => shareWishSheet()); share.innerHTML = ICON.share + "<span>" + T("Partager ma wishlist") + "</span>"; body.appendChild(share);
  W.forEach(it => {
    const al = it as unknown as Album, ed = editionOf(it), hit = it.hit, last = it.last;
    const r = el("div", "wrow" + (hit && !hit.seen ? " alert" : "")), c = cover(al), d = row2(al.t, al.a + (ed ? " · " + editionLine(ed) : ""));
    const ti = el("input", "tgt"); ti.type = "number"; ti.inputMode = "decimal"; ti.step = "0.5"; ti.min = "0"; ti.placeholder = T("Prix visé €"); ti.setAttribute("aria-label", T("Prix visé"));
    if (it.target) ti.value = String(it.target);
    ti.addEventListener("change", () => setTarget(al, parseFloat(ti.value)));
    c.addEventListener("click", () => showShop(al)); d.addEventListener("click", () => showShop(al));
    r.append(c, d, ti); body.appendChild(r);
    /* ligne d'état : alerte, dernier prix vu, « prévenir si remis en vente » — ou choisir l'édition */
    const st = el("div", "wstate");
    if (!ed) st.appendChild(btn("lnk", T("Choisis l'édition pour activer les alertes ›"), () => showShop(al)));
    else {
      if (hit) st.appendChild(el("span", "wchip " + hit.kind, hit.kind === "price" ? T("Sous ton prix visé") + (hit.seen ? "" : T(" · nouveau")) : T("De nouveau en vente") + (hit.seen ? "" : T(" · nouveau"))));
      /* prix Discogs de moins de 6 h seulement (conditions Discogs) : plus vieux, on n'affiche plus le montant */
      const pc = priceCached(ed.id);
      st.appendChild(el("span", "wprice", pc ? (pc.low != null && pc.n > 0 ? T("dès {0} · {1} en vente", {0: eur(pc.low), 1: pc.n}) : T("aucune en vente")) : last ? T("prix à revérifier") : T("prix pas encore vérifié")));
      const rs = btn("wrs" + (it.restock ? " on" : ""), it.restock ? T("✓ Prévenir si remis en vente") : T("Prévenir si remis en vente"), () => {
        const on = !it.restock; patchWanted(it, {restock: on}, true); rs.classList.toggle("on", on); rs.textContent = on ? T("✓ Prévenir si remis en vente") : T("Prévenir si remis en vente");
      });
      st.appendChild(rs);
    }
    body.appendChild(st);
  });
  body.appendChild(withDgsLink(el("p", "attr"), T("Prix : Data provided by Discogs."), "https://www.discogs.com/"));
  /* elles sont affichées : elles ne sont plus « nouvelles » (l'étiquette reste jusqu'au prochain affichage) */
  markAlertsSeen(); updateBadges();
}
/* ---------- partager ma wishlist : une image (carte) ou un lien (reçu comme un bac) ---------- */
function shareWishSheet() {
  const W = wanted(), who = SET.name || "";
  const root = el("div", "sh-pad");
  root.append(el("div", "kick", T("Wishlist vinyle")), el("h2", "sh-h", T("Partager ma wishlist")),
    el("p", "sh-sub", tn(W.length, "{n} disque", "{n} disques") + T(". L'image se partage partout (Messages, Instagram…) ; le lien s'ouvre dans Tuneaway comme un bac.")));
  root.append(btn("big cop", T("Partager l'image"), async () => { const b = await wishPNG(); if (b) await shareBlob(b, "wishlist-tuneaway.png", T("Ma wishlist vinyle sur Tuneaway")); }),
    btn("big ghost", T("Partager le lien"), async () => {
      const url = crateLink({name: who ? T("Wishlist vinyle de {0}", {0: who}) : T("Wishlist vinyle"), by: who, items: W.slice(0, 40)});
      try { if (navigator.share) { await navigator.share({title: T("Ma wishlist vinyle"), url}); return; } } catch (e) { if ((e as DOMException)?.name === "AbortError") return; }
      try { await navigator.clipboard.writeText(url); toast(T("Lien copié")); } catch (e) { prompt(T("Copie ce lien :"), url); }
    }));
  root.appendChild(el("p", "fine", T("Ni ton historique ni tes prix visés ne sont envoyés : seulement les titres, les artistes et les éditions recherchées.")));
  openSheet(root, {closeButton: true});
}
/** carte « Wishlist vinyle » (1080 × 1350) dans le style Tuneaway ; sans pochettes (elles ne peuvent pas être dessinées hors de leur site) */
export function wishPNG(): Promise<Blob | null> {
  const W = wanted().slice(0, 10), Wd = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = Wd; cv.height = H;
  const c = cv.getContext("2d"); if (!c) return Promise.resolve(null);
  c.fillStyle = "#141517"; c.fillRect(0, 0, Wd, H);
  const g = c.createRadialGradient(Wd * .85, H * .1, 10, Wd * .85, H * .1, Wd); g.addColorStop(0, "rgba(201,138,91,.24)"); g.addColorStop(1, "rgba(201,138,91,0)"); c.fillStyle = g; c.fillRect(0, 0, Wd, H);
  c.strokeStyle = "#C98A5B"; c.lineWidth = 3; c.strokeRect(48, 48, Wd - 96, H - 96);
  const sans = '-apple-system,"SF Pro Display","Helvetica Neue",Arial,sans-serif', mono = 'ui-monospace,"SF Mono",Menlo,monospace';
  c.fillStyle = "#EDE7DD"; c.font = `600 64px ${sans}`; c.fillText("Tuneaway", 110, 180);
  c.fillStyle = "#C98A5B"; c.font = `500 26px ${mono}`; c.fillText("WISHLIST VINYLE" + (SET.name ? " · " + SET.name.toUpperCase() : ""), 110, 228);
  const clip = (s: string, max: number, font: string) => { c.font = font; let t = s; while (c.measureText(t).width > max && t.length > 3) t = t.slice(0, -2); return t === s ? s : t.trimEnd() + "…"; };
  W.forEach((it, i) => {
    const y = 320 + i * 96, ed = editionOf(it);
    c.fillStyle = "#C98A5B"; c.font = `600 26px ${mono}`; c.fillText(String(i + 1).padStart(2, "0"), 110, y);
    c.fillStyle = "#EDE7DD"; c.font = `650 36px ${sans}`; c.fillText(clip(it.t, 700, `650 36px ${sans}`), 180, y);
    c.fillStyle = "#9A958C"; c.font = `500 26px ${sans}`; c.fillText(clip(it.a + (ed ? " · " + editionLine(ed) : ""), 700, `500 26px ${sans}`), 180, y + 36);
  });
  if (!W.length) { c.fillStyle = "#9A958C"; c.font = `500 34px ${sans}`; c.fillText(T("Wishlist vide pour l'instant"), 110, 360); }
  if (wanted().length > 10) { c.fillStyle = "#9A958C"; c.font = `500 26px ${sans}`; c.fillText("+ " + (wanted().length - 10) + " autres disques", 180, 320 + 10 * 96); }
  c.fillStyle = "#9A958C"; c.font = `500 24px ${mono}`; c.fillText(T("ATLAS MUSICAL · LIEU × ÉPOQUE × GENRE"), 110, H - 100);
  return new Promise(res => cv.toBlob(res, "image/png"));
}
async function shareBlob(blob: Blob, name: string, text: string) {
  const file = new File([blob], name, {type: blob.type});
  try { if (navigator.canShare && navigator.canShare({files: [file]})) { await navigator.share({files: [file], text}); return; } } catch (e) { if ((e as DOMException)?.name === "AbortError") return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

let shelfBusy = false;
function drawColl(body: HTMLElement) {
  const O = owned();
  if (!O.length) { body.appendChild(emptyState({cls: "shop-empty", icon: ICON.vinyl, title: T("Aucun vinyle pour l'instant"), text: T("« Je l'ai en vinyle » sur la fiche d'un disque.")})); return; }
  /* combien coûterait au minimum de tout racheter aujourd'hui + top 3 */
  const box = el("div", "shelfbox"); body.appendChild(box);
  const draw = (progress?: string) => {
    box.textContent = "";
    const items = shelfItems(), v = shelfValue(items), todo = missing(items).length;
    const card = el("section", "valcard");
    card.append(el("span", "kick", T("Racheter tes éditions coûterait au minimum")), el("b", "", v.onSale ? eur(v.total) : "—"));
    const parts = [tn(v.onSale, "{n} édition en vente sur Discogs", "{n} éditions en vente sur Discogs")];
    if (v.notOnSale) parts.push(T("{0} sans exemplaire en vente", {0: v.notOnSale}));
    if (v.unknown) parts.push(T("{0} prix à vérifier", {0: v.unknown}));
    if (v.noEdition) parts.push(T("{0} sans édition précisée", {0: v.noEdition}));
    card.appendChild(el("span", "", parts.join(" · ")));
    card.appendChild(withDgsLink(el("p", "fine"), T("Ce n'est pas une cote : c'est la somme du moins cher des exemplaires en vente de chacune de tes éditions, hors frais de port (prix de moins de 6 h). Data provided by Discogs."), "https://www.discogs.com/"));
    if (progress) card.appendChild(el("p", "valprog", progress));
    else if (todo) {
      const up = btn("pill", T("Mettre à jour les prix (≈ {0} min)", {0: Math.ceil(todo * 5.2 / 60)}), async () => {
        if (shelfBusy) return; shelfBusy = true; draw(T("Je demande les prix à Discogs… {0}/{1}", {0: 0, 1: todo}));
        await refreshShelf((k, n) => { if (box.isConnected) draw(T("Je demande les prix à Discogs… {0}/{1}", {0: k, 1: n})); }, () => box.isConnected);
        shelfBusy = false; if (box.isConnected) draw();
      });
      card.appendChild(up);
    }
    box.appendChild(card);
    if (v.noEdition) box.appendChild(el("p", "fine top", T("Pour compter un vinyle, précise son édition : ouvre-le, touche le pressage qui est le tien, puis « Je l'ai — cette édition ».")));
    const top = (title: string, list: typeof v.topPrice, sub: (x: (typeof v.topPrice)[number]) => string) => {
      if (!list.length) return;
      box.appendChild(sec("", title));
      list.forEach((x, i) => { const r = btn("lrow toprow", null, () => showShop(x.al)); r.append(el("i", "rank", String(i + 1)), cover(x.al), row2(x.al.t, sub(x))); box.appendChild(r); });
    };
    top(T("Les plus chères"), v.topPrice, x => x.al.a + " · " + T("dès {0}", {0: eur(x.p!.low!)}) + " · " + editionLine(x.ed!));
    top(T("Les plus recherchées"), v.topWanted, x => x.al.a + " · " + T("{0} la veulent, {1} l'ont", {0: fmtNum(x.r!.want), 1: fmtNum(x.r!.have)}));
    box.appendChild(sec("", T("Mes vinyles"), O.length));
  };
  draw(shelfBusy ? T("Mise à jour des prix en cours…") : undefined);
  const list = el("div", "olist");
  O.forEach(it => {
    const al = it as unknown as Album, ed = editionOf(it);
    const r = btn("lrow", null, () => showShop(al)); r.append(cover(al), row2(al.t, al.a + " · " + (ed ? editionLine(ed) : T("édition non précisée")))); list.appendChild(r);
  });
  body.appendChild(list);
}

/* ---------- fiche vinyle d'un disque ---------- */
async function renderAlbum(al: Album) {
  if (!V) return;
  const view = V; view.textContent = ""; view.scrollTop = 0;
  const h = el("header", "vhead"), t = el("div"); t.append(el("div", "kick", T("Shop · éditions vinyle")), el("h1", "", T("Le vinyle")));
  h.append(t, svgBtn("ib", ICON.left, T("Retour au Shop"), () => { curAl = null; renderShop(); })); view.appendChild(h);
  const top = el("div", "sh-album"); top.appendChild(cover(al, true));
  const m = el("div"); m.append(el("h2", "", al.t), el("p", "", al.a + (al.y0 || al.year ? " · " + (al.y0 || al.year) : "")));
  const togs = el("div", "togs"), mine = el("p", "mine"); m.append(togs, mine);
  const own = btn("tog", null), want = btn("tog", T("Wishlist vinyle"));
  const rowsById = new Map<number, HTMLElement>();
  const refresh = () => {
    const o = isOwned(al), w = isWanted(al), oe = editionOf(ownedEntry(al)), we = editionOf(wantedEntry(al));
    rowsById.forEach((r, id) => { r.classList.toggle("mine", o && oe?.id === id); r.classList.toggle("wanted", w && we?.id === id && !(o && oe?.id === id)); });
    own.classList.toggle("on", o); own.textContent = o ? T("✓ Je l'ai en vinyle") : T("Je l'ai en vinyle"); want.classList.toggle("on", w);
    mine.textContent = o ? (oe ? T("Ton édition : {0}", {0: editionLine(oe)}) : T("Édition non précisée · touche une édition ci-dessous")) : w && we ? T("Recherchée : {0}", {0: editionLine(we)}) : "";
  };
  own.addEventListener("click", () => { const on = toggleOwned(al); refresh(); toast(on ? T("Ajouté à tes vinyles") : T("Retiré de tes vinyles")); });
  want.addEventListener("click", () => { const on = toggleWanted(al); refresh(); toast(on ? T("Ajouté à ta wishlist vinyle") : T("Retiré de ta wishlist")); });
  togs.append(own, want); refresh();
  if (al.id) m.appendChild(btn("lnk", T("Écouter / fiche du disque"), () => albumSheet(al)));
  top.appendChild(m); view.appendChild(top);

  const best = el("button", "pref") as HTMLButtonElement; best.type = "button"; view.appendChild(best);
  const box = el("div", "eds"); box.appendChild(el("p", "muted", T("Je cherche les éditions dans MusicBrainz puis Discogs…"))); view.appendChild(box);
  const selp = el("div", "selp"); view.appendChild(selp);
  view.appendChild(sec("", T("Chez les enseignes")));
  const retail = drawRetail(view, al.a + " " + al.t);
  view.appendChild(el("p", "fine", T("Pas de « prix conseillé » calculé : seules les données Discogs sont accessibles librement. Une moyenne sur une seule source serait trompeuse.")));

  /* 1) les éditions : lien MusicBrainz → Discogs ; s'il manque (ou si MusicBrainz ne répond pas), recherche Discogs directe */
  const term = al.a + " " + al.t;
  let m0: Awaited<ReturnType<typeof mbAlbum>> | undefined = null;
  try { m0 = MOCK ? null : await mbAlbum(al); } catch (e) { m0 = undefined; }
  if (!box.isConnected) return;
  let master: number | null = m0 && m0.discogsMaster ? m0.discogsMaster : null, list: ClassedEdition[] = [], down = false;
  if (master) { try { list = classify(await versions(master)); } catch (e) { down = true; } }
  /* lien MusicBrainz vers le mauvais disque (ex. un single du même nom, sans vinyle) : on cherche directement sur Discogs */
  if (!master || (!list.length && !down)) {
    master = null;
    box.textContent = ""; box.appendChild(el("p", "muted", T("Je cherche « {0} » directement sur Discogs…", {0: al.t})));
    try { const r = await searchEditions(al.a, al.t); master = r.master; list = classify(r.list); } catch (e) { down = true; }
  }
  if (!box.isConnected) return;
  box.textContent = "";
  const searchUrl = SHOPS[0][1](term), masterUrl = master ? "https://www.discogs.com/master/" + master : searchUrl;
  if (!list.length) {
    box.append(el("p", "muted", down ? T("Discogs ne répond pas pour l'instant (limite : 25 requêtes par minute). Réessaie dans un moment.")
      : T("Aucune édition vinyle connue pour ce disque sur Discogs (certains titres n'ont jamais été pressés en vinyle).")), link("srcbtn", T("Chercher sur Discogs ↗"), searchUrl));
    retail.set(null, null); return;
  }
  /* 2) éditions par catégorie ; toucher une ligne = la choisir (les enseignes se mettent à jour) */
  const by: Partial<Record<Cat, ClassedEdition[]>> = {}; list.forEach(v => (by[v.cat] = by[v.cat] || []).push(v));
  const known = new Map<number, Price>(), cells = new Map<number, HTMLElement>(), shown: ClassedEdition[] = [];
  let sel: ClassedEdition | null = null, manual = false;
  const priceText = (p: Price) => p.low != null && p.n > 0 ? T("dès {0} · {1} en vente sur Discogs", {0: eur(p.low), 1: p.n}) : p.blocked ? T("vente bloquée sur Discogs") : T("aucune en vente sur Discogs");
  const showPrice = (v: ClassedEdition, p: Price) => { const pc = cells.get(v.id); if (pc) { pc.textContent = priceText(p); pc.classList.toggle("ok", p.low != null && p.n > 0); } };
  const select = (v: ClassedEdition, byUser: boolean) => {
    sel = v; if (byUser) manual = true;
    rowsById.forEach((r, id) => { r.classList.toggle("sel", id === v.id); r.setAttribute("aria-pressed", String(id === v.id)); });
    selp.textContent = ""; selp.classList.add("on");
    const d = el("div"); d.append(el("span", "kick", T("Édition choisie") + (byUser ? "" : T(" · automatiquement"))), el("b", "", editionLine(v)), el("span", "", CAT_NAME(v.cat) + " · " + (v.jp ? T("Japon · ") : "") + v.fmt.replace(/^Vinyl,?\s*/i, "").slice(0, 70)));
    selp.append(d, btn("pill", T("Fiche ›"), () => openEdition(al, v, known.get(v.id) || null, refresh)));
    const p = known.get(v.id);
    retail.set(v, p || null);
    if (!p) price(v.id).then(q => { known.set(v.id, q); showPrice(v, q); if (sel === v) retail.set(v, q); }, () => { if (sel === v) retail.set(v, null, true); });
  };
  CAT.forEach(([id, name, sub]) => {
    const arr = by[id]; if (!arr) return;
    const s = el("section", "ed-sec"); const hh = el("div", "ed-h"); hh.append(el("b", "", T(name)), el("span", "", T(sub) + " · " + arr.length)); s.appendChild(hh);
    const head = el("div", "ed-row th"); [T("Année"), T("Pays · label"), T("Édition"), T("Prix (Discogs)")].forEach(x => head.appendChild(el("span", "", x))); s.appendChild(head);
    arr.slice(0, ROWS_PER_CAT).forEach((v, k) => {
      const r = btn("ed-row", null, () => select(v, true));
      r.setAttribute("aria-label", T("Choisir l'édition {0}", {0: editionLine(v)})); rowsById.set(v.id, r);
      const pc = el("span", "pc", k < PRICED_PER_CAT ? "…" : T("toucher pour le prix")); cells.set(v.id, pc);
      r.append(el("span", "y", v.y ? String(v.y) : "?"), el("span", "lb", [v.c, v.label, String(v.catno || "").split(",")[0].trim()].filter(Boolean).join(" · ")), el("span", "fm", (v.jp ? T("Japon · ") : "") + v.fmt.replace(/^Vinyl,?\s*/i, "").slice(0, 60)), pc);
      s.appendChild(r); if (k < PRICED_PER_CAT) shown.push(v);
    });
    if (arr.length > ROWS_PER_CAT) s.appendChild(link("lnk", T("Les {0} éditions sur Discogs ↗", {0: arr.length}), masterUrl));
    box.appendChild(s);
  });
  const attr = el("p", "attr"); attr.append(dgsAttrLink(masterUrl, false), document.createTextNode(T(" · données fournies par Discogs."))); box.appendChild(attr);
  refresh();   // surligne l'édition possédée / recherchée
  /* édition choisie d'office tout de suite (la tienne, sinon un original), puis la moins chère disponible quand les prix arrivent */
  const mineE = editionOf(ownedEntry(al)) || editionOf(wantedEntry(al));
  const start = (mineE && list.find(v => v.id === mineE.id)) || (by.orig && by.orig[0]) || list[0];
  select(start, false); if (mineE && start.id === mineE.id) manual = true;   // ton édition reste choisie
  /* 3) prix, un par un (file d'attente Discogs) ; le moins cher : encart en haut + badge « Moins cher trouvé » */
  let low: number | null = null, lowV: ClassedEdition | null = null, checked = 0;
  for (const v of shown.slice(0, MAX_PRICED)) {
    if (!box.isConnected) return;
    try {
      const p = known.get(v.id) || await price(v.id); known.set(v.id, p); checked++;
      showPrice(v, p); if (sel === v) retail.set(v, p);
      if (p.low != null && p.n > 0 && (low == null || p.low < low)) {
        low = p.low; lowV = v; drawBest(best, v, p, () => { select(v, true); });
        rowsById.forEach((r, id) => { r.querySelector(".cheapb")?.remove(); if (id === v.id) r.querySelector(".fm")?.prepend(el("i", "cheapb", T("Moins cher trouvé"))); });
      }
      const n = best.querySelector(".pn"); if (n) n.textContent = tn(checked, "Parmi {n} édition vérifiée", "Parmi {n} éditions vérifiées");
    } catch (e) { const pc = cells.get(v.id); if (pc) pc.textContent = T("indisponible"); }
  }
  if (!box.isConnected) return;
  shown.slice(MAX_PRICED).forEach(v => { const pc = cells.get(v.id); if (pc && pc.textContent === "…") pc.textContent = T("toucher pour le prix"); });
  if (lowV && !manual) select(lowV, false);
  if (low == null && checked) { best.textContent = ""; best.append(el("span", "kick", T("Meilleur prix Discogs")), el("b", "", T("Aucune en vente")), el("span", "", T("Parmi {0} éditions vérifiées · Data provided by Discogs", {0: checked}))); best.classList.add("on", "none"); }
}
/** encart « Meilleur prix Discogs » (toucher = choisir cette édition) */
function drawBest(box: HTMLButtonElement, v: ClassedEdition, p: Price, choose: () => void) {
  box.textContent = ""; box.classList.add("on"); box.classList.remove("none");
  box.append(el("span", "kick", T("Meilleur prix · sur Discogs")), el("b", "", T("dès {0}", {0: eur(p.low!)})),
    el("span", "", T("{0} · {1} · {2} en vente sur Discogs", {0: CAT_NAME(v.cat), 1: editionLine(v), 2: p.n})),
    el("span", "pn", ""), el("span", "ship", T("+ frais de port selon le vendeur · Data provided by Discogs")));
  box.onclick = () => { choose(); box.closest(".view")?.querySelector(".selp")?.scrollIntoView({block: "center", behavior: "smooth"}); };
}

/* ---------- fiche d'une édition : pressage, communauté Discogs, prix, « Je l'ai » / « Wishlist » pour CETTE édition ---------- */
async function openEdition(al: Album, v: ClassedEdition, p0: Price | null, after: () => void) {
  const root = el("div", "sh-pad edsheet");
  root.append(el("div", "kick", T("{0} · édition Discogs", {0: CAT_NAME(v.cat)})), el("h2", "sh-h", (v.y ? v.y + " · " : "") + (v.c || T("Pays inconnu"))));
  root.appendChild(el("p", "ed-sub", [v.label, String(v.catno || "").split(",")[0].trim()].filter(Boolean).join(" · ")));
  const tags = el("div", "edtags"); root.appendChild(tags);
  const facts = el("div", "edfacts"); facts.appendChild(el("p", "muted", T("Je lis la fiche Discogs…"))); root.appendChild(facts);
  const pr = el("div", "edprice"); root.appendChild(pr);
  const acts = el("div", "edacts"); root.appendChild(acts);
  /* compte Discogs lié : envoyer cette édition dans sa collection ou sa wantlist Discogs */
  if (dgsLink()) {
    const dg = el("div", "eddgs");
    const send = (b: HTMLButtonElement, kind: "coll" | "want") => async () => {
      if (b.disabled) return; b.disabled = true;
      try {
        const r = await dgsAdd(kind, v.id);
        toast(kind === "want" ? T("Ajouté à ta wantlist Discogs") : r === "already" ? T("Déjà dans ta collection Discogs") : T("Ajouté à ta collection Discogs"));
        b.classList.add("on"); b.textContent = "✓ " + b.textContent!.replace(/^\+\s*/, "");
      } catch (e) { b.disabled = false; toast(T("Discogs ne répond pas pour l'instant. Réessaie dans un moment.")); }
    };
    const bc = btn("pill ghost", T("+ Ma collection Discogs")), bw = btn("pill ghost", T("+ Ma wantlist Discogs"));
    bc.onclick = send(bc, "coll"); bw.onclick = send(bw, "want");
    dg.append(bc, bw); root.appendChild(dg);
  }
  root.appendChild(link("srcbtn", T("Voir cette édition sur Discogs ↗"), "https://www.discogs.com/release/" + v.id));
  root.appendChild(withDgsLink(el("p", "attr"), T("Data provided by Discogs."), "https://www.discogs.com/release/" + v.id));
  const tagsOf = (list: string[]) => { tags.textContent = ""; list.forEach(x => tags.appendChild(el("span", "edtag", T(x)))); if (!list.length) tags.remove(); };
  tagsOf(v.jp ? [tk("Japon")] : []);
  const ed = (extra: string[] = []): VinylEdition => ({id: v.id, y: v.y, c: v.c, label: v.label, catno: v.catno, fmt: v.fmt, tags: extra});
  let curTags: string[] = [];
  const drawActs = () => {
    acts.textContent = "";
    const oe = editionOf(ownedEntry(al)), we = editionOf(wantedEntry(al));
    const isMine = oe?.id === v.id, isWant = we?.id === v.id;
    acts.append(
      btn("big cop" + (isMine ? " on" : ""), isMine ? T("✓ C'est mon édition") : T("Je l'ai — cette édition"), () => { if (isMine) return; setOwnedEdition(al, ed(curTags)); toast(T("Ton édition : {0}", {0: editionLine(v)})); drawActs(); after(); }),
      btn("big ghost" + (isWant ? " on" : ""), isWant ? T("✓ Édition recherchée") : T("Wishlist — cette édition"), () => { if (isWant) return; setWantedEdition(al, ed(curTags)); toast(T("Ajoutée à ta wishlist : {0}", {0: editionLine(v)})); drawActs(); after(); }));
  };
  drawActs();
  const showPrice = (p: Price) => {
    pr.textContent = "";
    const has = p.low != null && p.n > 0;
    pr.append(el("span", "kick", T("Prix Discogs")), el("b", "", has ? T("dès {0}", {0: eur(p.low!)}) : p.blocked ? T("Vente bloquée") : T("Aucune en vente")),
      el("span", "", has ? T("{0} en vente · + frais de port selon le vendeur", {0: p.n}) : T("Personne ne la vend en ce moment")));
  };
  if (p0) showPrice(p0);
  openSheet(root, {tall: true, closeButton: true});
  try {
    const r = await release(v.id, {catno: v.catno, label: v.label, t: v.t, y: v.y});
    if (!root.isConnected) return;
    curTags = r.tags; tagsOf(r.tags);
    facts.textContent = "";
    const fact = (k: string, val: string) => { const d = el("div", "edfact"); d.append(el("span", "", k), el("b", "", val)); facts.appendChild(d); };
    if (r.formats.length) fact(T("Format"), r.formats.join(" + "));
    if (r.labels.length) fact(T("Label"), r.labels.join(", ") + (r.catnos.length ? " · " + r.catnos.join(", ") : ""));
    fact(T("Communauté"), T("{0} l'ont · {1} la veulent", {0: fmtNum(r.have), 1: fmtNum(r.want)}));
    if (r.rating != null) fact(T("Note Discogs"), fmtNum(r.rating) + " / 5 · " + tn(r.votes, "{n} vote", "{n} votes"));
    if (r.barcodes.length) fact(T("Code-barres"), r.barcodes.slice(0, 2).join(", "));
  } catch (e) { facts.textContent = ""; facts.appendChild(el("p", "muted", T("Discogs ne répond pas pour l'instant (limite : 25 requêtes par minute)."))); }
  if (!p0) { try { const p = await price(v.id); if (root.isConnected) showPrice(p); } catch (e) { /* pas de prix */ } }
}

/* ---------- enseignes, filtrables Neuf / Occasion / Disquaire ---------- */
const KINDS: [ShopKind | null, string][] = [[null, tk("Toutes")], ["neuf", tk("Neuf")], ["occasion", tk("Occasion")], ["local", tk("Disquaire")]];
/** liste des enseignes ; set(édition, prix) la synchronise avec l'édition choisie :
 *  Discogs (seule enseigne dont on connaît prix et stock) passe en tête avec « Dispo ici » et ouvre les annonces de CETTE édition ;
 *  les autres disent honnêtement que leur prix et leur stock ne sont pas communiqués (on ne les marque pas « sans stock »). */
export interface RetailSync { set(v: Pick<ClassedEdition, "id" | "y" | "c" | "label" | "catno"> | null, p: Price | null, failed?: boolean): void }
function drawRetail(view: HTMLElement, term: string): RetailSync {
  const chips = el("div", "sc-decs rt-kinds"), tbl = el("div", "retail"); view.append(chips, tbl);
  let kind: ShopKind | null = null, ed: Pick<ClassedEdition, "id" | "y" | "c" | "label" | "catno"> | null = null, pr: Price | null = null, failed = false;
  const draw = () => {
    chips.textContent = "";
    KINDS.forEach(([k, name]) => chips.appendChild(btn("dchip" + (kind === k ? " on" : ""), T(name), () => { kind = k; draw(); })));
    tbl.textContent = "";
    /* Amazon seulement avec un identifiant Partenaires (money/config.ts) ; liens affiliés quand ils sont configurés, sinon inchangés */
    const tag = amazonTag(), list: [string, (t: string) => string][] = tag ? [...SHOPS.slice(0, -1), ["Amazon", (s: string) => amazonUrl(s, tag)], SHOPS[SHOPS.length - 1]] : SHOPS;
    list.filter(([n]) => !kind || SHOP_KIND[n] === kind).forEach(([n, f]) => {
      let href = shopAff(n, f(term)), sub = SHOP_SUB[n] ? T(SHOP_SUB[n]) : T("neuf · prix sur leur site"), cls = "rt", badge = "";
      if (n === "Discogs" && ed) {
        const has = !!pr && pr.low != null && pr.n > 0;
        if (has) { href = sellUrl(ed.id); cls += " here"; badge = T("Dispo ici"); sub = tn(pr!.n, "{n} exemplaire dès {0} (+ port) · édition {1}", "{n} exemplaires dès {0} (+ port) · édition {1}", {0: eur(pr!.low!), 1: editionLine(ed)}) + " · " + T("Data provided by Discogs"); }   // la ligne entière est un lien vers la page Discogs
        else if (pr) { href = "https://www.discogs.com/release/" + ed.id; cls += " none"; sub = T("Aucun exemplaire en vente pour l'édition {0}", {0: editionLine(ed)}); }
        else sub = failed ? T("prix indisponible pour l'instant · édition {0}", {0: editionLine(ed)}) : T("je regarde les annonces de l'édition {0}…", {0: editionLine(ed)});
      } else if (ed && n !== "Discogs") sub = SHOP_KIND[n] === "local" ? T("carte autour de toi · stock non communiqué") : T("prix et stock non communiqués · recherche chez eux");
      const r = link(cls, "", href); r.textContent = "";
      const nm = el("b", "", T(n)); if (badge) nm.appendChild(el("em", "rtbadge", badge));
      r.append(nm, el("span", "", sub), el("i", "", "↗")); tbl.appendChild(r);
    });
  };
  draw();
  return {set(v, p, f = false) { ed = v; pr = p; failed = f; draw(); }};
}
