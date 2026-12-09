/* =====================================================================
   ÉCRAN D'ACCUEIL (premier lancement, une seule fois) :
   1) la langue tout en haut, Tuneaway en trois lignes, « Commencer » ;
   2) sur un téléphone, dans le navigateur : « Installer Tuneaway ? » → tuto pas à pas, ou « Plus tard » ;
   3) puis une fiche non bloquante : « Faire la visite guidée » ou « Passer et explorer librement ».
   Compte en ligne (lot 4, si configuré) : « Créer un compte », « Se connecter » ou « Continuer sans compte »
   dès la première page ; une connexion qui retrouve une visite déjà vue ne la repropose pas.
   Mémoire : ph17:onboarding.
   ===================================================================== */
import "./onboarding.css";
import {el, btn, openSheet, closeSheet} from "../../core/dom";
import {ONB, saveOnb} from "../../core/store";
import {SCENES10} from "../discovery/curation";
import {WORLD} from "../../data/mondial";
import {t as T, nb, getLang, setLang} from "../../i18n/i18n";
import {langPicker} from "../../i18n/lang-picker";
import {canOfferInstall, installView} from "./install";
import {startTour} from "./tour";
import {accountReady, accountUser, settle} from "../account/account";
import {authForm} from "../account/ui-account";

/** l'accueil n'a encore jamais été passé sur cet appareil */
export const needsWelcome = () => !ONB.seen;

let layer: HTMLElement | null = null;
export const welcomeOpen = () => !!layer;

