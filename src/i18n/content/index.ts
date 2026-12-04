/* Contenus traduits (fiches de genres, scènes) : un dossier par langue, chargé seulement si besoin.
   Clés : « g:<id>:n|v|a|o » (genres de l'Atlas mondial : nom, ville, ADN musical, origine), « sc:<id>:n|l|h0..h2 » (scènes signées : nom, lieu, histoire).
   Format des genres (un genre par ligne) : id|nom|ville|ADN (· )|origine — un champ vide = le français d'origine. */
import type {Lang} from "../i18n";

type Pack = {genres: string[]; scenes?: string; extra?: Record<string, string>};
const PACKS: Record<Exclude<Lang, "fr">, () => Promise<Pack>> = {
  en: () => import("./en"), es: () => import("./es"), de: () => import("./de"), it: () => import("./it"), ja: () => import("./ja")
};

/** lignes « id|nom|ville|adn|origine » → clés g:… (pur : testé) */
export function genreKeys(lines: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const block of lines) for (const line of block.split("\n")) {
    const l = line.trim(); if (!l) continue;
    const [id, n, v, a, o] = l.split("|");
    if (!id) continue;
    if (n) out[`g:${id}:n`] = n; if (v) out[`g:${id}:v`] = v; if (a) out[`g:${id}:a`] = a; if (o) out[`g:${id}:o`] = o;
  }
  return out;
}

/** lignes « id|nom|lieu|histoire 1|histoire 2|histoire 3 » → clés sc:… (scènes signées ; pur : testé) */
export function sceneKeys(block = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of block.split("\n")) {
    const l = line.trim(); if (!l) continue;
    const [id, n, lieu, ...h] = l.split("|");
    if (!id) continue;
    if (n) out[`sc:${id}:n`] = n; if (lieu) out[`sc:${id}:l`] = lieu;
    h.forEach((x, i) => { if (x) out[`sc:${id}:h${i}`] = x; });
  }
  return out;
}

export async function loadContent(l: Exclude<Lang, "fr">): Promise<Record<string, string> | null> {
  const load = PACKS[l]; if (!load) return null;
  const p = await load();
  return {...genreKeys(p.genres), ...sceneKeys(p.scenes), ...(p.extra || {})};
}
