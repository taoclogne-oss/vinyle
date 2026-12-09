/* =====================================================================
   ÉCRAN ATLAS : la planète de nuit, les scènes signées, lieu × époque × genre.
   · Puces de décennie · curseur familier ↔ aventure · « Ailleurs » · avion (3 escales)
   · Viseur central : une scène dans l'anneau → encart + extrait discret
   ===================================================================== */
import "./atlas.css";
import {el, btn, svgBtn, link, ICON, phono, cover, openSheet, closeSheet, sheetIsOpen, toast} from "../../core/dom";
import * as CUR from "../discovery/curation";
import {createGlobe, type Globe} from "./globe";
import {resolveItem, albumTracks, loadArtist} from "../../services/data";
import {WORLD, worldById, FAMILIES, familyOf, worldPhoto, activeIn, type WorldGenre} from "../../data/mondial";
import {COUNTRIES as COUNTRIES_JS} from "../../data/countries";
import {ukey} from "../../core/util";
import {makeStream, farScene, flightRoute, flightLabel, worldScene, inArtistEra, dist} from "../discovery/discover";
import {WORLD_LINKS} from "../../data/mondial-liens";
import {genreHistory, trimText} from "../../services/liner";
import {SET, saveSet, isSeen, markSeen, seenCount, markExplore, markFlight} from "../../core/store";
import {P, on as onPlayer} from "../platine/player";
import {photoUrl} from "../../data/photos";
import {albumSheet, typoSleeve, keepBtn} from "../../shared/ui-common";
import {NAV} from "../../app/nav";
import type {Album, Track} from "../../core/types";
import type {Scene, CurItem, Artist} from "../discovery/types";
import {t as T, tk, tn, lbl, countryName, langNote} from "../../i18n/i18n";

const SCENES10 = CUR.SCENES10 as unknown as Scene[];
const SC = CUR.SC as unknown as Map<string, Scene>;
const DECADES = CUR.DECADES as number[];
const itemsFor = CUR.itemsFor as unknown as (sc: Scene, dec: number | null) => CurItem[];
const decLabel = CUR.decLabel as (d: number) => string;
const resolve = resolveItem as unknown as (it: CurItem, prio?: number) => Promise<Album | null>;
const tracksOf = albumTracks as unknown as (al: Album) => Promise<Track[]>;
const artistAlbums = loadArtist as unknown as (a: Artist, prio?: number) => Promise<Album[]>;
const COUNTRY_NAME: Record<string, string> = Object.fromEntries((COUNTRIES_JS as unknown as {c: string; name: string}[]).map(c => [c.c, c.name]));
/** nom du pays dans la langue choisie, sinon le nom français */
const cn = (c: string) => countryName(c, COUNTRY_NAME[c] || c);

/* ---------- recherche (pure : testée) ---------- */
export interface SearchHit { kind: "scene" | "world"; id: string; nom: string; sub: string; acc: string; fam: string | null }
/** cherche un genre par son nom, sa ville, son pays, son ADN musical ou ses artistes fondateurs (sans accents ni majuscules) */
export function searchGenres(q: string, fam: string | null = null, max = 40): SearchHit[] {
  const k = ukey(q), hits: (SearchHit & {score: number})[] = [];
  const score = (name: string, extra: string[]) => { const n = ukey(name); if (!k) return 1; if (n.startsWith(k)) return 3; if (n.includes(k)) return 2; return extra.some(x => ukey(x).includes(k)) ? 1 : 0; };
  if (!fam) for (const sc of SCENES10) { const s = score(sc.nom, [sc.lieu, COUNTRY_NAME[sc.pays] || "", cn(sc.pays)]); if (s) hits.push({kind: "scene", id: sc.id, nom: sc.nom, sub: T("Scène signée · {0} · {1}", {0: sc.lieu.split(" · ")[0], 1: sc.annees.replace(/\s/g, "")}), acc: sc.acc, fam: null, score: s + 1}); }
  for (const g of WORLD) {
    if (fam && g.fam !== fam) continue;
    const s = score(g.nom, [g.ville, COUNTRY_NAME[g.pays] || "", cn(g.pays), ...g.adn, ...g.fondateurs]);
    if (s) hits.push({kind: "world", id: g.id, nom: g.nom, sub: where(g) + " · " + g.annees, acc: g.acc, fam: g.fam, score: s});
  }
  return hits.sort((a, b) => b.score - a.score || a.nom.localeCompare(b.nom, "fr")).slice(0, max).map(({score: _s, ...h}) => h);
}

