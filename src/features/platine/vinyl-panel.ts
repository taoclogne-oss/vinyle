/* =====================================================================
   PANNEAU « PRESSAGE » : choisir la matière du disque et voir le résultat EN DIRECT sur la platine.
   Tiroir compact sans voile sombre (le disque reste visible au-dessus) ; tout se règle d'un geste.
   ===================================================================== */
import {el, btn, openSheet, toast} from "../../core/dom";
import {FINISHES, PRESETS, VINYL_DEFAULT, OPACITY_MIN, loadVinyl, saveVinyl, applyVinyl, withFinish, withPreset, hasOpacity, hasSecond, rgba, type VinylStyle, type Preset} from "./vinyl-style";
import {t as T} from "../../i18n/i18n";

/** aperçu d'une pastille : un petit disque de la matière (pur CSS, pas de motif à fabriquer) */
export function chipBg(s: VinylStyle): string {
  const a = hasOpacity(s.finish) ? s.opacity : 1, c1 = rgba(s.primaryColor, a), c2 = s.secondaryColor;
  if (s.finish === "splatter") return `radial-gradient(circle at 30% 34%,${c2} 0 11%,transparent 12%),radial-gradient(circle at 70% 64%,${c2} 0 8%,transparent 9%),radial-gradient(circle at 64% 26%,${c2} 0 5%,transparent 6%),${c1}`;
  if (s.finish === "marble") return `linear-gradient(128deg,${c1} 0 34%,${c2} 46%,${c1} 58%,${c2} 74%,${c1} 86%)`;
  return c1;
}
const same = (s: VinylStyle, p: Preset) => Object.entries(p.s).every(([k, v]) => k === "opacity" ? Math.abs(s.opacity - (v as number)) < .01 : String(s[k as keyof VinylStyle]).toUpperCase() === String(v).toUpperCase());

/** ouvre le réglage du pressage, platine visible (l'écran Platine remonte en haut) */
export function openPressage() {
  const V = document.getElementById("v-deck");
  if (V && V.scrollTop > 0) { try { V.scrollTo({top: 0, behavior: "smooth"}); } catch (e) { V.scrollTop = 0; } }
  vinylPanel();
}
export function vinylPanel() {
  let s = loadVinyl(), saveT: ReturnType<typeof setTimeout> | undefined;
  const root = el("div", "sh-pad vyp");
  const head = el("div", "vyp-head"), ttl = el("div");
  ttl.append(el("div", "kick", T("Pressage du vinyle")), el("h2", "sh-h", T("Style du disque")));
  const reset = btn("lnk vyp-reset", T("Réinitialiser"), () => { set({...VINYL_DEFAULT}); toast(T("Retour au noir classique")); });
  head.append(ttl, reset); root.appendChild(head);

  /* les 5 matières */
  const fins = el("div", "seg vyp-fin"); fins.setAttribute("role", "group"); fins.setAttribute("aria-label", T("Matière"));
  FINISHES.forEach(([id, tab]) => { const b = btn("", T(tab), () => { if (s.finish !== id) set(withFinish(s, id)); }); b.dataset.f = id; fins.appendChild(b); });
  const desc = el("p", "vyp-desc");
  const chips = el("div", "vyp-chips");

  /* couleurs + opacité */
  const ctl = el("div", "vyp-ctl");
  const colorRow = (label: string, key: "primaryColor" | "secondaryColor") => {
    const lab = el("label", "vyp-color"), inp = el("input"); inp.type = "color"; inp.dataset.k = key;
    inp.addEventListener("input", () => set({...s, [key]: inp.value.toUpperCase()}, true));
    lab.append(inp, el("span", "", label)); return {lab, inp};
  };
  const c1 = colorRow(T("Couleur"), "primaryColor"), c2 = colorRow(T("Seconde couleur"), "secondaryColor");
  const opBox = el("label", "vyp-op"), opTxt = el("span", "", ""), op = el("input");
  op.type = "range"; op.min = String(OPACITY_MIN * 100); op.max = "100"; op.step = "1";
  op.addEventListener("input", () => set({...s, opacity: +op.value / 100}, true));
  const opHead = el("span", "vyp-oph"); opHead.append(el("span", "", T("Opacité")), opTxt);
  opBox.append(opHead, op);
  const colors = el("div", "vyp-colors"); colors.append(c1.lab, c2.lab);
  ctl.append(colors, opBox);
  root.append(fins, desc, chips, ctl);

  let chipsFor: string | null = null;
  function drawChips() {
    const list = PRESETS[s.finish];
    if (chipsFor !== s.finish) {
      chipsFor = s.finish; chips.textContent = "";
      list.forEach(p => {
        const b = btn("vyp-chip", null, () => set(withPreset(s, p))); b.setAttribute("aria-label", T(p.name));
        const disc = el("i"); disc.style.background = chipBg({...s, ...p.s, finish: s.finish} as VinylStyle);
        b.append(disc, el("span", "", T(p.name))); chips.appendChild(b);
      });
      chips.hidden = !list.length;
    }
    [...chips.children].forEach((b, k) => { const on = same(s, list[k]); b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
  }
  /** met le panneau à jour sans le reconstruire (on ne casse jamais un glissement en cours) */
  function draw() {
    fins.querySelectorAll<HTMLButtonElement>("button").forEach(b => { const on = b.dataset.f === s.finish; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
    const f = FINISHES.find(x => x[0] === s.finish)!;
    desc.textContent = T(f[2]) + " · " + T(f[3]);
    drawChips();
    ctl.hidden = s.finish === "classic";
    c2.lab.hidden = !hasSecond(s.finish); opBox.hidden = !hasOpacity(s.finish);
    if (document.activeElement !== c1.inp) c1.inp.value = s.primaryColor.toLowerCase();
    if (document.activeElement !== c2.inp) c2.inp.value = s.secondaryColor.toLowerCase();
    if (document.activeElement !== op) op.value = String(Math.round(s.opacity * 100));
    opTxt.textContent = Math.round(s.opacity * 100) + " %";
    reset.hidden = s.finish === "classic";
  }
  /** applique tout de suite (la platine change en direct), enregistre un peu après (pas à chaque pixel du curseur) */
  function set(n: VinylStyle, live = false) {
    s = n; applyVinyl(s); draw();
    clearTimeout(saveT);
    if (live) saveT = setTimeout(() => saveVinyl(s), 400); else saveVinyl(s);
  }
  draw();
  openSheet(root, {clear: true, closeButton: true, onClose: () => { clearTimeout(saveT); saveVinyl(s); }});
}
