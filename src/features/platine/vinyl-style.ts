/* =====================================================================
   PRESSAGE DU VINYLE : la matière du disque sur la platine (noir 180 g, couleur, cristal, marbré, splatter).
   · Réglage gardé sur le téléphone : clé « ph17:vinyl-style » = {finish, primaryColor, secondaryColor, opacity}.
   · Rendu : variables CSS sur <html> (le disque tourne en bloc sur la carte graphique, rien n'est redessiné en rotation).
     Le noir classique = le rendu d'origine, inchangé (aucun attribut posé).
   · Marbré / splatter : un motif en niveaux de gris fabriqué UNE fois (canvas), coloré par CSS (masque) :
     changer de couleur est instantané.
   ===================================================================== */
import {ld, sv} from "../../core/store";
import {tk} from "../../i18n/i18n";

export type Finish = "classic" | "opaque" | "crystal" | "marble" | "splatter";
export interface VinylStyle { finish: Finish; primaryColor: string; secondaryColor: string; opacity: number }

export const VINYL_KEY = "vinyl-style";
export const VINYL_DEFAULT: VinylStyle = {finish: "classic", primaryColor: "#0E0E10", secondaryColor: "#F4F4F5", opacity: 1};
/** [id, onglet, nom complet, description] */
export const FINISHES: [Finish, string, string, string][] = [
  ["classic", tk("Noir"), tk("Noir classique 180 g"), tk("Noir profond satiné, reflets de vinyle épais.")],
  ["opaque", tk("Opaque"), tk("Coloré opaque"), tk("Une teinte unie, satinée.")],
  ["crystal", tk("Cristal"), tk("Translucide"), tk("On devine le plateau à travers le disque.")],
  ["marble", tk("Marbré"), tk("Marbré"), tk("Deux couleurs mêlées comme une fumée.")],
  ["splatter", tk("Splatter"), tk("Splatter"), tk("Des éclaboussures d'une seconde couleur.")]
];
export interface Preset { name: string; s: Partial<VinylStyle> }
/** pastilles en un geste (couleurs mates, rien de doré ni d'argenté) */
export const PRESETS: Record<Finish, Preset[]> = {
  classic: [],
  opaque: [
    {name: tk("Blanc cassé"), s: {primaryColor: "#E9E3D5"}}, {name: tk("Bordeaux"), s: {primaryColor: "#6B1626"}},
    {name: tk("Bleu cobalt"), s: {primaryColor: "#1D46A8"}}, {name: tk("Vert forêt"), s: {primaryColor: "#1E4A2C"}},
    {name: tk("Terracotta"), s: {primaryColor: "#B95A3A"}}, {name: tk("Jaune moutarde"), s: {primaryColor: "#C99A26"}}
  ],
  crystal: [
    {name: tk("Cristal clair"), s: {primaryColor: "#DCE5EB", opacity: .3}}, {name: tk("Ambre fumé"), s: {primaryColor: "#A5611D", opacity: .6}},
    {name: tk("Bleu glacier"), s: {primaryColor: "#8CC2DC", opacity: .45}}, {name: tk("Vert émeraude"), s: {primaryColor: "#14774B", opacity: .6}}
  ],
  marble: [
    {name: tk("Crème et noir"), s: {primaryColor: "#E6DECB", secondaryColor: "#141416"}}, {name: tk("Cobalt et blanc"), s: {primaryColor: "#1D46A8", secondaryColor: "#ECECEC"}},
    {name: tk("Orange et noir"), s: {primaryColor: "#FF6B1F", secondaryColor: "#141416"}}, {name: tk("Bordeaux et rose"), s: {primaryColor: "#6B1626", secondaryColor: "#E3A3A8"}}
  ],
  splatter: [
    {name: tk("Crème et orange"), s: {primaryColor: "#E6DECB", secondaryColor: "#FF6B1F", opacity: 1}}, {name: tk("Noir et blanc"), s: {primaryColor: "#141416", secondaryColor: "#ECE6D8", opacity: 1}},
    {name: tk("Cristal et rouge"), s: {primaryColor: "#DCE5EB", secondaryColor: "#C21F2B", opacity: .4}}, {name: tk("Vert et noir"), s: {primaryColor: "#1E4A2C", secondaryColor: "#0E0E10", opacity: 1}}
  ]
};
/** l'opacité ne concerne que les matières qui peuvent laisser passer la lumière */
export const hasOpacity = (f: Finish) => f === "crystal" || f === "splatter" || f === "marble";
export const hasSecond = (f: Finish) => f === "marble" || f === "splatter";
export const OPACITY_MIN = .2;