/* ---------- textes (purs : testés) ---------- */
/** nombre de scènes qui ont des disques dans une décennie (null = toutes) */
export const scenesWith = (d: number | null) => d ? SCENES10.filter(s => itemsFor(s, d).length).length : SCENES10.length;

let G: Globe | null = null, curScene: Scene | null = null;
const SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
/* lecteur d'aperçu du viseur : séparé de la platine, jamais mélangé à elle */
const audP = new Audio(); audP.preload = "none"; (audP as HTMLAudioElement & {playsInline: boolean}).playsInline = true; audP.setAttribute("playsinline", "");
/* iOS : on « réveille » aussi le lecteur d'aperçu au premier geste */
document.addEventListener("pointerdown", () => { try { audP.src = SILENT; const p = audP.play(); if (p) p.then(() => audP.pause()).catch(() => {}); } catch (e) { /* */ } }, {once: true, capture: true});
export const atlasGlobe = () => G;

export function mountAtlas(view: HTMLElement) {
  view.textContent = "";
  const wrap = el("div", "atlas"); view.appendChild(wrap);
  const gh = el("div", "gholder"); wrap.appendChild(gh);
  const top = el("header", "a-top"); const brand = el("div", "brand"), bk = el("div", "kick"); brand.append(phono(), bk); top.appendChild(brand);
  wrap.appendChild(top);
  /* recherche de genre (+ filtre par famille) */
  const find = svgBtn("glass a-find", ICON.search, T("Chercher un genre"), () => searchSheet()); wrap.appendChild(find);
  const decs = el("div", "a-decs"); wrap.appendChild(decs); drawDecs(decs);
  /* viseur : un simple cercle fin (sans réticule ni croix) */
  const ret = el("div", "reticle"); ret.innerHTML = '<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="24" fill="none" stroke="currentColor" stroke-width="1"/></svg>'; wrap.appendChild(ret);
  const aim = el("aside", "aimp"); wrap.appendChild(aim);
  const zc = el("div", "zctl"); zc.append(btn("glass", "+", () => G && G.zoomBy(1.7)), btn("glass", "−", () => G && G.zoomBy(1 / 1.7))); wrap.appendChild(zc);
  const fchip = el("div", "fchip"); wrap.appendChild(fchip);

  /* dock : Ailleurs · Avion (le curseur familier ↔ aventure a été retiré : réglage fixe, voir ADV dans discover.ts) */
  const dock = el("div", "a-dock");
  const row = el("div", "dock-row");
  const far = btn("dbtn", null, () => ailleurs()); far.innerHTML = ICON.far + "<span>" + T("Ailleurs") + "</span>";
  const vol = btn("dbtn", null, () => flightSheet()); vol.innerHTML = ICON.plane + "<span>" + T("Avion") + "</span>";
  row.append(far, vol); dock.appendChild(row); wrap.appendChild(dock);
  /* textes, redits quand la langue change (le globe n'est pas touché) */
  relabel = () => {
    bk.textContent = T("Atlas · {0} scènes · {1} genres", {0: SCENES10.length, 1: WORLD.length});
    find.setAttribute("aria-label", T("Chercher un genre"));
    far.querySelector("span")!.textContent = T("Ailleurs"); vol.querySelector("span")!.textContent = T("Avion");
    drawDecs(decs); aim.classList.remove("on"); fchip.querySelector("button")?.setAttribute("aria-label", T("Revenir au monde"));
  };
  relabel();

  G = createGlobe(gh, SCENES10, {
    onPick: sc => openScene(sc.id),
    onPickMany: list => {
      const root = el("div", "sh-pad"); root.append(el("div", "kick", T("Même ville")), el("h2", "sh-h", T("Quelle scène ?")));
      list.forEach(sc => { const b = btn("scbtn wide", null, () => { closeSheet(); setTimeout(() => openScene(sc.id), 280); }); b.style.setProperty("--a", sc.acc); b.append(el("b", "", sc.nom), el("span", "", sc.lieu + " · " + sc.annees)); root.appendChild(b); });
      openSheet(root, {closeButton: true});
    },
    onAim: sc => aimAt(sc, aim, ret),
    onAimWorld: g => { if (g) aimAtWorld(g, aim, ret); },
    onPickWorld: g => openWorld(g.id),
    onTouch: () => { stopPreview(); },
    canIdle: () => !sheetIsOpen(),
    onFocus: code => { fchip.textContent = ""; fchip.classList.toggle("on", !!code); if (code) { const x = svgBtn("", ICON.x, T("Revenir au monde"), () => G?.reset()); fchip.append(el("span", "", code), x); } }
  }, WORLD);
  G.setDim(sc => !!SET.dec && !itemsFor(sc, SET.dec).length);
  applyWorldFilter();
  onPlayer("advance", (al: Album) => { if (al && al.sc && NAV.view() === "atlas") G?.focusScene(al.sc, {k: 2.6, dy: 120}); });
  onPlayer("state", (s: string) => { if (s === "playing") stopPreview(); });
}
let relabel: (() => void) | null = null;
/** langue changée : redit les textes de l'Atlas */
export const relabelAtlas = () => { if (relabel) relabel(); };
function drawDecs(box: HTMLElement) {
  box.textContent = "";
  [null, ...DECADES].forEach(d => {
    const b = btn("dchip" + (SET.dec === d ? " on" : ""), d ? decLabel(d) : T("Toutes"), () => { SET.dec = d; saveSet(); drawDecs(box); applyWorldFilter(); G?.redraw(); });
    if (!scenesWith(d)) b.disabled = true; box.appendChild(b);
  });
}
/** famille choisie (mémorisée dans les réglages ph17:set) : masque les genres des autres familles ; la décennie les estompe */
const famPick = () => (typeof SET.fam === "string" && familyOf(SET.fam) ? SET.fam : null) as string | null;
function applyWorldFilter() { const f = famPick(); G?.setWorldFilter(g => !!f && g.fam !== f, g => !activeIn(g, SET.dec)); }
export const startGlobe = () => G && G.start();
export const stopGlobe = () => { if (G) G.stop(); stopPreview(); };

