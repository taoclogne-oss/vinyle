/* =====================================================================
   « ÉCOUTER EN ENTIER » : ouvrir le morceau en cours sur une plateforme (Deezer, Spotify, Apple Music, YouTube Music).
   · Simple lien sortant : rien n'est envoyé tant qu'on ne touche pas une plateforme (aucune API, aucun pistage).
   · Lien direct quand on le connaît (piste Deezer ou Apple), sinon la recherche « artiste + titre ».
   · L'extrait de Tuneaway se met en pause avant d'ouvrir la plateforme (jamais deux sons en même temps).
   ===================================================================== */
import {appleAff} from "../money/money";
import {el, openSheet, closeSheet} from "../../core/dom";
import {t as T, nb} from "../../i18n/i18n";

export type Platform = "deezer" | "spotify" | "apple" | "ytmusic";
/** ce qu'on sait du morceau : artiste, titre, et son lien direct s'il existe */
export interface ListenTarget { a: string; t: string; url?: string | null }

const DEEZER = /^https:\/\/(www\.)?deezer\.com\//, APPLE = /^https:\/\/(music|itunes)\.apple\.com\//;

/** lien à ouvrir pour une plateforme (pur : testé dans tests/listen.test.ts) */
export function listenUrl(p: Platform, x: ListenTarget): string {
  const q = encodeURIComponent(`${x.a} ${x.t}`.replace(/\s+/g, " ").trim());
  const u = x.url || "";
  switch (p) {
    case "deezer": return DEEZER.test(u) ? u : `https://www.deezer.com/search/${q}`;
    case "spotify": return `https://open.spotify.com/search/${q}`;
    case "apple": return appleAff(APPLE.test(u) ? u : `https://music.apple.com/fr/search?term=${q}`);   // affiliation : éteinte tant que le jeton est vide
    case "ytmusic": return `https://music.youtube.com/search?q=${q}`;
  }
}

/** adresse qui ouvre DIRECTEMENT l'appli de la plateforme (pur, testé) ; null = pas d'adresse d'appli sûre → lien web.
    Pourquoi : dans Tuneaway installé sur l'iPhone, un lien web ouvre d'abord une page Safari par-dessus l'app ;
    elle passe la main à l'appli de streaming et reste vide (écran blanc au retour). */
export function appUrl(p: Platform, web: string): string | null {
  switch (p) {
    case "deezer": return DEEZER.test(web) ? web.replace(DEEZER, "deezer://www.deezer.com/") : null;
    case "spotify": { const m = /^https:\/\/open\.spotify\.com\/search\/(.+)$/.exec(web); return m ? `spotify:search:${m[1]}` : null; }
    case "apple": return APPLE.test(web) ? web.replace(/^https:\/\//, "music://") : null;
    case "ytmusic": return null;   // pas d'adresse d'appli documentée : lien web
  }
}

/** Tuneaway ouvert depuis l'écran d'accueil d'un iPhone / iPad (là où le lien web laisse une page blanche) */
export function installedOnIos(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1);
  let standalone = (navigator as Navigator & {standalone?: boolean}).standalone === true;
  try { if (typeof matchMedia === "function" && matchMedia("(display-mode: standalone)").matches) standalone = true; } catch (e) { /* */ }
  return ios && standalone;
}

/** ouvre l'appli ; si Tuneaway est encore à l'écran 1,8 s après (appli absente), on propose le site web (au doigt) */
function openInApp(app: string, web: string, name: string) {
  let left = false;
  const away = () => { if (document.visibilityState === "hidden") left = true; };
  const blur = () => { left = true; };
  document.addEventListener("visibilitychange", away); window.addEventListener("pagehide", blur); window.addEventListener("blur", blur);
  try { location.href = app; } catch (e) { /* adresse refusée : on propose le site */ }
  setTimeout(() => {
    document.removeEventListener("visibilitychange", away); window.removeEventListener("pagehide", blur); window.removeEventListener("blur", blur);
    if (left || document.visibilityState === "hidden") return;
    const box = el("div", "lfall");
    box.append(el("p", "", nb(T("L'appli {0} ne s'ouvre pas ?", {0: name}))));
    const go = el("a", "big cop lfall-go", T("Ouvrir sur le web")); go.href = web; go.target = "_blank"; go.rel = "noopener noreferrer";
    go.addEventListener("click", () => closeSheet());
    box.append(go);
    openSheet(box);
  }, 1800);
}

