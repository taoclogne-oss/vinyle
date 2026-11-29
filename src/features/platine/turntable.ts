/* =====================================================================
   PLATINE audiophile minimaliste (inspiration Rega), vue de dessus, en SVG.
   Couleurs pilotées par les tokens --tt-* (tokens.css) : thème via data-theme="graphite|bois|blanc|noir|rouge".
   Bras : axe (300,62) ; repos 5°, début du sillon 31°, fin de face 45° (variable CSS --arm).
   ===================================================================== */
import {el, phono} from "../../core/dom";
import type {Album} from "../../core/types";

export type TurntableTheme = "graphite" | "bois" | "blanc" | "noir" | "rouge";
/** finitions proposées dans Collection › Réglages : [id, nom] */
export const TT_THEMES: [TurntableTheme, string][] = [["graphite", "Graphite"], ["bois", "Bois"], ["noir", "Noir"], ["blanc", "Blanc"], ["rouge", "Rouge"]];
export const ttTheme = (v: unknown): TurntableTheme => (TT_THEMES.some(x => x[0] === v) ? v : "graphite") as TurntableTheme;
export const ARM = {rest: 5, start: 31, sweep: 14} as const;

/** angle du bras : au repos, ou posé et avançant dans la face (prog de 0 à 1) */
export const armAngle = (down: boolean, prog: number) => down ? ARM.start + Math.max(0, Math.min(1, prog)) * ARM.sweep : ARM.rest;

export function turntable(al: Album | null, theme: TurntableTheme = "graphite") {
  const w = el("div", "rega"); w.dataset.theme = theme;
  w.innerHTML = `<svg class="rg-base" viewBox="0 0 360 280" aria-hidden="true">
<rect class="tt-shadow" x="6" y="10" width="350" height="268" rx="9"/>
<rect class="tt-plinth" x="2" y="2" width="356" height="272" rx="8"/>
<rect class="tt-top" x="2" y="2" width="356" height="272" rx="8"/>
<rect class="tt-edge" x="2.5" y="2.5" width="355" height="271" rx="7.5"/>
<circle class="tt-platter" cx="130" cy="140" r="113"/>
<circle class="tt-rim" cx="130" cy="140" r="112.5"/>
<path class="tt-glint" d="M36 92 A106 106 0 0 1 112 35"/>
<g transform="translate(300 62)"><circle class="tt-base" r="19"/><circle class="tt-ring" r="19"/><circle class="tt-bear" r="7"/></g>
<rect class="tt-rest" x="281" y="178" width="7" height="16" rx="2"/>
<g transform="translate(26 250)"><circle class="tt-ring" r="7"/><circle class="rg-led" r="2.2"/></g>
<text class="tt-speed" x="42" y="253">33 · 45</text>
</svg>
<div class="rg-flip"><div class="rg-disc"><div class="rg-grooves"></div><div class="rg-label"></div><i class="rg-spindle"></i></div></div>
<div class="rg-sheen"></div>
<svg class="rg-arm" viewBox="0 0 360 280" aria-hidden="true"><g class="rg-armg">
<path class="tt-armshadow" d="M304 66 L304 232"/>
<g class="rg-lift">
<rect class="tt-weight" x="292" y="24" width="16" height="22" rx="4"/>
<path class="tt-tube" d="M300 46 L300 226"/>
<circle class="tt-pivot" cx="300" cy="62" r="4.5"/>
<g transform="translate(300 232)"><rect class="tt-shell" x="-6" y="-8" width="12" height="17" rx="2"/><rect class="tt-cart" x="-4" y="-4" width="8" height="9" rx="1.5"/><path class="tt-lift" d="M-7 -3 h-7"/></g>
</g>
</g></svg>`;
  /* « retourner le disque » : l'animation joue une fois puis s'efface, la rotation n'est jamais bloquée */
  const flip = w.querySelector<HTMLElement>(".rg-flip")!;
  flip.addEventListener("animationend", () => flip.classList.remove("flipping"));
  const lab = w.querySelector<HTMLElement>(".rg-label")!;
  if (al && al.cover) lab.style.backgroundImage = `url("${al.cover}")`; else if (al) lab.classList.add("blank");
  const plate = el("div", "plate"); plate.appendChild(phono("sm")); w.appendChild(plate);
  return w;
}