/* ---------- viseur : encart + extrait discret ---------- */
/** délai avant l'extrait du viseur (on ne joue rien si le globe ne fait que passer) */
export const AIM_PREVIEW_MS = 900;
const AIM: {sc: Scene | null; t: ReturnType<typeof setTimeout> | undefined; tok: number} = {sc: null, t: undefined, tok: 0};
const prevMem = new Map<string, {src: string; txt: string}>();
function stopPreview() { clearTimeout(AIM.t); AIM.tok++; if (!audP.paused) audP.pause(); const s = document.querySelector(".aimp .astat"); if (s) s.textContent = ""; }
function aimAt(sc: Scene | null, box: HTMLElement, ret: HTMLElement) {
  AIM.sc = sc; stopPreview(); ret.classList.toggle("lock", !!sc);
  if (!sc) { box.classList.remove("on"); return; }
  box.textContent = ""; box.style.setProperty("--a", sc.acc);
  box.append(el("span", "kick", sc.lieu.split(" · ")[0] + " · " + sc.annees.replace(/\s/g, "")), el("b", "", sc.nom), el("p", "", sc.histoire[0]));
  const st = el("span", "astat"); box.appendChild(st);
  box.appendChild(btn("pill cop", T("Ouvrir"), () => openScene(sc.id))); box.classList.add("on");
  if (P.state === "playing" || sheetIsOpen()) return;
  const tok = AIM.tok;
  AIM.t = setTimeout(async () => {
    st.textContent = T("♪ Je cherche un extrait…");
    let pv = prevMem.get(sc.id);
    if (!pv) {
      const items = itemsFor(sc, SET.dec).slice().sort(() => Math.random() - .5).slice(0, 2);
      for (const it of items) {
        const al = await resolve(it, -4); if (!al) continue;
        try { const tr = await tracksOf(al); const t = tr.find(x => x.src); if (t) { pv = {src: t.src!, txt: al.a + " — " + t.t}; break; } } catch (e) { /* suivant */ }
      }
      if (pv) prevMem.set(sc.id, pv);
    }
    if (tok !== AIM.tok || AIM.sc !== sc || P.state === "playing" || NAV.view() !== "atlas" || sheetIsOpen()) return;
    if (!pv) { st.textContent = T("Pas d'extrait pour l'instant"); return; }
    audP.src = pv.src; audP.currentTime = 0; const p = audP.play(); st.textContent = "♪ " + pv.txt;
    if (p) p.catch(() => { st.textContent = T("Touche la carte pour activer le son"); });
  }, AIM_PREVIEW_MS);
}