/* logos simplifiés au trait (monochromes, dans la DA) */
const G = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const PLATFORMS: [Platform, string, string][] = [
  ["deezer", "Deezer", G('<path d="M4 19v-3M8.5 19v-6M13 19v-9M17.5 19v-5M21 19v-2"/>')],
  ["spotify", "Spotify", G('<circle cx="12" cy="12" r="9"/><path d="M7 9.6c3.6-1 7.6-.7 10.6 1.1M7.6 12.9c3-.8 6-.5 8.5.9M8.2 16c2.3-.6 4.5-.4 6.4.6"/>')],
  ["apple", "Apple Music", G('<path d="M9.5 17.5V6.2l10-2v11.2"/><circle cx="7" cy="17.5" r="2.5"/><circle cx="17" cy="15.4" r="2.5"/>')],
  ["ytmusic", "YouTube Music", G('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path class="f" d="M10.6 9.7v4.6l3.8-2.3z"/>')]
];
export const ICON_LISTEN = G('<path d="M4 15.5V12a8 8 0 0 1 16 0v3.5"/><path d="M4 14.5h3.2V20H5a1 1 0 0 1-1-1zM20 14.5h-3.2V20H19a1 1 0 0 0 1-1z"/>');

/* ---------- menu ancré au bouton ---------- */
let cur: {pop: HTMLElement; anchor: HTMLElement; off: () => void} | null = null;
export const listenIsOpen = () => !!cur;
export function closeListen(focusBack = false) {
  if (!cur) return;
  const {pop, anchor, off} = cur; cur = null; off();
  anchor.setAttribute("aria-expanded", "false");
  pop.classList.remove("on"); pop.classList.add("out");
  setTimeout(() => pop.remove(), 160);
  if (focusBack) anchor.focus();
}
/** ouvre le choix des plateformes sous le bouton (au-dessus s'il n'y a pas la place) ; before() = mettre l'extrait en pause */
export function openListen(anchor: HTMLElement, x: ListenTarget, before?: () => void) {
  if (cur) { const same = cur.anchor === anchor; closeListen(); if (same) return; }
  const pop = el("div", "lpop"); pop.setAttribute("role", "menu"); pop.id = "lpop";
  pop.appendChild(el("div", "kick", T("Écouter en entier sur")));
  PLATFORMS.forEach(([id, name, icon]) => {
    const a = el("a", "lrow"); a.href = listenUrl(id, x); a.target = "_blank"; a.rel = "noopener noreferrer"; a.setAttribute("role", "menuitem"); a.dataset.p = id;
    a.innerHTML = icon; a.append(el("span", "", name), el("i", "", "↗"));
    a.addEventListener("click", e => {
      e.preventDefault();
      try { if (before) before(); } catch (err) { /* la pause ne doit jamais bloquer l'ouverture */ }
      const app = installedOnIos() ? appUrl(id, a.href) : null;
      closeListen();
      if (app) openInApp(app, a.href, name);
      else window.open(a.href, "_blank", "noopener,noreferrer");
    });
    pop.appendChild(a);
  });
  document.body.appendChild(pop);
  /* position : sous le bouton, gardé dans l'écran ; l'animation part du bouton */
  const r = anchor.getBoundingClientRect(), vw = window.innerWidth || 390, vh = window.innerHeight || 800;
  const w = Math.min(248, vw - 24), h = pop.offsetHeight || 236;
  const left = Math.max(12, Math.min(r.left, vw - w - 12)), below = r.bottom + 8 + h < vh - 12;
  pop.style.width = w + "px"; pop.style.left = left + "px";
  pop.style.top = (below ? r.bottom + 8 : Math.max(12, r.top - 8 - h)) + "px";
  pop.style.setProperty("--o", `${Math.round(r.left + r.width / 2 - left)}px ${below ? "0" : "100%"}`);
  anchor.setAttribute("aria-expanded", "true"); anchor.setAttribute("aria-controls", "lpop");
  /* fermeture : toucher ailleurs, Échap, ou défilement de l'écran */
  const onDown = (e: Event) => { const t = e.target as Node; if (!pop.contains(t) && !anchor.contains(t)) closeListen(); };
  const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); closeListen(true); } };
  const onScroll = () => closeListen();
  document.addEventListener("pointerdown", onDown, true); document.addEventListener("keydown", onKey);
  window.addEventListener("scroll", onScroll, true);
  cur = {pop, anchor, off: () => { document.removeEventListener("pointerdown", onDown, true); document.removeEventListener("keydown", onKey); window.removeEventListener("scroll", onScroll, true); }};
  requestAnimationFrame(() => { if (cur && cur.pop === pop) pop.classList.add("on"); });
  (pop.querySelector("a") as HTMLElement | null)?.focus({preventScroll: true});
}
