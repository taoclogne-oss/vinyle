/* =====================================================================
   VISITE GUIDÉE (100 % facultative), sur la vraie interface :
   1) un élément est mis en lumière (le reste est voilé) avec une consigne « Touche … » ;
      tant qu'il n'a pas été touché, lui seul répond (le reste de l'écran est inerte) ;
   2) une fois touché pour de vrai, une courte bulle explique l'écran → « Suivant ».
   « Quitter le tuto » à chaque étape (ou Échap). Relançable dans Collection › Réglages.
   ===================================================================== */
import "./onboarding.css";
import {el, btn, closeSheet, toast} from "../../core/dom";
import {NAV} from "../../app/nav";
import {saveOnb} from "../../core/store";
import {t as T, tk, nb, onLang} from "../../i18n/i18n";

/** top : bulle en haut (l'élément occupe l'écran) ; infoTop : en haut une fois l'écran ouvert (pour ne pas cacher ce qu'elle décrit) */
export interface TourStep { id: string; target: string; tap: string; name?: string; title: string; text: string; top?: boolean; infoTop?: boolean }
const tab = (v: string) => `#tabs button[data-v="${v}"]`;
/** les étapes : la carte des genres, le bac, la platine, le comparateur de prix, les coups de cœur */
export const TOUR: TourStep[] = [
  {id: "atlas", target: "#v-atlas .gholder", tap: tk("Touche le globe"), title: tk("La carte des genres"), top: true,
    text: tk("Fais tourner le globe du doigt, pince pour zoomer. Chaque point est un genre, posé là où il est né : touche-le pour écouter ses disques. « Avion » t'emmène en trois escales.")},
  {id: "bac", target: tab("bac"), tap: tk("Touche « {0} »"), name: tk("Bac"), title: tk("Le bac à vinyles"),
    text: tk("Feuillette les disques du doigt, comme chez un disquaire. Touche une pochette pour la poser sur la platine.")},
  {id: "deck", target: tab("deck"), tap: tk("Touche « {0} »"), name: tk("Platine"), title: tk("La platine"), infoTop: true,
    text: tk("Extraits de 30 s, face A et face B. Le cœur garde un morceau, le marque-page met un disque de côté. « Écouter en entier » ouvre ton service de musique.")},
  {id: "shop", target: tab("shop"), tap: tk("Touche « {0} »"), name: tk("Shop"), title: tk("Le comparateur de prix"),
    text: tk("Les prix vinyle de Discogs en direct, le scanner de code-barres en magasin et ta wishlist avec alertes.")},
  {id: "coll", target: tab("coll"), tap: tk("Touche « {0} »"), name: tk("Collection"), title: tk("Tes coups de cœur"),
    text: tk("Ici : tes coups de cœur, tes disques mis de côté, ton passeport et tes réglages (langue, installation, visite guidée).")}];

/** gestes bloqués hors de l'élément mis en lumière, le temps de la consigne */
const BLOCK = ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "touchstart", "touchend"];
type How = "done" | "left";
let current: ((how: How | "replaced") => void) | null = null;
export const tourOn = () => !!current;
export function stopTour() { if (current) current("left"); }