/* ---------- viseur sur un genre mondial (au zoom) : encart + extrait d'un artiste VÉRIFIÉ (sinon pas d'extrait) ---------- */
function aimAtWorld(g: WorldGenre, box: HTMLElement, ret: HTMLElement) {
  AIM.sc = null; stopPreview(); ret.classList.add("lock");
  box.textContent = ""; box.style.setProperty("--a", g.acc);
  box.append(el("span", "kick", g.ville + " · " + g.annees), el("b", "", g.nom));
  if (g.origine) box.appendChild(el("p", "", g.origine));
  const st = el("span", "astat"); box.appendChild(st);
  box.appendChild(btn("pill cop", T("Ouvrir"), () => openWorld(g.id))); box.classList.add("on");
  const arts = worldScene(g.id)?.arts || [];
  if (P.state === "playing" || sheetIsOpen() || !arts.length) return;
  const tok = AIM.tok;
  AIM.t = setTimeout(async () => {
    st.textContent = T("♪ Je cherche un extrait…");
    let pv = prevMem.get("w:" + g.id);
    if (!pv) {
      for (const a of arts.slice(0, 2)) {
        let al: Album | undefined; try { al = (await worldAlbums(a))[0]; } catch (e) { al = undefined; } if (!al) continue;
        try { const tr = await tracksOf(al); const t = tr.find(x => x.src); if (t) { pv = {src: t.src!, txt: al.a + " — " + t.t}; break; } } catch (e) { /* suivant */ }
      }
      if (pv) prevMem.set("w:" + g.id, pv);
    }
    if (tok !== AIM.tok || P.state === "playing" || NAV.view() !== "atlas" || sheetIsOpen()) return;
    if (!pv) { st.textContent = T("Pas d'extrait pour l'instant"); return; }
    audP.src = pv.src; audP.currentTime = 0; const p = audP.play(); st.textContent = "♪ " + pv.txt;
    if (p) p.catch(() => { st.textContent = T("Touche la carte pour activer le son"); });
  }, AIM_PREVIEW_MS);
}

/* ---------- genres voisins (pur : testé) : les plus proches sur la carte, même famille d'abord ---------- */
export function worldNeighbours(g: WorldGenre, n = 6): WorldGenre[] {
  return WORLD.filter(x => x.id !== g.id)
    .map(x => ({x, d: dist(g.ll, x.ll) * (x.fam === g.fam ? 1 : 1.8)}))
    .sort((a, b) => a.d - b.d).slice(0, n).map(o => o.x);
}

/* ---------- fiche d'un genre mondial : la même pour les 394 genres ----------
   en-tête à la couleur du genre · famille + ADN · origine · présentation Wikipédia (citée) ·
   artistes VÉRIFIÉS + bac strict (s'il n'y en a aucun : rien, juste la fiche) · genres voisins */
