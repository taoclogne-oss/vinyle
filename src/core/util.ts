/* Petits outils partagés (sans dépendance au reste de l'app). */
export const $ = (id: string) => document.getElementById(id);
export const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
export const slow = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Texte → mots simples (sans accents, minuscules, alphabet latin). */
export const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ");

/** Clé de comparaison, toutes écritures (latin, kanji, cyrillique…) : minuscules, sans accents ni ponctuation. */
export const ukey = (s: unknown) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}]+/gu, "");

/** Aléatoire reproductible (mêmes disques à chaque visite). */
export function rng(seed: number) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
export function hashStr(s: unknown) {
  let h = 2166136261;
  for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
