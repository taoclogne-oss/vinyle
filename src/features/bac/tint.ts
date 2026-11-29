/* =====================================================================
   COULEUR DE TRANCHE : la teinte dominante de chaque pochette.
   · On lit une miniature (32 px) de la pochette dans un canevas, on garde les couleurs vives et moyennes.
   · Si la pochette refuse d'être lue (sécurité du navigateur), couleur de secours stable, tirée du titre.
   · Mémorisé sur l'appareil (clé « ph17tint »), pour ne lire chaque pochette qu'une fois.
   ===================================================================== */
import {hashStr} from "../../core/util";
import {akey} from "../../core/store";
import type {Album} from "../../core/types";

type RGB = [number, number, number];
const KEY = "ph17tint", MAX = 600;
const FALLBACK = ["#7a3b2e", "#2f5d61", "#563f7a", "#24405e", "#7a5a12", "#36603a", "#174a57", "#7c1d2a", "#5a1b3f", "#2b4752"];

const hex = (c: RGB) => "#" + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
function rgbToHsl([r, g, b]: RGB): RGB {
  r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}
function hslToRgb([h, s, l]: RGB): RGB {
  if (!s) return [l * 255, l * 255, l * 255];
  const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t: number) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}

/** teinte dominante d'un tableau de pixels RGBA : les couleurs vives et de luminosité moyenne comptent plus */
export function dominant(px: ArrayLike<number>): string {
  let r = 0, g = 0, b = 0, w = 0;
  for (let i = 0; i + 3 < px.length; i += 4) {
    if (px[i + 3] < 128) continue;
    const [, s, l] = rgbToHsl([px[i], px[i + 1], px[i + 2]]);
    const k = .15 + s * s * 3 * (1 - Math.abs(l - .5) * 1.6);   // vif et ni noir ni blanc
    r += px[i] * k; g += px[i + 1] * k; b += px[i + 2] * k; w += k;
  }
  if (!w) return FALLBACK[0];
  /* une tranche se lit comme une couleur pleine : luminosité ramenée entre 22 % et 58 % */
  const [h, s, l] = rgbToHsl([r / w, g / w, b / w]);
  return hex(hslToRgb([h, Math.min(.85, s * 1.1), Math.max(.22, Math.min(.58, l))]));
}
/** couleur du texte posé sur la tranche : sombre sur fond clair, clair sur fond sombre */
export function textOn(bg: string): string {
  const v = parseInt(bg.slice(1), 16), c = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; });
  const L = .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
  return L > .32 ? "#17140f" : "#f6f0e6";
}
/** couleur de secours, toujours la même pour un disque donné */
export const fallbackTint = (al: Pick<Album, "a" | "t">) => FALLBACK[hashStr(String(al.a) + al.t) % FALLBACK.length];

/** miniature 32 px de la pochette (Apple / Deezer), pour une lecture rapide */
export function thumbOf(u: string) {
  if (/mzstatic\.com/.test(u)) return u.replace(/\/\d+x\d+bb\./, "/32x32bb.");
  if (/dzcdn\.net/.test(u)) return u.replace(/\/\d+x\d+-/, "/56x56-");
  return u;
}

let mem: Record<string, string> | null = null;
const load = () => { if (!mem) { try { mem = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { mem = {}; } } return mem!; };
const store = (k: string, v: string) => { const m = load(); m[k] = v; const ks = Object.keys(m); if (ks.length > MAX) ks.slice(0, ks.length - MAX).forEach(x => delete m[x]); try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { /* plein */ } };
/** couleur déjà connue (ou null) */
export const knownTint = (al: Pick<Album, "a" | "t">) => load()[akey(al)] || null;

const inflight = new Map<string, Promise<string | null>>();
/** lit la teinte dominante de la pochette (une fois par disque) ; null si la pochette ne peut pas être lue */
export function readTint(al: Album): Promise<string | null> {
  const k = akey(al), known = knownTint(al); if (known) return Promise.resolve(known);
  if (!al.cover || typeof document === "undefined") return Promise.resolve(null);
  if (inflight.has(k)) return inflight.get(k)!;
  const p = new Promise<string | null>(res => {
    const im = new Image(); im.crossOrigin = "anonymous"; im.decoding = "async";
    const to = setTimeout(() => res(null), 8000);
    im.onload = () => {
      clearTimeout(to);
      try {
        const c = document.createElement("canvas"); c.width = c.height = 16; const x = c.getContext("2d", {willReadFrequently: true});
        if (!x) { res(null); return; }
        x.drawImage(im, 0, 0, 16, 16); const col = dominant(x.getImageData(0, 0, 16, 16).data); store(k, col); res(col);
      } catch (e) { res(null); }   // pochette non lisible (sécurité) → couleur de secours
    };
    im.onerror = () => { clearTimeout(to); res(null); };
    im.src = thumbOf(al.cover!);
  }).finally(() => inflight.delete(k));
  inflight.set(k, p); return p;
}