/** « Ville · Pays », ou le pays seul quand la ville est le pays (genres ajoutés le 06/12) */
const where = (g: WorldGenre) => { const c = cn(g.pays); return g.ville && g.ville !== c ? g.ville + " · " + c : c; };
export function openWorld(id: string) {
  const g = worldById.get(id); if (!g) return; stopPreview();
  markExplore({g: g.id, c: g.pays});   // passeport : genre découvert, pays visité
  G?.focusWorld(id, {k: 3.6, dy: Math.round(innerHeight * .27)});
  const fam = familyOf(g.fam), wsc = worldScene(g.id), link = WORLD_LINKS.get(g.id);
  const root = el("div", "scene wgenre"); root.style.setProperty("--a", g.acc);
  const hero = el("div", "sc-hero"); const u = worldPhoto(g, 900);
  if (u) { const im = new Image(); im.alt = ""; im.decoding = "async"; im.referrerPolicy = "no-referrer"; im.onload = () => hero.classList.add("ok"); im.onerror = () => im.remove(); im.src = u; hero.appendChild(im); }
  hero.appendChild(el("i", "tint"));
  const ht = el("div", "sc-ht"); ht.append(el("div", "kick", where(g) + " · " + g.annees), el("h2", "", g.nom)); hero.appendChild(ht); root.appendChild(hero);
  const meta = el("div", "wg-meta");
  if (fam) { const f = el("span", "wg-fam", fam[1]); f.style.setProperty("--f", fam[2]); meta.appendChild(f); }
  g.adn.forEach(x => meta.appendChild(el("span", "wg-adn", x)));
  root.appendChild(meta);
  if (g.origine) { const hist = el("div", "sc-hist"); hist.appendChild(el("p", "", g.origine)); root.appendChild(hist); }   // genres ajoutés : l'article Wikipédia seulement
  /* présentation Wikipédia (page vérifiée à l'avance), citée avec son lien et sa licence */
  if (link && (link.fr || link.en)) {
    const wk = el("div", "wg-wiki"); wk.appendChild(el("p", "wg-wait", T("Wikipédia…"))); root.appendChild(wk);
    genreHistory(g.id, link.fr, link.en, link.qid).then(h => {
      wk.textContent = ""; if (!h) { wk.remove(); return; }
      if (!link.exact) wk.appendChild(el("div", "kick", T("Pour situer · {0}", {0: h.title})));
      wk.appendChild(el("p", "", trimText(h.text, 620)));
      const src = el("p", "wg-src"); src.append(T("Source : "), link_(h.url, T("Wikipédia") + langNote(h.lang) + " · " + h.title), T(" · texte sous licence "), link_("https://creativecommons.org/licenses/by-sa/4.0/deed.fr", "CC BY-SA 4.0"));
      wk.appendChild(src);
    }, () => wk.remove());
  }
  /* artistes vérifiés : seulement s'il y en a (sinon rien) */
  if (wsc && wsc.arts && wsc.arts.length) {
    root.appendChild(el("p", "curator", T("Atlas mondial") + " · " + tn(wsc.arts.length, "{n} artiste vérifié", "{n} artistes vérifiés")));
    const acts = el("div", "sc-acts"), go = btn("big cop", null, () => sortir(wsc, null)); go.innerHTML = ICON.vinyl + "<span>" + T("Sortir un disque") + "</span>";
    acts.append(go, btn("big ghost", T("Remplir le bac"), () => { closeSheet(); NAV.bac(wsc.id, null); })); root.appendChild(acts);
    const chips = el("div", "wg-arts"), grid = el("div", "wg-albums") as HTMLDivElement & {__tok?: object};
    const show = async (a: Artist, b: HTMLButtonElement) => {
      chips.querySelectorAll(".on").forEach(x => x.classList.remove("on")); b.classList.add("on");
      const tok = {}; grid.__tok = tok; grid.textContent = ""; grid.appendChild(el("p", "muted", "…"));
      let albums: Album[] = []; try { albums = (await worldAlbums(a)).slice(0, 9); } catch (e) { albums = []; }
      if (grid.__tok !== tok) return; grid.textContent = "";
      if (!albums.length) { grid.appendChild(el("p", "muted", T("Pas trouvé en écoute pour l'instant."))); return; }
      albums.forEach(al => {
        const card = btn("acard", null); card.appendChild(cover(al));
        const m = el("div", "am"); m.append(el("b", "", al.t), el("span", "", al.a + (al.year ? " · " + al.year : ""))); card.appendChild(m);
        card.addEventListener("click", () => albumSheet({...al, sc: wsc.id, cc2: g.pays, why: g.nom + " · " + a.n}, {ctx: {kind: "world", label: g.nom}}));
        grid.appendChild(card);
      });
    };
    wsc.arts.forEach((a, i) => { const b = btn("wg-art", a.n, () => show(a, b)) as HTMLButtonElement; chips.appendChild(b); if (i === 0) requestAnimationFrame(() => show(a, b)); });
    root.append(chips, grid);
  }
  /* genres voisins (jamais mélangés au bac) */
  const nb = worldNeighbours(g);
  if (nb.length) {
    root.appendChild(el("p", "curator", T("Genres voisins")));
    const row = el("div", "wg-near");
    nb.forEach(x => { const b = btn("wg-nb", null, () => { closeSheet(); setTimeout(() => openWorld(x.id), 280); }); b.style.setProperty("--a", x.acc); b.append(el("b", "", x.nom), el("span", "", x.ville + " · " + x.annees)); row.appendChild(b); });
    root.appendChild(row);
  }
  openSheet(root, {half: true, closeButton: true, onClose: () => { G?.setActive(null); }});
}
/** albums d'un artiste vérifié d'un genre mondial (par ses identifiants), dans son époque du genre */
async function worldAlbums(a: Artist): Promise<Album[]> {
  const list = await artistAlbums(a, -4);
  return list.filter(al => inArtistEra(al, a) && !COMP_T.test(al.t));
}
const COMP_T = /best of|greatest|collection|essential|anthology|hits|karaoke/i;
const link_ = (href: string, txt: string) => link("", txt, href);

