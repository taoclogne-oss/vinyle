/* =====================================================================
   PLATINE DJ à entraînement direct (vue de dessus, en SVG) — dessin Tuneaway, aucune marque réelle.
   Châssis en métal brossé, plateau à points stroboscopiques, bras en S avec contrepoids,
   START/STOP, sélecteurs 33/45, fader de pitch gradué (décor : on ne modifie jamais le son des extraits).
   Couleurs pilotées par les tokens --tt-* (tokens.css) : thème via data-theme="graphite|bois|blanc|noir|rouge".
   Bras : axe (300,62) ; repos 5°, début du sillon 31°, fin de face 45° (variable CSS --arm).
   Gabarit 360×280 inchangé : le disque (.rg-flip) et la géométrie du bras restent valables.
   ===================================================================== */
import {el, toast} from "../../core/dom";
import type {Album} from "../../core/types";
import {t as T, tk} from "../../i18n/i18n";

export type TurntableTheme = "graphite" | "bois" | "blanc" | "noir" | "rouge";
/** finitions proposées dans Collection › Réglages : [id, nom] */
export const TT_THEMES: [TurntableTheme, string][] = [["graphite", tk("Graphite")], ["bois", tk("Bois")], ["noir", tk("Noir")], ["blanc", tk("Blanc")], ["rouge", tk("Rouge")]];
export const ttTheme = (v: unknown): TurntableTheme => (TT_THEMES.some(x => x[0] === v) ? v : "graphite") as TurntableTheme;
export const ARM = {rest: 5, start: 31, sweep: 14} as const;

/** angle du bras : au repos, ou posé et avançant dans la face (prog de 0 à 1) */
export const armAngle = (down: boolean, prog: number) => down ? ARM.start + Math.max(0, Math.min(1, prog)) * ARM.sweep : ARM.rest;

/** vitesse du plateau à l'écran (33 ou 45 tours) : seule la rotation du disque change, jamais le son */
let speed: 33 | 45 = 33, speedTold = false;
export const turntableSpeed = () => speed;
export function setTurntableSpeed(n: 33 | 45) {
  speed = n;
  document.querySelectorAll<HTMLElement>(".rega").forEach(r => {
    r.dataset.speed = String(n);
    r.querySelectorAll<HTMLElement>(".tt-hit.k33,.tt-hit.k45").forEach(b => b.setAttribute("aria-pressed", String(b.classList.contains("k" + n))));
  });
}

let uid = 0;
/** graduations du fader de pitch : 17 traits de +8 à −8 */
const ticks = () => Array.from({length: 17}, (_, k) => { const y = 152 + k * 6.6, long = k % 4 === 0; return `<path class="tt-grad" d="M${long ? 324 : 327} ${y.toFixed(1)}h${long ? 8 : 5}"/>`; }).join("");

