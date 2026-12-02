/* =====================================================================
   BAC DE DISQUAIRE EN 3D (vue plongeante) — positions et geste, sans dépendance à l'écran.
   · `pos` = position de lecture dans le bac (0, 1, 2… ; 1,4 = entre le 2e et le 3e disque).
   · d = index − pos : d ≥ 0 → disque derrière (plus haut, plus loin, penché vers le fond du bac) ;
     d < 0 → disque déjà feuilleté, qui bascule à plat vers toi puis disparaît.
   · Tirer vers le bas = feuilleter ; pousser vers le haut = revenir.
   · Règle d'or : TOUT tient dans le bac (rien n'est coupé en haut), et chaque disque de derrière
     montre sa tranche entière (titre + artiste). Vérifié par le calcul de projection ci-dessous,
     le même que celui du navigateur (perspective CSS de .bin dans bac.css).
   ===================================================================== */

/* ---------- constantes partagées avec bac.css (à garder identiques) ---------- */
/** .bin { perspective } */
export const PERSPECTIVE = 1100;
/** .bin { perspective-origin: 50% -12% } : l'œil est au-dessus du bac */
export const ORIGIN_Y = -.12;
/** .rec { bottom } : marge sous le disque de devant */
export const PAD = 18;
/** .rec-top { height } : la tranche (titre + artiste) */
export const BAND = 38;

/* ---------- réglages du rendu ---------- */
/** inclinaison (degrés) des disques de derrière : le haut part vers le fond du bac */
export const LEAN = 16;
/** profondeur (px) entre deux disques */
const DEPTH = 56;
/** écart supplémentaire entre le disque de devant et le premier derrière */
const NEAR_GAP = 12;
/** marge minimale en haut du bac : aucune pochette ne touche l'en-tête */
export const TOP_MARGIN = 6;
/** hauteur visible minimale de chaque disque de derrière : la tranche entière + un liseré de pochette */
export const SHOW_MIN = BAND + 8;
/** pas maximal entre deux disques (au-delà, le bac paraît vide) */
const STEP_MAX = 72;
/** taille des pochettes (px) */
export const W_MIN = 150, W_MAX = 340;
/** le disque feuilleté est à plat (donc invisible) après cette fraction de geste */
export const FLIP_END = .6;
/** angle (degrés) atteint par le disque feuilleté : à plat, vu par la tranche */
const FLIP_ANGLE = 88;

export interface CrateMetrics {
  /** largeur des pochettes (px) */
  w: number;
  /** pas vertical entre deux disques (px, avant perspective) */
  step: number;
  /** nombre de disques visibles derrière celui de devant (3 si la place le permet, sinon 2, sinon 1) */
  back: number;
  /** hauteur du bac (px) */
  H: number;
}
interface Slot { ty: number; tz: number; rx: number }

/** emplacement d'un disque à la distance d ≥ 0 du devant (d fractionnaire pendant un geste) */
function slot(d: number, step: number): Slot {
  return {ty: -(step * d + NEAR_GAP * Math.min(d, 1)), tz: -DEPTH * d, rx: LEAN * Math.min(d, 1)};
}

/**
 * Ordonnée À L'ÉCRAN (px depuis le haut du bac) d'un point du disque situé à `s` px au-dessus de son bord bas,
 * pour une transformation translate3d(-50%, ty, tz) rotateX(rx) autour du bord bas (transform-origin 50% 100%),
 * avec la perspective de .bin. Même calcul que le navigateur.
 */
export function screenY(H: number, ty: number, tz: number, rxDeg: number, s: number): number {
  const a = rxDeg * Math.PI / 180;
  const y = H - PAD + ty - s * Math.cos(a);        // rotateX (repère CSS : y vers le bas) puis translation
  const z = tz - s * Math.sin(a);                  // z > 0 = vers toi (grossit), z < 0 = vers le fond (rapetisse)
  const oy = ORIGIN_Y * H;
  return oy + (y - oy) * PERSPECTIVE / (PERSPECTIVE - z);
}
/** haut de la tranche, à l'écran, du disque posé à la distance d ≥ 0 */
export function topAt(d: number, m: CrateMetrics): number {
  const p = slot(d, m.step);
  return screenY(m.H, p.ty, p.tz, p.rx, BAND + m.w);
}