/* ---------- recherche de genre + filtre par famille ---------- */
function searchSheet() {
  const root = el("div", "sh-pad gsearch");
  root.append(el("div", "kick", T("Atlas")), el("h2", "sh-h", T("Chercher un genre")));
  const inp = el("input", "gs-in"); inp.type = "search"; inp.placeholder = T("Genre, ville, pays, artiste…"); inp.enterKeyHint = "search"; inp.autocapitalize = "none"; inp.autocomplete = "off"; inp.spellcheck = false; inp.setAttribute("aria-label", T("Chercher un genre"));
  root.appendChild(inp);
  const fams = el("div", "sc-decs gs-fams"); root.appendChild(fams);
  const res = el("div", "gs-res"); root.appendChild(res);
  const drawFams = () => {
    fams.textContent = "";
    [null, ...FAMILIES.map(f => f[0])].forEach(id => {
      const f = id ? familyOf(id) : null, b = btn("dchip" + (famPick() === id ? " on" : ""), f ? f[1] : T("Toutes familles"), () => { SET.fam = id; saveSet(); applyWorldFilter(); drawFams(); draw(); });
      if (f) b.style.setProperty("--f", f[2]); fams.appendChild(b);
    });
  };
  const draw = () => {
    res.textContent = "";
    const hits = searchGenres(inp.value, famPick());
    if (!hits.length) { res.appendChild(el("p", "empty sm", T("Aucun genre trouvé."))); return; }
    hits.forEach(h => {
      const r = btn("gs-row", null); r.style.setProperty("--a", h.acc);
      r.append(el("i", h.kind === "scene" ? "gs-dot sig" : "gs-dot"), (() => { const d = el("div"); d.append(el("b", "", h.nom), el("span", "", h.sub)); return d; })());
      r.addEventListener("click", () => {
        closeSheet();
        if (h.kind === "scene") setTimeout(() => openScene(h.id), 280);
        else G?.focusWorld(h.id, {k: 3.6, dy: Math.round(innerHeight * .27), done: () => openWorld(h.id)});
      });
      res.appendChild(r);
    });
  };
  inp.addEventListener("input", draw);
  drawFams(); draw();
  openSheet(root, {tall: true, closeButton: true});
  setTimeout(() => inp.focus(), 350);
}