export function startTour(onEnd?: (how: How) => void) {
  if (current) current("replaced");
  closeSheet();
  const layer = el("div", "tour"), ring = el("div", "tour-ring off"), card = el("div", "tour-card");
  card.setAttribute("role", "dialog"); card.setAttribute("aria-label", T("Visite guidée")); card.setAttribute("aria-live", "polite");
  layer.append(ring, card); document.body.appendChild(layer);
  let i = 0, phase: "tap" | "info" = "tap", target: HTMLElement | null = null, unhit: (() => void) | null = null;

  const guard = (e: Event) => {
    if (phase !== "tap") return;
    const n = e.target as Node | null;
    if (n && (card.contains(n) || (target && target.contains(n)))) return;
    if (e.cancelable) e.preventDefault();
    e.stopPropagation();
  };
  const place = () => {
    if (phase !== "tap" || !target) { ring.classList.add("off"); return; }
    const tg = target, r = tg.getBoundingClientRect(), pad = 3;
    /* un élément qui passe sous le mini-lecteur ou les onglets (le globe) : seule sa partie libre reste claire, le reste est voilé */
    let bottom = r.bottom;
    ["mini", "tabs"].forEach(id => { const n = document.getElementById(id); if (!n || n.hidden || n.contains(tg)) return; const top = n.getBoundingClientRect().top; if (top > r.top && top < bottom) bottom = top; });
    const x0 = Math.max(0, r.left - pad), y0 = Math.max(0, r.top - pad), x1 = Math.min(innerWidth, r.right + pad), y1 = Math.min(innerHeight, bottom + pad);
    ring.style.transform = `translate(${Math.round(x0)}px,${Math.round(y0)}px)`;
    ring.style.width = Math.round(x1 - x0) + "px"; ring.style.height = Math.round(y1 - y0) + "px";
    ring.classList.toggle("full", (x1 - x0) * (y1 - y0) > innerWidth * innerHeight * .3);   // le globe : ni cadre ni pulsation géante
    ring.classList.remove("off");
    card.style.setProperty("--ax", Math.round(r.left + r.width / 2 - card.getBoundingClientRect().left) + "px");   // flèche vers l'onglet
  };
  const kick = () => el("div", "kick", T("Visite guidée · {0}/{1}", {0: i + 1, 1: TOUR.length}));
  const quitB = () => btn("tour-quit", T("Quitter le tuto"), () => stop("left"));
  const draw = () => {
    const s = TOUR[i]; card.textContent = "";
    card.className = "tour-card " + phase + (s.top || (s.infoTop && phase === "info") ? " top" : "");
    if (phase === "tap") card.append(kick(), el("b", "tour-h", nb(s.name ? T(s.tap, {0: T(s.name)}) : T(s.tap))), quitB());
    else {
      const last = i === TOUR.length - 1;
      const nx = btn("pill cop", last ? T("Terminer") : T("Suivant"), () => { if (last) stop("done"); else step(i + 1); });
      const nav = el("div", "tour-nav"); nav.append(quitB(), nx);
      card.append(kick(), el("b", "tour-h", T(s.title)), el("p", "", nb(T(s.text))), nav);
      try { nx.focus({preventScroll: true}); } catch (e) { /* */ }
    }
    place();
  };
  /** l'élément a été touché pour de vrai : on explique */
  const hit = () => { if (phase !== "tap") return; phase = "info"; if (unhit) { unhit(); unhit = null; } draw(); };
  const step = (k: number) => {
    i = k; phase = "tap"; if (unhit) { unhit(); unhit = null; }
    closeSheet();
    const s = TOUR[i];
    if (s.id === "atlas" && NAV.view() !== "atlas") NAV.go("atlas");
    target = document.querySelector<HTMLElement>(s.target);
    if (!target || !target.isConnected) { phase = "info"; draw(); return; }   // élément absent : on explique directement
    const t = target, evs = s.id === "atlas" ? ["pointerup", "click"] : ["click"];
    evs.forEach(ev => t.addEventListener(ev, hit));
    unhit = () => evs.forEach(ev => t.removeEventListener(ev, hit));
    draw();
  };
  const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); stop("left"); } };
  const offLang = onLang(() => draw());
  BLOCK.forEach(ev => document.addEventListener(ev, guard, {capture: true, passive: false}));
  document.addEventListener("keydown", onKey, true);
  window.addEventListener("resize", place);
  const stop = (how: How | "replaced") => {
    if (current !== stop) return;
    current = null;
    if (unhit) unhit();
    BLOCK.forEach(ev => document.removeEventListener(ev, guard, {capture: true}));
    document.removeEventListener("keydown", onKey, true);
    window.removeEventListener("resize", place);
    offLang();
    layer.remove();
    if (how === "replaced") return;
    saveOnb({tour: how});
    toast(how === "done" ? T("Bonne écoute ! La visite se relance dans Collection › Réglages.") : T("Visite arrêtée : elle se relance dans Collection › Réglages."));
    if (onEnd) onEnd(how);
  };
  current = stop;
  step(0);
}
