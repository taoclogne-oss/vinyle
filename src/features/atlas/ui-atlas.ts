/* =====================================================================
   ÉCRAN ATLAS : la planète de nuit, les scènes signées, lieu × époque × genre.
   · Puces de décennie · curseur familier ↔ aventure · « Ailleurs » · avion (3 escales)
   · Viseur central : une scène dans l'anneau → encart + extrait discret
   ===================================================================== */
import "./atlas.css";
import {el, btn, svgBtn, ICON, phono, cover, openSheet, closeSheet, sheetIsOpen, toast} from "../../core/dom";
import * as CUR from "../discovery/curation";
import {createGlobe, type Globe} from "./globe";
import {resolveItem, albumTracks} from "../../services/data";
import {makeStream, farScene, flightRoute, flightLabel} from "../discovery/discover";
import {SET, saveSet, isSeen, markSeen, seenCount} from "../../core/store";
import {P, on as onPlayer} from "../platine/player";
import {photoUrl} from "../../data/photos";
import {albumSheet, typoSleeve, keepBtn} from "../../shared/ui-common";
import {NAV} from "../../app/nav";
import type {Album, Track} from "../../core/types";
import type {Scene, CurItem} from "../discovery/types";

const SCENES10 = CUR.SCENES10 as unknown as Scene[];
const SC = CUR.SC as unknown as Map<string, Scene>;
const DECADES = CUR.DECADES as number[];
const itemsFor = CUR.itemsFor as unknown as (sc: Scene, dec: number | null) => CurItem[];
const decLabel = CUR.decLabel as (d: number) => string;
const resolve = resolveItem as unknown as (it: CurItem, prio?: number) => Promise<Album | null>;
const tracksOf = albumTracks as unknown as (al: Album) => Promise<Track[]>;

/* ---------- textes (purs : testés) ---------- */
/** légende du curseur familier ↔ aventure */
export const advCaption = (a: number) => a < .25 ? "la sélection" : a < .55 ? "+ même scène" : a < .8 ? "+ artistes voisins" : "+ le reste du monde";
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
  const top = el("header", "a-top"); const brand = el("div", "brand"); brand.append(phono(), el("div", "kick", "Atlas · " + SCENES10.length + " scènes · lieu × époque")); top.appendChild(brand);
  wrap.appendChild(top);
  const decs = el("div", "a-decs"); wrap.appendChild(decs); drawDecs(decs);
  const ret = el("div", "reticle"); ret.innerHTML = '<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="24" fill="none" stroke="currentColor" stroke-width="1"/><circle cx="40" cy="40" r="31" fill="none" stroke="currentColor" stroke-width=".5" stroke-dasharray="1 5.2" opacity=".7"/><path d="M40 4v8M40 68v8M4 40h8M68 40h8" stroke="currentColor" stroke-width="1"/></svg>'; wrap.appendChild(ret);
  const aim = el("aside", "aimp"); wrap.appendChild(aim);
  const zc = el("div", "zctl"); zc.append(btn("glass", "+", () => G && G.zoomBy(1.7)), btn("glass", "−", () => G && G.zoomBy(1 / 1.7))); wrap.appendChild(zc);
  const fchip = el("div", "fchip"); wrap.appendChild(fchip);

  /* dock : Ailleurs · Avion · familier ↔ aventure */
  const dock = el("div", "a-dock");
  const row = el("div", "dock-row");
  const far = btn("dbtn", null, () => ailleurs()); far.innerHTML = ICON.far + "<span>Ailleurs</span>";
  const vol = btn("dbtn", null, () => flightSheet()); vol.innerHTML = ICON.plane + "<span>Avion</span>";
  row.append(far, vol); dock.appendChild(row);
  const sl = el("label", "advs"), lab = el("span", "advl"), rg = el("input"); rg.type = "range"; rg.min = "0"; rg.max = "1"; rg.step = ".05"; rg.value = String(SET.adv); rg.setAttribute("aria-label", "Familier ou aventure");
  const ends = el("div", "advends"); ends.append(el("span", "", "Familier"), lab, el("span", "", "Aventure"));
  const setLab = () => { const a = +rg.value; lab.textContent = advCaption(a); rg.style.setProperty("--v", (a * 100) + "%"); };
  rg.addEventListener("input", () => { SET.adv = +rg.value; saveSet(); setLab(); }); setLab();
  sl.append(ends, rg); dock.appendChild(sl); wrap.appendChild(dock);

  G = createGlobe(gh, SCENES10, {
    onPick: sc => openScene(sc.id),
    onPickMany: list => {
      const root = el("div", "sh-pad"); root.append(el("div", "kick", "Même ville"), el("h2", "sh-h", "Quelle scène ?"));
      list.forEach(sc => { const b = btn("scbtn wide", null, () => { closeSheet(); setTimeout(() => openScene(sc.id), 280); }); b.style.setProperty("--a", sc.acc); b.append(el("b", "", sc.nom), el("span", "", sc.lieu + " · " + sc.annees)); root.appendChild(b); });
      openSheet(root, {closeButton: true});
    },
    onAim: sc => aimAt(sc, aim, ret),
    onTouch: () => { stopPreview(); },
    onFocus: code => { fchip.textContent = ""; fchip.classList.toggle("on", !!code); if (code) { const x = svgBtn("", ICON.x, "Revenir au monde", () => G?.reset()); fchip.append(el("span", "", code), x); } }
  });
  G.setDim(sc => !!SET.dec && !itemsFor(sc, SET.dec).length);
  onPlayer("advance", (al: Album) => { if (al && al.sc && NAV.view() === "atlas") G?.focusScene(al.sc, {k: 2.6, dy: 120}); });
  onPlayer("state", (s: string) => { if (s === "playing") stopPreview(); });
}
function drawDecs(box: HTMLElement) {
  box.textContent = "";
  [null, ...DECADES].forEach(d => {
    const b = btn("dchip" + (SET.dec === d ? " on" : ""), d ? decLabel(d) : "Toutes", () => { SET.dec = d; saveSet(); drawDecs(box); G?.redraw(); });
    if (!scenesWith(d)) b.disabled = true; box.appendChild(b);
  });
}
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
  box.appendChild(btn("pill cop", "Ouvrir", () => openScene(sc.id))); box.classList.add("on");
  if (P.state === "playing" || sheetIsOpen()) return;
  const tok = AIM.tok;
  AIM.t = setTimeout(async () => {
    st.textContent = "♪ Je cherche un extrait…";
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
    if (!pv) { st.textContent = "Pas d'extrait pour l'instant"; return; }
    audP.src = pv.src; audP.currentTime = 0; const p = audP.play(); st.textContent = "♪ " + pv.txt;
    if (p) p.catch(() => { st.textContent = "Touche la carte pour activer le son"; });
  }, AIM_PREVIEW_MS);
}