/* ---------- une scène : histoire, époques, disques ---------- */
export function openScene(id: string, o: {dec?: number | null; banner?: HTMLElement | null} = {}) {
  const sc = SC.get(id); if (!sc) return; curScene = sc; stopPreview();
  markExplore({sc: sc.id, c: sc.pays});
  if (G) G.focusScene(id, {k: 3, dy: Math.round(innerHeight * .27)});
  let dec = o.dec !== undefined ? o.dec : (SET.dec && itemsFor(sc, SET.dec).length ? SET.dec : null);
  const root = el("div", "scene"); root.style.setProperty("--a", sc.acc);
  const hero = el("div", "sc-hero"); const u = photoUrl(sc.photo, 900);
  if (u) { const im = new Image(); im.alt = ""; im.decoding = "async"; im.referrerPolicy = "no-referrer"; im.onload = () => hero.classList.add("ok"); im.onerror = () => im.remove(); im.src = u; hero.appendChild(im); }
  hero.appendChild(el("i", "tint"));
  const ht = el("div", "sc-ht"); ht.append(el("div", "kick", sc.lieu + " · " + sc.annees), el("h2", "", sc.nom)); hero.appendChild(ht); root.appendChild(hero);
  if (o.banner) root.appendChild(o.banner);
  const hist = el("div", "sc-hist"); sc.histoire.forEach(t => hist.appendChild(el("p", "", t))); root.appendChild(hist);
  root.appendChild(el("p", "curator", T("Sélection Tuneaway · albums de référence, puis tout le catalogue")));
  const acts = el("div", "sc-acts"), go = btn("big cop", null, () => sortir(sc, dec)); go.innerHTML = ICON.vinyl + "<span>" + T("Sortir un disque") + "</span>";
  acts.append(go, btn("big ghost", T("Remplir le bac"), () => { closeSheet(); NAV.bac(sc.id, dec); })); root.appendChild(acts);
  const chips = el("div", "sc-decs"); root.appendChild(chips);
  const grid = el("div", "grid3") as HTMLDivElement & {__tok?: object}; root.appendChild(grid);
  const draw = () => {
    chips.textContent = "";
    [null, ...sc.decs].forEach(d => { const n = itemsFor(sc, d).length; chips.appendChild(btn("dchip" + (dec === d ? " on" : ""), (d ? decLabel(d) : T("Toutes")) + " · " + n, () => { dec = d; draw(); })); });
    grid.textContent = ""; const tok = {}; grid.__tok = tok;
    itemsFor(sc, dec).forEach(it => {
      const card = btn("acard", null); card.appendChild(typoSleeve(it, sc));
      const m = el("div", "am"); m.append(el("b", "", it.t), el("span", "", it.a + " · " + it.y)); card.appendChild(m);
      if (isSeen(it)) card.appendChild(el("i", "seen", T("déjà proposé")));
      card.addEventListener("click", async () => {
        const al = await resolve(it, -6);
        if (!al) { toast(T("Pas encore trouvé en écoute · cherche-le en vinyle")); NAV.shop({a: it.a, t: it.t, year: it.y, y0: it.y}); closeSheet(); return; }
        albumSheet({...al, y0: it.y, year: it.y, sc: sc.id, cc2: sc.pays, why: T("Sélection {0}", {0: sc.nom})}, {ctx: {kind: "scene", label: sc.nom}});
      });
      grid.appendChild(card);
      resolve(it, -1).then(al => { if (grid.__tok !== tok || !al || !al.cover) return; card.replaceChild(cover(al), card.firstChild!); });
    });
  };
  draw(); openSheet(root, {half: true, closeButton: true, onClose: () => { G?.setActive(null); }});
}
async function sortir(sc: Scene, dec: number | null) {
  const s = makeStream({sc: sc.id, dec, strict: !!sc.world});   // genre mondial : strict, jamais de voisins
  toast(T("Je fouille le bac {0}…", {0: sc.nom}));
  const [al] = await s.next(1);
  if (!al) { toast(T("Tu as tout vu dans cette époque. Change de décennie, ou active « revoir » dans Réglages.")); return; }
  markSeen(al); closeSheet();
  NAV.play(al, {ctx: {kind: "scene", label: sc.nom + (dec ? " · " + decLabel(dec) : "")}});
}