const HEX = /^#[0-9a-f]{6}$/i;
/** réglage lu (ou reçu) → réglage sûr ; tout ce qui est douteux reprend la valeur par défaut */
export function cleanVinyl(x: unknown): VinylStyle {
  const o = (x && typeof x === "object" ? x : {}) as Partial<VinylStyle>;
  const finish = FINISHES.some(f => f[0] === o.finish) ? o.finish as Finish : "classic";
  const op = Number(o.opacity);
  return {
    finish,
    primaryColor: typeof o.primaryColor === "string" && HEX.test(o.primaryColor) ? o.primaryColor.toUpperCase() : VINYL_DEFAULT.primaryColor,
    secondaryColor: typeof o.secondaryColor === "string" && HEX.test(o.secondaryColor) ? o.secondaryColor.toUpperCase() : VINYL_DEFAULT.secondaryColor,
    opacity: isFinite(op) && o.opacity != null ? Math.round(Math.max(OPACITY_MIN, Math.min(1, op)) * 100) / 100 : 1
  };
}
/** passer à une autre matière : on part de sa première pastille (ou du noir classique) */
export function withFinish(s: VinylStyle, f: Finish): VinylStyle {
  if (f === "classic") return {...VINYL_DEFAULT};
  const p = PRESETS[f][0];
  return cleanVinyl({...s, finish: f, opacity: f === "crystal" ? .45 : 1, ...(p ? p.s : {})});
}
export const withPreset = (s: VinylStyle, p: Preset): VinylStyle => cleanVinyl({...s, opacity: s.finish === "crystal" ? s.opacity : 1, ...p.s});

export const loadVinyl = () => cleanVinyl(ld<unknown>(VINYL_KEY, null));
export function saveVinyl(s: VinylStyle) { sv(VINYL_KEY, cleanVinyl(s)); listeners.forEach(fn => { try { fn(s); } catch (e) { /* */ } }); }
const listeners = new Set<(s: VinylStyle) => void>();
/** prévenu à chaque changement (synchronisation du compte, plus tard) */
export const onVinyl = (fn: (s: VinylStyle) => void) => { listeners.add(fn); return () => listeners.delete(fn); };

