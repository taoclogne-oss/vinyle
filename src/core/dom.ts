/* Petits outils d'interface partagés : éléments, icônes, logo, pochettes, feuille, toast. */
import {hashStr} from "./util";
import type {Album} from "./types";
import {t as T, fmtEur} from "../i18n/i18n";

export const $ = (id: string) => document.getElementById(id)!;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string | null, txt?: string | null): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e;
}
export const btn = (cls: string | null, txt: string | null, fn?: (e: MouseEvent) => void) => { const b = el("button", cls, txt); b.type = "button"; if (fn) b.addEventListener("click", fn); return b; };
export const svgBtn = (cls: string, icon: string, label: string | null, fn?: (e: MouseEvent) => void) => { const b = btn(cls, null, fn); b.innerHTML = icon; if (label) b.setAttribute("aria-label", label); return b; };
/** adresse web sûre pour un lien (https/http seulement) : jamais « javascript: » ni « data: », même venue d'une sauvegarde importée */
export const safeHref = (href: unknown): string | null => typeof href === "string" && /^https?:\/\/[^\s"'<>\\]+$/i.test(href) ? href : null;
export const link = (cls: string, txt: string, href: string) => { const a = el("a", cls, txt), h = safeHref(href); if (h) a.href = h; a.target = "_blank"; a.rel = "noopener"; return a; };

export const ICON = {
  play: '<svg viewBox="0 0 24 24"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4.4" height="14" rx="1.2"/><rect x="13.6" y="5" width="4.4" height="14" rx="1.2"/></svg>',
  prev: '<svg viewBox="0 0 24 24"><path d="M6 5v14M19 5.5v13L9 12z"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M18 5v14M5 5.5v13L15 12z"/></svg>',
  left: '<svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg>',
  right: '<svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="m5 9 7 7 7-7"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="m5 15 7-7 7 7"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  keep: '<svg viewBox="0 0 24 24"><path d="M6.5 3.5h11v17L12 16.6l-5.5 3.9z"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 20.3s-7.8-4.7-7.8-10.4A4.4 4.4 0 0 1 12 7.2a4.4 4.4 0 0 1 7.8 2.7c0 5.7-7.8 10.4-7.8 10.4z"/></svg>',
  bag: '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v8h14v-8"/></svg>',
  ext: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/></svg>',
  vinyl: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.2"/></svg>',
  far: '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0"/><path d="M12 3c-2.6 3.2-2.6 14.8 0 18M3.5 12h17"/><path d="m15.5 8.5 4-4M16 4.5h3.5V8"/></svg>',
  plane: '<svg viewBox="0 0 24 24"><path d="M10.5 21l1.5-1 1.5 1v-2.2l-1-.8V13l7.5 3v-2l-7.5-5V4.5a1 1 0 0 0-2 0V9L3 14v2l7.5-3v5l-1 .8z"/></svg>',
  notes: '<svg viewBox="0 0 24 24"><path d="M6 3.5h9l3 3v14H6z"/><path d="M9 10h6M9 13.5h6M9 17h4"/></svg>',
  flip: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5"/><path d="M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5"/><path d="M4 20v-4.5h4.5"/></svg>',
  crate: '<svg viewBox="0 0 24 24"><path d="M3 9h18v11H3zM3 9l2.5-5h13L21 9"/><path d="M7 9v4M10.5 9v6M14 9v4M17.5 9v5"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 5 5"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.2M12 7.8v.4"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="m12 4 2.4 5 5.4.6-4 3.8 1.1 5.4L12 16.1l-4.9 2.7 1.1-5.4-4-3.8 5.4-.6z"/></svg>',
  globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.8 5.2 3.8 8.5s-1.2 6.1-3.8 8.5c-2.6-2.4-3.8-5.2-3.8-8.5S9.4 5.9 12 3.5z"/></svg>',
  more: '<svg viewBox="0 0 24 24"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/></svg>'
};

/* ---------- explication discrète : une ligne + « i » ; un appui déplie le texte complet (rien n'est caché pour de bon) ---------- */
export function infoNote(short: string, full: string) {
  const box = el("div", "note");
  const b = btn("note-b", null) as HTMLButtonElement; b.setAttribute("aria-expanded", "false");
  b.innerHTML = ICON.info; b.append(el("span", "", short), el("i", "", "▾"));
  const more = el("p", "note-more", full); more.hidden = true;
  b.addEventListener("click", () => { const open = more.hidden !== false; more.hidden = !open; b.setAttribute("aria-expanded", String(open)); box.classList.toggle("open", open); });
  box.append(b, more);
  return box;
}

/* ---------- état vide : le même modèle partout (icône au trait, titre, phrase, un bouton) ---------- */
export function emptyState(o: {icon?: string; title?: string; text: string; action?: HTMLElement | null; cls?: string}) {
  const e = el("div", "es" + (o.cls ? " " + o.cls : ""));
  if (o.icon) e.innerHTML = o.icon;
  if (o.title) e.appendChild(el("b", "", o.title));
  e.appendChild(el("p", "", o.text));
  if (o.action) e.appendChild(o.action);
  return e;
}

/* ---------- LOGO Tuneaway : l'icône de l'app (la pochette « Nuit à Tokyo », version sans texte pour la petite taille)
   + le mot Tuneaway dans la typo des titres de l'app. Même logo que l'écran d'accueil du téléphone. ---------- */
export function phono(cls?: string) {
  const s = el("span", "phono" + (cls ? " " + cls : "")); s.setAttribute("role", "img"); s.setAttribute("aria-label", "Tuneaway");
  const im = new Image(); im.src = "favicon.svg?v=10"; im.alt = ""; im.width = im.height = 30; im.decoding = "async"; im.draggable = false;
  s.append(im, el("b", "", "Tuneaway"));
  return s;
}

/* ---------- toast ---------- */
let tt: ReturnType<typeof setTimeout> | undefined;
export function toast(msg: string) { const e = document.getElementById("toast"); if (!e) return; e.textContent = msg; e.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => e.classList.remove("on"), 2800); }

