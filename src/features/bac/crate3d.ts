/* =====================================================================
   BAC DE DISQUAIRE EN 3D (vue plongeante) — positions et geste, sans dépendance à l'écran.
   · `pos` = position de lecture dans le bac (0, 1, 2… ; 1,4 = entre le 2e et le 3e disque).
   · d = index − pos : d ≥ 0 → disque derrière (plus haut, plus loin, incliné vers l'arrière) ;
     d < 0 → disque déjà feuilleté, qui bascule vers l'avant et sort par le bas.
   · Tirer vers le bas = feuilleter (le disque de devant tombe vers toi) ; pousser vers le haut = revenir.
   ===================================================================== */

export interface CrateMetrics { w: number; step: number }
/** taille des pochettes et pas entre deux disques, selon la place disponible */
export function metrics(binW: number, binH: number): CrateMetrics {
  const band = 38, pad = 18;
  const w = Math.round(Math.max(150, Math.min(binW * .8, (binH - pad - band) * .58, 340)));
  const above = binH - pad - band - w - NEAR_GAP;               // place au-dessus du disque de devant
  const step = Math.round(Math.max(36, Math.min(110, above / 3.2)));   // ~3 disques visibles derrière
  return {w, step};
}
/** écart supplémentaire entre le disque de devant et celui juste derrière (sa tranche reste bien lisible) */
const NEAR_GAP = 22;

export interface Pose { transform: string; z: number; shade: number; hidden: boolean }
/** position 3D d'un disque à la distance d du devant */
export function pose(d: number, m: CrateMetrics): Pose {
  if (d > 4.6 || d < -1.05) return {transform: "", z: 0, shade: 0, hidden: true};   // trop loin : masqué (jamais de fondu)
  if (d >= 0) {
    const ty = -(m.step * d * (1 - .045 * Math.min(d, 4)) + NEAR_GAP * Math.min(d, 1));
    const rx = -(d <= 1 ? 17 * d : 17 + (d - 1) * 2.5);          // incliné vers l'arrière : on voit la tranche
    const tz = -70 * d;
    return {transform: `translate3d(-50%,${ty.toFixed(1)}px,${tz.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg)`, z: 1000 - Math.round(d * 10), shade: Math.min(.5, d * .13), hidden: false};
  }
  const e = -d;                                                    // déjà feuilleté : bascule vers l'avant et sort par le bas
  const rx = Math.min(e, 1) * 62, ty = e * (m.w + 80), tz = e * 30;
  return {transform: `translate3d(-50%,${ty.toFixed(1)}px,${tz.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg)`, z: 1000 + Math.round(e * 10), shade: 0, hidden: false};
}

/** où s'arrêter après un lâcher : élan (vitesse en disques/s) puis calage sur le disque le plus proche */
export function settle(pos: number, velocity: number, last: number) {
  const v = Math.max(-MAX_VELOCITY, Math.min(MAX_VELOCITY, velocity));
  const projected = pos + v * .22;
  return Math.max(0, Math.min(last, Math.round(projected)));
}
/** un lancer très rapide fait défiler 3 disques au plus */
export const MAX_VELOCITY = 13;
/** au-delà des bords (avant le 1er disque, après le dernier chargé) le bac résiste */
export function resist(pos: number, last: number) {
  if (pos < 0) return pos / (1 + Math.abs(pos) * 2.5);
  if (pos > last) return last + (pos - last) / (1 + (pos - last) * 2.5);
  return pos;
}
/** pixels de glissement vertical pour passer d'un disque au suivant */
export const DRAG_PX_PER_RECORD = 110;