export function showWelcome(o: {onClose?: () => void} = {}) {
  if (layer) return;
  const w = el("div", "welcome"); w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.tabIndex = -1;
  /* dans #app, sous le toast (un message « hors ligne » du choix de langue reste visible) ; l'app dessous est mise hors d'atteinte */
  (document.getElementById("app") || document.body).appendChild(w); layer = w; document.body.classList.add("welcoming");
  const under = ["views", "mini", "tabs"].map(id => document.getElementById(id)).filter((n): n is HTMLElement => !!n);
  under.forEach(n => { n.inert = true; });
  let page: "hello" | "install" | "tuto" | "signup" | "login" = "hello", tutSeen = false;

  const head = (kick: string, title: string) => { const h = el("header", "vhead"), tt = el("div"); tt.append(el("div", "kick", kick), el("h1", "", title)); h.appendChild(tt); w.appendChild(h); };
  const foot = (...kids: HTMLElement[]) => { const f = el("div", "w-foot"); f.append(...kids); w.appendChild(f); };
  const later = () => { saveOnb({install: "later"}); finish(); };
  /* on quitte la première page : la langue affichée devient la tienne (ph17:lang), l'accueil est passé */
  const leave = () => { setLang(getLang(), {quiet: true}); saveOnb({seen: true, at: Date.now()}); };
  const next = () => { if (canOfferInstall()) { page = "install"; draw(); } else finish(); };

  const hello = () => {
    head(T("Bienvenue"), "Tuneaway");
    w.appendChild(el("div", "w-lab", T("Langue")));
    w.appendChild(langPicker(() => draw()));            // la langue d'abord : tout l'écran se traduit aussitôt
    const hero = el("div", "w-hero"), im = new Image(); im.src = "favicon.svg?v=10"; im.alt = ""; im.width = im.height = 84; im.decoding = "async";
    hero.append(im, el("p", "w-tag", T("La musique du monde, lieu par lieu, époque par époque, disque par disque.")));
    w.appendChild(hero);
    const ol = el("ol", "w-list");
    [T("Un globe : {0} scènes signées et {1} genres du monde entier.", {0: SCENES10.length, 1: WORLD.length}), T("Un bac à feuilleter et une platine : extraits de 30 s."), T("Un shop : les prix vinyle de Discogs, en direct.")]
      .forEach((s, k) => { const li = el("li"); li.append(el("i", "", String(k + 1).padStart(2, "0")), el("span", "", nb(s))); ol.appendChild(li); });
    w.appendChild(ol);
    if (accountReady()) foot(btn("big cop", T("Créer un compte"), () => { page = "signup"; draw(); }), btn("big ghost", T("Se connecter"), () => { page = "login"; draw(); }),
      btn("w-skip", T("Continuer sans compte"), () => { leave(); next(); }), el("p", "w-fine", nb(T("Sans compte : tout reste sur ce téléphone."))));
    else foot(btn("big cop", T("Commencer"), () => { leave(); next(); }), el("p", "w-fine", nb(T("Sans compte : tout reste sur ce téléphone."))));
  };
  /* créer un compte / se connecter : même formulaire que dans Réglages */
  const auth = (mode: "signup" | "login") => {
    head(T("Compte Tuneaway"), mode === "signup" ? T("Créer un compte") : T("Se connecter"));
    w.appendChild(el("p", "w-sub", nb(T("Tes réglages et une copie de ta collection te suivent sur tous tes appareils."))));
    const box = el("div", "w-acc");
    box.appendChild(authForm(mode, {onSwitch: m => { page = m; draw(); }, onDone: r => { tutSeen = r.tutorialSeen; leave(); next(); }}));
    w.appendChild(box);
    foot(btn("big ghost", T("Retour"), () => { page = "hello"; draw(); }));
  };
  const install = () => {
    head(T("Écran d'accueil"), T("Installer Tuneaway"));
    w.append(el("p", "w-q", nb(T("Tu veux installer Tuneaway sur ton écran d'accueil comme une vraie application ?"))),
      el("p", "w-sub", T("Plein écran, une icône à toi, et l'app s'ouvre d'un geste. Gratuit, sans App Store.")));
    foot(btn("big cop", T("Voir le tuto d'installation"), () => { saveOnb({install: "tuto"}); page = "tuto"; draw(); }), btn("big ghost", T("Plus tard"), later));
  };
  const tuto = () => {
    head(T("Écran d'accueil"), T("Installer Tuneaway"));
    w.appendChild(installView({onDone: () => finish()}));
    foot(btn("big cop", T("C'est fait"), () => finish()), btn("big ghost", T("Plus tard"), later));
  };
  function draw() {
    w.textContent = ""; w.setAttribute("aria-label", T("Bienvenue"));
    if (page === "hello") hello(); else if (page === "install") install(); else if (page === "tuto") tuto(); else auth(page);
    w.scrollTop = 0;
  }
  function finish() {
    if (layer !== w) return;
    layer = null; document.body.classList.remove("welcoming"); under.forEach(n => { n.inert = false; });
    w.classList.add("out"); setTimeout(() => w.remove(), 240);
    if (o.onClose) o.onClose();
    const tour = () => { if (!tutSeen) setTimeout(() => { if (!layer) offerTour(); }, 280); };
    /* compte : envoyer la copie, ou récupérer celle du compte (l'app se recharge), ou te demander ; puis la visite */
    if (accountUser()) void settle("auto").then(r => { if (r !== "reload") tour(); }); else tour();
  }
  draw();
  try { w.focus({preventScroll: true}); } catch (e) { /* */ }
}

/** fiche non bloquante : visite guidée ou exploration libre (deux choix au même niveau) */
export function offerTour() {
  let chose = false;
  const root = el("div", "sh-pad tour-offer");
  root.append(el("div", "kick", T("Visite guidée")), el("h2", "sh-h", nb(T("On fait le tour ?"))),
    el("p", "inst-lead", nb(T("Une minute pour découvrir les écrans, sur la vraie interface. Tu peux la quitter à tout moment."))));
  const two = el("div", "w-two");
  two.append(btn("big ghost", T("Faire la visite guidée"), () => { chose = true; closeSheet(); startTour(); }),
    btn("big ghost", T("Passer et explorer librement"), () => { chose = true; saveOnb({tour: "skipped"}); closeSheet(); }));
  root.appendChild(two);
  openSheet(root, {onClose: () => { if (!chose) saveOnb({tour: "skipped"}); }});
}