/* ---------- pochettes ---------- */
const PAIRS = [["#c8553d", "#f2b36b"], ["#2f6f73", "#9fd6c4"], ["#6a4c93", "#f28fad"], ["#1d3557", "#a8c7e7"], ["#b8860b", "#f6e27a"], ["#3b6e3b", "#d4e79e"], ["#0f4c5c", "#e36414"], ["#9a031e", "#fb8b24"], ["#5f0f40", "#e9b44c"], ["#264653", "#e9c46a"]];
type CoverLike = Pick<Album, "a" | "t"> & {cover?: string | null};
export function artFallback(d: HTMLElement, al: CoverLike) {
  const [c1, c2] = PAIRS[hashStr(String(al.a) + al.t) % PAIRS.length];
  d.classList.add("fb"); d.style.background = `linear-gradient(135deg,${c1},${c2})`;
  const t = el("em"); t.append(el("b", "", al.t || ""), el("span", "", al.a || "")); d.appendChild(t);
}
export const bigCover = (u?: string | null) => u ? u.replace(/\/\d+x\d+bb\./, "/600x600bb.").replace("/250x250-", "/500x500-") : u;
export function cover(al: CoverLike | null | undefined, big?: boolean, cls?: string) {
  const d = el("div", "cov" + (cls ? " " + cls : ""));
  if (al && al.cover) {
    const im = new Image(); im.alt = ""; im.decoding = "async"; im.loading = "lazy"; im.referrerPolicy = "no-referrer";
    im.onerror = () => { im.remove(); artFallback(d, al); };
    im.src = (big ? bigCover(al.cover) : al.cover) || ""; d.appendChild(im);
  } else if (al) artFallback(d, al);
  return d;
}