export function turntable(al: Album | null, theme: TurntableTheme = "graphite", opts: {onStartStop?: () => void} = {}) {
  const w = el("div", "rega"); w.dataset.theme = theme; w.dataset.speed = String(speed);
  const b = "ttb" + (++uid);
  w.innerHTML = `<svg class="rg-base" viewBox="0 0 360 280" aria-hidden="true">
<defs><pattern id="${b}" width="360" height="1.6" patternUnits="userSpaceOnUse"><rect width="360" height=".55" fill="#fff" opacity=".045"/></pattern></defs>
<rect class="tt-shadow" x="6" y="10" width="350" height="268" rx="9"/>
<rect class="tt-plinth" x="2" y="2" width="356" height="272" rx="8"/>
<rect x="2" y="2" width="356" height="272" rx="8" fill="url(#${b})"/>
<rect class="tt-top" x="2" y="2" width="356" height="272" rx="8"/>
<rect class="tt-edge" x="2.5" y="2.5" width="355" height="271" rx="7.5"/>
<g class="tt-screw"><circle cx="8" cy="8" r="2.4"/><circle cx="352" cy="8" r="2.4"/><circle cx="8" cy="268" r="2.4"/><circle cx="352" cy="268" r="2.4"/></g>
<text class="tt-brand" x="16" y="16">TUNEAWAY</text><text class="tt-sub" x="72" y="15.6">DIRECT DRIVE TURNTABLE SYSTEM</text>
<circle class="tt-platter" cx="130" cy="140" r="113"/>
<circle class="tt-dots" cx="130" cy="140" r="111.2" stroke-width="1.7" stroke-dasharray=".9 2.98"/>
<circle class="tt-dots" cx="130" cy="140" r="108.3" stroke-width="1.5" stroke-dasharray=".85 2.9"/>
<circle class="tt-dots" cx="130" cy="140" r="105.8" stroke-width="1.2" stroke-dasharray=".8 2.8" opacity=".6"/>
<path class="tt-strobe" d="M83.9 238.8 A109 109 0 0 1 31.2 186.1"/>
<circle class="tt-rim" cx="130" cy="140" r="112.5"/>
<path class="tt-glint" d="M36 92 A106 106 0 0 1 112 35"/>
<g transform="translate(20 46)"><circle class="tt-knobring" r="12"/><circle class="tt-knob" r="9.5"/><path class="tt-knobmark" d="M0 -8.5V-4"/></g>
<text class="tt-lbl" x="20" y="67" text-anchor="middle">POWER</text>
<g transform="translate(33 229)"><circle class="tt-base" r="8"/><circle class="tt-ring" r="8"/><circle class="rg-led" r="3.4"/></g>
<rect class="tt-key" x="8" y="240" width="40" height="30" rx="2"/><rect class="tt-keytop" x="10" y="242" width="36" height="26" rx="1.5"/>
<text class="tt-keytxt" x="28" y="257.5" text-anchor="middle">START · STOP</text>
<g class="tt-k33"><rect class="tt-key" x="54" y="254" width="20" height="14" rx="1.5"/><text class="tt-keytxt" x="64" y="263.5" text-anchor="middle">33</text><circle class="tt-kled" cx="64" cy="250" r="1.6"/></g>
<g class="tt-k45"><rect class="tt-key" x="78" y="254" width="20" height="14" rx="1.5"/><text class="tt-keytxt" x="88" y="263.5" text-anchor="middle">45</text><circle class="tt-kled" cx="88" cy="250" r="1.6"/></g>
<g transform="translate(300 62)"><circle class="tt-base" r="27"/><circle class="tt-ring" r="27"/><circle class="tt-ring" r="20"/><circle class="tt-bear" r="10"/></g>
<g transform="translate(334 30)"><circle class="tt-knobring" r="7"/><circle class="tt-knob" r="5.5"/><path class="tt-knobmark" d="M0 -5V-2"/></g>
<text class="tt-lbl" x="334" y="44" text-anchor="middle">ANTI-SKATE</text>
<rect class="tt-rest" x="309" y="176" width="6" height="16" rx="1.5"/>
<g transform="translate(323 204) rotate(-30)"><rect class="tt-key" x="-2" y="-9" width="4" height="14" rx="1.5"/></g>
<g transform="translate(282 258)"><circle class="tt-base" r="6"/><circle class="tt-ring" r="6"/><circle class="tt-target" r="2.2"/></g>
<rect class="tt-slot" x="337" y="150" width="7" height="110" rx="3"/>${ticks()}
<text class="tt-lbl" x="322" y="154" text-anchor="end">+8</text><text class="tt-lbl" x="322" y="207" text-anchor="end">0</text><text class="tt-lbl" x="322" y="260" text-anchor="end">−8</text>
<g transform="translate(340.5 205)"><rect class="tt-fader" x="-10" y="-6" width="20" height="12" rx="1.5"/><path class="tt-fadermark" d="M-8 0h16"/></g>
<circle class="tt-qled" cx="354" cy="205" r="1.6"/>
<text class="tt-lbl" x="340" y="271" text-anchor="middle">PITCH</text>
</svg>
<div class="rg-flip"><div class="rg-disc"><div class="rg-press"></div><div class="rg-fine"></div><div class="rg-grooves"></div><div class="rg-label"></div><i class="rg-spindle"></i></div></div>
<div class="rg-sheen"></div>
<svg class="rg-arm" viewBox="0 0 360 280" aria-hidden="true"><g class="rg-armg">
<path class="tt-armshadow" d="M304 66 L304 152 C304 184 296 192 296 210 C296 221 300 226 304 236"/>
<g class="rg-lift">
<g transform="translate(300 30)"><rect class="tt-weight" x="-8.5" y="-14" width="17" height="24" rx="2"/><path class="tt-ridge" d="M-8.5 -9h17M-8.5 -5h17M-8.5 -1h17M-8.5 3h17"/><rect class="tt-weight" x="-4" y="10" width="8" height="6" rx="1"/></g>
<path class="tt-tube" d="M300 44 L300 150 C300 182 292 190 292 208 C292 219 296 224 300 230"/>
<path class="tt-tubehi" d="M299 46 L299 150 C299 181 291 189 291 208"/>
<circle class="tt-pivot" cx="300" cy="62" r="6"/><circle class="tt-bear" cx="300" cy="62" r="2.2"/>
<g transform="translate(300 232) rotate(-14)"><path class="tt-shell" d="M-6 -9h12l1 17h-14z"/><rect class="tt-cart" x="-4" y="-3" width="8" height="9" rx="1"/><path class="tt-lift" d="M-7 -5 h-8"/></g>
</g>
</g></svg>`;
  /* « retourner le disque » : l'animation joue une fois puis s'efface, la rotation n'est jamais bloquée */
  const flip = w.querySelector<HTMLElement>(".rg-flip")!;
  flip.addEventListener("animationend", () => flip.classList.remove("flipping"));
  const lab = w.querySelector<HTMLElement>(".rg-label")!;
  if (al && al.cover) lab.style.backgroundImage = `url("${al.cover}")`; else { lab.classList.add("blank"); lab.appendChild(el("span", "", "Tuneaway")); }
  /* vraies commandes, posées sur le dessin (zones tactiles généreuses) */
  const hit = (cls: string, label: string, fn: () => void) => { const h = el("button", "tt-hit " + cls); h.type = "button"; h.setAttribute("aria-label", label); h.addEventListener("click", fn); w.appendChild(h); return h; };
  hit("ss", T("Démarrer / arrêter la lecture"), () => { if (opts.onStartStop) opts.onStartStop(); else toast(T("Pose d'abord un disque : ouvre le Bac ou l'Atlas")); });
  ([33, 45] as const).forEach(n => {
    const h = hit("k" + n, T("{0} tours", {0: n}), () => {
      setTurntableSpeed(n);
      if (n === 45 && !speedTold) { speedTold = true; toast(T("45 tours : le disque tourne plus vite à l'écran, le son ne change pas")); }
    });
    h.setAttribute("aria-pressed", String(speed === n));
  });
  return w;
}
