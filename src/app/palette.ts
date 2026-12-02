/* =====================================================================
   PROTOTYPES DE COULEURS : la palette se choisit par le lien (…/next/?palette=nuit | galerie).
   Rien n'est enregistré (aucune clé ph17: touchée) : sans le paramètre, l'app garde ses couleurs.
   ===================================================================== */
/* « Coucher de soleil » est devenue la palette de base : il reste deux prototypes à comparer */
export const PALETTES = {nuit: ["Nuit", "#0B1036"], galerie: ["Galerie", "#F4F4F5"]} as const;
export type Palette = keyof typeof PALETTES;

/** lit ?palette= ; applique la palette (attribut sur <html> + couleur de la barre du navigateur) et la renvoie */
export function applyPalette(search = location.search): Palette | null {
  const v = new URLSearchParams(search).get("palette");
  if (!v || !(v in PALETTES)) return null;
  const p = v as Palette;
  document.documentElement.dataset.pal = p;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", PALETTES[p][1]);
  return p;
}