/** tout le bac tient-il (le disque le plus au fond reste sous la marge du haut) ? */
const fits = (m: CrateMetrics, margin = TOP_MARGIN) => topAt(m.back, m) >= margin;
/** chaque disque de derrière montre-t-il sa tranche entière ? */
function readable(m: CrateMetrics) {
  for (let d = 0; d < m.back; d++) if (topAt(d, m) - topAt(d + 1, m) < SHOW_MIN) return false;
  return true;
}

/**
 * Taille des pochettes, pas et nombre de disques visibles selon la place disponible.
 * Ordre de priorité : 3 disques lisibles derrière (pochettes ≥ 180 px), sinon 2, sinon 1 ;
 * à nombre égal, les plus grandes pochettes possibles ; la place restante aère le bac.
 */
export function metrics(binW: number, binH: number): CrateMetrics {
  if (!(binW > 0) || !(binH > 0)) return metrics(393, 520);     // pas encore mesuré : gabarit iPhone
  const wMax = Math.round(Math.max(W_MIN, Math.min(binW * .8, W_MAX)));
  const tries: [number, number][] = [[3, 180], [2, W_MIN], [1, 100], [0, 60]];
  for (const [back, wMin] of tries) {
    for (let w = wMax; w >= Math.min(wMin, wMax); w -= 2) {
      let m: CrateMetrics | null = null;
      for (let step = BAND; step <= STEP_MAX; step++) { const c = {w, step, back, H: binH}; if (readable(c)) { m = c; break; } }
      if (!m || !fits(m)) continue;
      /* place en trop : on espace un peu plus les disques (on voit davantage de chaque pochette) */
      while (m.step < STEP_MAX && fits({...m, step: m.step + 1}, TOP_MARGIN + 8)) m = {...m, step: m.step + 1};
      return m;
    }
  }
  /* écran minuscule (paysage…) : le disque de devant seul, à la taille qui tient */
  return {w: Math.max(40, Math.floor(binH - PAD - BAND - TOP_MARGIN)), step: SHOW_MIN, back: 0, H: binH};
}

export interface Pose { transform: string; z: number; shade: number; hidden: boolean }
const HIDDEN: Pose = {transform: "", z: 0, shade: 0, hidden: true};
const tf = (ty: number, tz: number, rx: number) => `translate3d(-50%,${ty.toFixed(1)}px,${tz.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg)`;

/** position 3D d'un disque à la distance d du devant */
export function pose(d: number, m: CrateMetrics): Pose {
  if (d <= -FLIP_END || d >= m.back + 1) return HIDDEN;           // à plat, ou au fond derrière les autres : masqué
  if (d >= 0) {
    const near = Math.min(d, m.back), p = slot(near, m.step);
    let {ty, tz} = p, shade = Math.min(.42, near * .12);
    if (d > m.back) {
      /* le disque qui arrive au fond attend caché derrière le dernier visible, puis en sort quand celui-ci avance
         (jamais d'apparition d'un coup) */
      const u = d - m.back; ty += u * m.step * .9; tz -= u * 30; shade = Math.min(.6, shade + u * .2);
    }
    return {transform: tf(ty, tz, p.rx), z: 1000 - Math.round(d * 10), shade, hidden: false};
  }
  /* déjà feuilleté : il bascule vers toi autour de son bord bas jusqu'à être à plat (vu par la tranche, donc invisible),
     en descendant un peu. L'angle suit le doigt mais part vite (courbe douce à l'arrivée) : la pochette suivante est libérée tôt. */
  const e = -d, k = e / FLIP_END;
  return {transform: tf(e * 40, 0, -flipAngle(k)), z: 1000 + Math.round(e * 10), shade: Math.min(.35, k * .35), hidden: false};
}
const flipAngle = (k: number) => FLIP_ANGLE * (1 - (1 - Math.min(1, k)) ** 2);
/** haut à l'écran d'un disque feuilleté de la fraction e (0 → FLIP_END) : pour les tests de recouvrement */
export function flipTop(e: number, m: CrateMetrics): number {
  return screenY(m.H, e * 40, 0, -flipAngle(e / FLIP_END), BAND + m.w);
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

/**
 * Calage après le lâcher : ressort amorti au plus juste (pas de rebond), qui PART DE LA VITESSE DU DOIGT
 * (pas de cassure entre le geste et l'animation). x = écart à la cible (disques), v = vitesse (disques/s), dt en s.
 */
export const SPRING_OMEGA = 24;
export function springStep(x: number, v: number, dt: number, w = SPRING_OMEGA): [number, number] {
  const e = Math.exp(-w * dt), c = v + w * x;
  return [(x + c * dt) * e, (v - w * c * dt) * e];
}
