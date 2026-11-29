/* =====================================================================
   GLOBE · calculs purs (testés) : caméra, zoom, placement des étiquettes de scènes.
   ===================================================================== */
export const K_MIN = .8, K_MAX = 40;
/* NIVEAUX DE DÉTAIL : vue globale = les scènes signées ; au zoom, les genres mondiaux apparaissent en fondu,
   puis leurs noms (seulement dans la zone visible, sans chevauchement, au plus WORLD_LABELS_MAX). */
export const K_WORLD_IN = 1.35, K_WORLD_FULL = 1.9, K_WORLD_LABELS = 2.4, WORLD_LABELS_MAX = 24;
/** opacité des points de genres mondiaux selon le zoom (0 en vue globale → 1) */
export const worldAlpha = (k: number) => Math.max(0, Math.min(1, (k - K_WORLD_IN) / (K_WORLD_FULL - K_WORLD_IN)));
/** rayon (px) d'un point de genre : nettement plus gros que les lumières des villes (≈1 px), grandit un peu avec le zoom */
export const worldDotR = (k: number, active = false) => 2.9 + 0.7 * Math.max(0, Math.min(1, (k - K_WORLD_FULL) / 2.1)) + (active ? 1.3 : 0);
/** zoom au-delà duquel on charge les contours détaillés (50m) */
export const K_HI = 3.2;
/** courbe d'animation de caméra (rapide puis douce) */
export const ease = (t: number) => 1 - Math.pow(1 - t, 4);
export const clampK = (k: number) => Math.max(K_MIN, Math.min(K_MAX, k));
export const clampLat = (lat: number) => Math.max(-75, Math.min(75, lat));
/** plus court chemin en longitude (on ne fait jamais le tour par l'autre côté) */
export const lonDelta = (from: number, to: number) => ((to - from + 540) % 360) - 180;
/** fondu de la Terre photo vers la carte vectorielle quand on zoome fort (0 → 1) */
export const vectorFade = (k: number) => Math.max(0, Math.min(1, (k - 4.5) / 3.5));
/** latitude visée pour qu'une scène apparaisse `dy` px au-dessus du centre (place pour la fiche qui monte) */
export function focusLat(lat: number, dy: number | undefined, radiusAtK: number) {
  const dLat = dy ? Math.asin(Math.min(.9, dy / radiusAtK)) * 57.2958 : 0;
  return Math.max(-70, lat - dLat);
}

/** étiquette d'une scène : nom (ligne 1) + « ville · années » (ligne 2), placée autour du point sans chevaucher */
export interface LabelBox { x: number; y: number; sub: string; box: [number, number, number, number] }
/** positions candidates autour du point (à droite, à gauche, dessous, dessus…) */
const CANDIDATES = (tw: number): [number, number][] => [[9, -13], [-9 - tw, -13], [9, 8], [9, -34], [-9 - tw, 8], [-9 - tw, -34]];
/**
 * Place l'étiquette d'une scène dans la première position libre : dans l'écran (marges : 110 px en haut pour
 * l'en-tête et les décennies, 150 px en bas pour le dock), sans recouvrir les étiquettes déjà placées.
 */
export function placeLabel(p: [number, number], tw: number, sub: string, screen: {w: number; h: number}, taken: [number, number, number, number][], th = 26): LabelBox | null {
  for (const [dx, dy] of CANDIDATES(tw)) {
    const box: [number, number, number, number] = [p[0] + dx - 2, p[1] + dy - 2, p[0] + dx + tw + 2, p[1] + dy + th + 2];
    if (box[0] < 6 || box[2] > screen.w - 6 || box[1] < 110 || box[3] > screen.h - 150) continue;
    if (taken.some(b => overlaps(box, b))) continue;
    return {x: p[0] + dx, y: p[1] + dy, sub, box};
  }
  return null;
}
export const overlaps = (a: number[], b: number[]) => !(a[2] < b[0] || a[0] > b[2] || a[3] < b[1] || a[1] > b[3]);
/** ligne 2 d'une étiquette de scène : « Tokyo · 1975–1989 » */
export const sceneSub = (sc: {lieu: string; annees: string}) => sc.lieu.split(" · ")[0] + " · " + sc.annees.replace(/\s/g, "");