/* ---------- feuille (panneau qui monte du bas) ---------- */
let sheetClose: (() => void) | null = null;
export function openSheet(node: Node, opts: {tall?: boolean; half?: boolean; onClose?: () => void; closeButton?: boolean; clear?: boolean} = {}) {
  const s = $("sheet"), inner = $("sheetin"); inner.textContent = "";
  const grab = el("div", "grab"); inner.append(grab, node);
  /* bouton « refermer » (chevron bas) en haut à droite : reste visible pendant le défilement ;
     le glissement vers le bas reste possible */
  if (opts.closeButton) {
    const x = svgBtn("sheet-x", ICON.down, T("Fermer"), () => closeSheet());
    x.addEventListener("pointerdown", e => e.stopPropagation());   // ne pas déclencher le glissement de la poignée
    grab.appendChild(x);
  }
  s.classList.toggle("tall", !!opts.tall && !opts.half); s.classList.toggle("half", !!opts.half); s.scrollTop = 0; s.classList.add("on"); s.setAttribute("aria-hidden", "false");
  s.onscroll = opts.half ? () => { if (s.scrollTop > 30 && s.classList.contains("half")) { s.classList.remove("half"); s.classList.add("tall"); } } : null;
  /* clear : pas de voile sombre (réglage à voir en direct derrière la fiche, ex. le pressage du disque) */
  const scrim = $("scrim"); scrim.classList.toggle("clear", !!opts.clear); scrim.classList.add("on"); sheetClose = opts.onClose || null;
  /* glisser vers le bas pour fermer : la fiche suit le doigt 1:1, le voile s'éclaircit au même rythme ;
     elle se ferme si on la descend assez, OU d'un coup rapide ; vers le haut, elle résiste (élastique) */
  let y0: number | null = null, dy = 0, t0 = 0, h = 1, pid = -1;
  const wide = () => typeof matchMedia === "function" && matchMedia("(min-width:700px)").matches;
  grab.onpointerdown = e => {
    if (y0 != null) return;                                       // un 2e doigt est ignoré
    y0 = e.clientY; dy = 0; t0 = e.timeStamp; pid = e.pointerId; h = s.getBoundingClientRect().height || innerHeight * .6 || 500;
    try { grab.setPointerCapture(e.pointerId); } catch (x) { /* */ }
    s.classList.add("drag"); scrim.classList.add("drag");
  };
  grab.onpointermove = e => {
    if (y0 == null || e.pointerId !== pid) return;
    dy = sheetDrag(e.clientY - y0, h);
    s.style.transform = wide() ? `translate(-50%,${dy}px)` : `translateY(${dy}px)`;
    scrim.style.opacity = String(Math.max(0, 1 - Math.max(0, dy) / h));
  };
  grab.onpointerup = grab.onpointercancel = e => {
    if (y0 == null || e.pointerId !== pid) return; y0 = null;
    s.classList.remove("drag"); scrim.classList.remove("drag"); scrim.style.opacity = ""; s.style.transform = "";
    if (e.type === "pointerup" && sheetDismiss(dy, e.timeStamp - t0, h)) closeSheet();
  };
}
/** déplacement de la fiche pour un glissement brut : 1:1 vers le bas, élastique vers le haut (de plus en plus dur) */
export function sheetDrag(raw: number, h: number) {
  if (raw >= 0) return raw;
  const o = -raw, c = .55; return -(o * h * c) / (h + c * o) * .35;
}
/** on ferme si la fiche est descendue de 30 % (160 px au plus), ou d'un coup rapide (> 0,4 px/ms sur au moins 24 px) */
export function sheetDismiss(dy: number, ms: number, h: number) {
  return dy > Math.min(160, h * .3) || (ms > 0 && dy > 24 && dy / ms > .4);
}
export function closeSheet() {
  const s = $("sheet"); if (!s.classList.contains("on")) return;
  s.classList.remove("on"); s.setAttribute("aria-hidden", "true"); $("scrim").classList.remove("on");
  const f = sheetClose; sheetClose = null; if (f) f();
}
export const sheetIsOpen = () => $("sheet").classList.contains("on");

/** titre de section (numéro + titre + compteur) */
export function sec(num: string | null, title: string, count?: number | string | null) {
  const h = el("div", "sec"); if (num) h.appendChild(el("i", "", num)); h.appendChild(el("h2", "", title)); if (count != null) h.appendChild(el("span", "", String(count))); return h;
}
export const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
export const eur = (n: number) => fmtEur(n);