/* ---------- une scène : histoire, époques, disques ---------- */
export function openScene(id: string, o: {dec?: number | null; banner?: HTMLElement | null} = {}) {
  const sc = SC.get(id); if (!sc) return; curScene = sc; stopPreview();
  if (G) G.focusScene(id, {k: 3, dy: Math.round(innerHeight * .27)});
  let dec = o.dec !== undefined ? o.dec : (SET.dec && itemsFor(sc, SET.dec).length ? SET.dec : null);
  const root = el("div", "scene"); root.style.setProperty("--a", sc.acc);
  const hero = el("div", "sc-hero"); const u = photoUrl(sc.photo, 900);
  if (u) { const im = new Image(); im.alt = ""; im.decoding = "async"; im.referrerPolicy = "no-referrer"; im.onload = () => hero.classList.add("ok"); im.onerror = () => im.remove(); im.src = u; hero.appendChild(im); }
  hero.appendChild(el("i", "tint"));
  const ht = el("div", "sc-ht"); ht.append(el("div", "kick", sc.lieu + " · " + sc.annees), el("h2", "", sc.nom)); hero.appendChild(ht); root.appendChild(hero);
  if (o.banner) root.appendChild(o.banner);
  const hist = el("div", "sc-hist"); sc.histoire.forEach(t => hist.appendChild(el("p", "", t))); root.appendChild(hist);
  root.appendChild(el("p", "curator", "Sélection PHØNO · albums de référence, puis tout le catalogue"));
  const acts = el("div", "sc-acts"), go = btn("big cop", null, () => sortir(sc, dec)); go.innerHTML = ICON.vinyl + "<span>Sortir un disque</span>";
  acts.append(go, btn("big ghost", "Remplir le bac", () => { closeSheet(); NAV.bac(sc.id, dec); })); root.appendChild(acts);
  const chips = el("div", "sc-decs"); root.appendChild(chips);
  const grid = el("div", "grid3") as HTMLDivElement & {__tok?: object}; root.appendChild(grid);
  const draw = () => {
    chips.textContent = "";
    [null, ...sc.decs].forEach(d => { const n = itemsFor(sc, d).length; chips.appendChild(btn("dchip" + (dec === d ? " on" : ""), (d ? decLabel(d) : "Toutes") + " · " + n, () => { dec = d; draw(); })); });
    grid.textContent = ""; const tok = {}; grid.__tok = tok;
    itemsFor(sc, dec).forEach(it => {
      const card = btn("acard", null); card.appendChild(typoSleeve(it, sc));
      const m = el("div", "am"); m.append(el("b", "", it.t), el("span", "", it.a + " · " + it.y)); card.appendChild(m);
      if (isSeen(it)) card.appendChild(el("i", "seen", "déjà proposé"));
      card.addEventListener("click", async () => {
        const al = await resolve(it, -6);
        if (!al) { toast("Pas encore trouvé en écoute · cherche-le en vinyle"); NAV.shop({a: it.a, t: it.t, year: it.y, y0: it.y}); closeSheet(); return; }
        albumSheet({...al, y0: it.y, year: it.y, sc: sc.id, cc2: sc.pays, why: "Sélection " + sc.nom}, {ctx: {kind: "scene", label: sc.nom}});
      });
      grid.appendChild(card);
      resolve(it, -1).then(al => { if (grid.__tok !== tok || !al || !al.cover) return; card.replaceChild(cover(al), card.firstChild!); });
    });
  };
  draw(); openSheet(root, {half: true, closeButton: true, onClose: () => { G?.setActive(null); }});
}
async function sortir(sc: Scene, dec: number | null) {
  const s = makeStream({sc: sc.id, dec});
  toast("Je fouille le bac " + sc.nom + "…");
  const [al] = await s.next(1);
  if (!al) { toast("Tu as tout vu dans cette époque. Change de décennie, ou active « revoir » dans Réglages."); return; }
  markSeen(al); closeSheet();
  NAV.play(al, {ctx: {kind: "scene", label: sc.nom + (dec ? " · " + decLabel(dec) : "")}});
}