/** couleur #RRGGBB + opacité → rgba() */
export function rgba(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.round(a * 100) / 100})`;
}
/** variables CSS du disque (pur : testé) ; le noir classique n'en pose aucune */
export function vinylVars(s: VinylStyle): Record<string, string> | null {
  if (s.finish === "classic") return null;
  const a = hasOpacity(s.finish) ? s.opacity : 1;
  return {"--vy-base": rgba(s.primaryColor, a), "--vy-c2": rgba(s.secondaryColor, s.finish === "marble" ? Math.max(a, .85) : 1)};
}

/* ---------- motifs (fabriqués une fois, puis gardés en mémoire) ---------- */
const masks: Partial<Record<Finish, string | null>> = {};
/** petit générateur pseudo-aléatoire reproductible : le même disque à chaque ouverture */
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function canvas(n: number) {
  try { const c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d"); return g ? {c, g} : null; } catch (e) { return null; }
}
/** éclaboussures : gouttes principales + gouttelettes + traînées, réparties sur la zone gravée */
function splatterMask(): string | null {
  const k = canvas(512); if (!k) return null;
  const {c, g} = k, r = rng(7), R = 256; g.fillStyle = "#fff";
  const at = (rad: number, ang: number) => [R + Math.cos(ang) * rad, R + Math.sin(ang) * rad];
  for (let i = 0; i < 46; i++) {
    const ang = r() * Math.PI * 2, rad = R * (.3 + r() * .68), size = 3 + Math.pow(r(), 2.2) * 26, [x, y] = at(rad, ang);
    g.beginPath(); g.arc(x, y, size, 0, Math.PI * 2); g.fill();
    const drops = 2 + Math.floor(r() * 7);
    for (let j = 0; j < drops; j++) {
      const da = r() * Math.PI * 2, dd = size * (1.2 + r() * 2.6), ds = .8 + r() * size * .28;
      g.beginPath(); g.arc(x + Math.cos(da) * dd, y + Math.sin(da) * dd, ds, 0, Math.PI * 2); g.fill();
    }
    if (r() < .35) {           // traînée : une goutte étirée
      const da = r() * Math.PI * 2, len = size * (2 + r() * 3);
      g.save(); g.translate(x, y); g.rotate(da); g.beginPath(); g.ellipse(len * .55, 0, len * .55, Math.max(1, size * .22), 0, 0, Math.PI * 2); g.fill(); g.restore();
    }
  }
  try { return c.toDataURL("image/png"); } catch (e) { return null; }
}
/** marbré : bruit déformé (volutes), fabriqué en 256 px puis lissé par l'agrandissement */
function marbleMask(): string | null {
  const N = 256, k = canvas(N); if (!k) return null;
  const {c, g} = k, r = rng(11), G = 64, grid = new Float32Array((G + 1) * (G + 1)).map(() => r());
  const at = (x: number, y: number) => grid[(y % G) * (G + 1) + (x % G)];
  const sm = (t: number) => t * t * (3 - 2 * t);
  const noise = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
    const X = ((xi % G) + G) % G, Y = ((yi % G) + G) % G;
    const a = at(X, Y), b = at(X + 1, Y), c2 = at(X, Y + 1), d = at(X + 1, Y + 1);
    return a + (b - a) * xf + (c2 - a) * yf + (a - b - c2 + d) * xf * yf;
  };
  const fbm = (x: number, y: number) => noise(x, y) * .55 + noise(x * 2.1, y * 2.1) * .3 + noise(x * 4.3, y * 4.3) * .15;
  const img = g.createImageData(N, N), D = img.data;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N * 4, v = y / N * 4;
    const w1 = fbm(u + 1.7, v + 9.2), w2 = fbm(u + 8.3, v + 2.8);
    const f = fbm(u + 3.2 * w1, v + 3.2 * w2);
    const band = .5 + .5 * Math.sin((f * 11 + w1 * 4) * Math.PI);    // veines fines
    const vein = Math.max(0, Math.min(1, (band - .8) / .17));
    const cloud = Math.max(0, Math.min(1, (f - .44) / .3));           // nuages doux (la « fumée »)
    const a = Math.max(vein, cloud * cloud * .7);
    const p = (y * N + x) * 4; D[p] = D[p + 1] = D[p + 2] = 255; D[p + 3] = Math.round(a * 255);
  }
  g.putImageData(img, 0, 0);
  try { return c.toDataURL("image/png"); } catch (e) { return null; }
}
export function maskFor(f: Finish): string | null {
  if (f !== "marble" && f !== "splatter") return null;
  if (!(f in masks)) masks[f] = f === "marble" ? marbleMask() : splatterMask();
  return masks[f] || null;
}

/** applique le pressage à toute l'app (disque de la Platine, aperçus) */
export function applyVinyl(s: VinylStyle = loadVinyl(), root: HTMLElement = document.documentElement) {
  const vars = vinylVars(s);
  if (!vars) { delete root.dataset.vy; ["--vy-base", "--vy-c2", "--vy-mask"].forEach(k => root.style.removeProperty(k)); return; }
  Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
  const m = maskFor(s.finish);
  if (m) root.style.setProperty("--vy-mask", `url("${m}")`); else root.style.removeProperty("--vy-mask");
  root.dataset.vy = s.finish;
  root.classList.toggle("vy-nomask", hasSecond(s.finish) && !m);
}