/* ---------- « Ailleurs » : sauter loin ---------- */
async function ailleurs() {
  const from = curScene ? curScene.id : (P.al && P.al.sc) || null;
  const pick = farScene(from); if (!pick) { toast(T("Tout a déjà été proposé. Réglages → revoir les disques déjà proposés.")); return; }
  toast(T("Cap sur {0}…", {0: pick.sc.lieu.split(" · ")[0]})); closeSheet();
  const s = makeStream({sc: pick.sc.id, dec: pick.dec, adv: 0});
  const pr = s.next(1);
  G?.focusScene(pick.sc.id, {k: 3, ms: 1700, dy: Math.round(innerHeight * .27), done: async () => {
    const [al] = await pr;
    let banner: HTMLElement | null = null;
    if (al) {
      banner = el("div", "farban"); banner.appendChild(cover(al));
      const t = el("div"); t.append(el("div", "kick", T("Ailleurs · {0} · {1}", {0: pick.sc.lieu.split(" · ")[0], 1: (al.y0 || decLabel(pick.dec))})), el("b", "", al.t), el("span", "", al.a)); banner.appendChild(t);
      const b = svgBtn("pp sm", ICON.play, T("Sortir le disque"), () => { markSeen(al); closeSheet(); NAV.play(al, {ctx: {kind: "far", ...lbl(tk("Ailleurs · {0}"), {0: pick.sc.nom})}}); });
      banner.append(b, keepBtn(() => al, "rb"));
    }
    openScene(pick.sc.id, {dec: pick.dec, banner});
  }});
}

/* ---------- l'avion : Tokyo 1983 → Lagos 1975 → Paris 1998 ---------- */
async function flightSheet() {
  const root = el("div", "vol");
  root.append(el("div", "kick", T("Embarquement")), el("h2", "sh-h", T("Trois escales, trois époques")), el("p", "sh-sub", T("L'avion choisit trois scènes éloignées et un disque à chaque escale. Tu écoutes, il vole.")));
  const tk = el("div", "ticket"); tk.appendChild(el("p", "muted", T("Préparation du vol…"))); root.appendChild(tk);
  const go = btn("big cop", T("Embarquer")); go.disabled = true; root.appendChild(go);
  root.appendChild(btn("big ghost", T("Autre itinéraire"), () => flightSheet()));
  openSheet(root, {closeButton: true});
  const from = curScene ? curScene.id : (P.al && P.al.sc) || null;
  const stops = await flightRoute(from);
  if (!tk.isConnected) return;
  tk.textContent = "";
  if (stops.length < 2) { tk.appendChild(el("p", "muted", T("Pas assez de disques inédits pour un vol. Réglages → revoir les disques déjà proposés."))); return; }
  tk.appendChild(el("div", "route", "✈ " + flightLabel(stops)));
  stops.forEach((s, k) => {
    const r = el("div", "stop"); r.style.setProperty("--a", s.sc.acc);
    r.append(el("i", "", String(k + 1)), cover(s.al));
    const t = el("div"); t.append(el("span", "kick", s.sc.lieu.split(" · ")[0] + " · " + s.y + " · " + s.sc.nom), el("b", "", s.al.t), el("span", "", s.al.a)); r.appendChild(t); tk.appendChild(r);
  });
  go.disabled = false;
  go.onclick = () => {
    stops.forEach(s => markSeen(s.al)); markFlight(stops.length); closeSheet();
    const label = T("Vol · {0}", {0: flightLabel(stops)});
    NAV.play(stops[0].al, {queue: stops.slice(1).map(s => s.al), ctx: {kind: "vol", label}});
    G?.focusScene(stops[0].sc.id, {k: 2.6});
  };
}
export const sceneOpen = (id: string) => openScene(id);
export const seenTotal = () => seenCount();