/* ---------- « Ailleurs » : sauter loin ---------- */
async function ailleurs() {
  const from = curScene ? curScene.id : (P.al && P.al.sc) || null;
  const pick = farScene(from); if (!pick) { toast("Tout a déjà été proposé. Réglages → revoir les disques déjà proposés."); return; }
  toast("Cap sur " + pick.sc.lieu.split(" · ")[0] + "…"); closeSheet();
  const s = makeStream({sc: pick.sc.id, dec: pick.dec, adv: 0});
  const pr = s.next(1);
  G?.focusScene(pick.sc.id, {k: 3, ms: 1700, dy: Math.round(innerHeight * .27), done: async () => {
    const [al] = await pr;
    let banner: HTMLElement | null = null;
    if (al) {
      banner = el("div", "farban"); banner.appendChild(cover(al));
      const t = el("div"); t.append(el("div", "kick", "Ailleurs · " + pick.sc.lieu.split(" · ")[0] + " · " + (al.y0 || decLabel(pick.dec))), el("b", "", al.t), el("span", "", al.a)); banner.appendChild(t);
      const b = svgBtn("pp sm", ICON.play, "Sortir le disque", () => { markSeen(al); closeSheet(); NAV.play(al, {ctx: {kind: "far", label: "Ailleurs · " + pick.sc.nom}}); });
      banner.append(b, keepBtn(() => al, "rb"));
    }
    openScene(pick.sc.id, {dec: pick.dec, banner});
  }});
}

/* ---------- l'avion : Tokyo 1983 → Lagos 1975 → Paris 1998 ---------- */
async function flightSheet() {
  const root = el("div", "vol");
  root.append(el("div", "kick", "Embarquement"), el("h2", "sh-h", "Trois escales, trois époques"), el("p", "sh-sub", "L'avion choisit trois scènes éloignées et un disque à chaque escale. Tu écoutes, il vole."));
  const tk = el("div", "ticket"); tk.appendChild(el("p", "muted", "Préparation du vol…")); root.appendChild(tk);
  const go = btn("big cop", "Embarquer"); go.disabled = true; root.appendChild(go);
  root.appendChild(btn("big ghost", "Autre itinéraire", () => flightSheet()));
  openSheet(root, {closeButton: true});
  const from = curScene ? curScene.id : (P.al && P.al.sc) || null;
  const stops = await flightRoute(from);
  if (!tk.isConnected) return;
  tk.textContent = "";
  if (stops.length < 2) { tk.appendChild(el("p", "muted", "Pas assez de disques inédits pour un vol. Réglages → revoir les disques déjà proposés.")); return; }
  tk.appendChild(el("div", "route", "✈ " + flightLabel(stops)));
  stops.forEach((s, k) => {
    const r = el("div", "stop"); r.style.setProperty("--a", s.sc.acc);
    r.append(el("i", "", String(k + 1)), cover(s.al));
    const t = el("div"); t.append(el("span", "kick", s.sc.lieu.split(" · ")[0] + " · " + s.y + " · " + s.sc.nom), el("b", "", s.al.t), el("span", "", s.al.a)); r.appendChild(t); tk.appendChild(r);
  });
  go.disabled = false;
  go.onclick = () => {
    stops.forEach(s => markSeen(s.al)); closeSheet();
    const label = "Vol · " + flightLabel(stops);
    NAV.play(stops[0].al, {queue: stops.slice(1).map(s => s.al), ctx: {kind: "vol", label}});
    G?.focusScene(stops[0].sc.id, {k: 2.6});
  };
}
export const sceneOpen = (id: string) => openScene(id);
export const seenTotal = () => seenCount();
