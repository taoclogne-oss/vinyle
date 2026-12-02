import {describe, it, expect} from "vitest";
import {metrics, pose, topAt, flipTop, screenY, springStep, BAND, TOP_MARGIN, SHOW_MIN, FLIP_END, PAD, type CrateMetrics} from "../src/features/bac/crate3d";

/* largeurs d'iPhone courantes × hauteurs de bac possibles (Safari avec barres, mini-lecteur, app installée…) */
const WIDTHS = [320, 360, 375, 393, 430];
const HEIGHTS: number[] = []; for (let h = 200; h <= 780; h += 20) HEIGHTS.push(h);
const ALL: CrateMetrics[] = WIDTHS.flatMap(w => HEIGHTS.map(h => metrics(w, h)));

describe("bac 3D : tout tient à l'écran", () => {
  it("le disque le plus au fond ne dépasse jamais en haut du bac (plus jamais de pochette coupée)", () => {
    for (const m of ALL) {
      for (let d = 0; d <= m.back; d++) expect(topAt(d, m)).toBeGreaterThanOrEqual(TOP_MARGIN - .5);
    }
  });
  it("chaque disque de derrière montre sa tranche entière (titre + artiste)", () => {
    for (const m of ALL) for (let d = 0; d < m.back; d++) expect(topAt(d, m) - topAt(d + 1, m)).toBeGreaterThanOrEqual(SHOW_MIN - .5);
  });
  it("le disque de devant est entier dans le bac", () => {
    for (const m of ALL) { expect(topAt(0, m)).toBeGreaterThanOrEqual(TOP_MARGIN - .5); expect(m.H - PAD).toBeLessThanOrEqual(m.H); }
  });
  it("iPhone 15 Pro : grande pochette et 3 disques derrière, même dans Safari avec ses barres", () => {
    const app = metrics(393, 553), safari = metrics(393, 432);
    expect(app.back).toBe(3); expect(app.w).toBeGreaterThan(250); expect(app.w).toBeLessThanOrEqual(340);
    expect(safari.back).toBe(3); expect(safari.w).toBeGreaterThanOrEqual(180);
  });
  it("écran très court (Safari + mini-lecteur + app installée) : on montre moins de disques derrière plutôt que de couper", () => {
    const m = metrics(393, 247);
    expect(m.back).toBeGreaterThanOrEqual(1); expect(m.back).toBeLessThan(3);
    expect(topAt(m.back, m)).toBeGreaterThanOrEqual(TOP_MARGIN - .5);
  });
  it("pas encore mesuré : gabarit iPhone par défaut (jamais de bac vide)", () => {
    const m = metrics(0, 0); expect(m.back).toBe(3); expect(m.w).toBeGreaterThanOrEqual(180);
  });
});

describe("bac 3D : pendant le feuilletage", () => {
  const m = metrics(393, 432);
  it("aucune tranche ne passe sous celle de devant, à chaque instant du geste", () => {
    for (let f = 0; f < 1; f += .05) {
      /* disques visibles (hors celui qui arrive au fond, caché derrière, et celui qui bascule) */
      const ds: number[] = []; for (let k = 0; k <= m.back; k++) { const d = k - f; if (d >= 0 && d <= m.back) ds.push(d); }
      for (let j = 0; j + 1 < ds.length; j++) {
        const a = ds[j], b = ds[j + 1];
        const pa = pose(a, m), pb = pose(b, m); expect(pa.hidden || pb.hidden).toBe(false);
        expect(topAt(a, m) - topAt(b, m)).toBeGreaterThanOrEqual(BAND - 1);
      }
    }
  });
  it("le disque qui arrive au fond sort de derrière le dernier, sans apparaître d'un coup", () => {
    expect(pose(m.back + 1, m).hidden).toBe(true);
    const occluderTop = topAt(m.back, m);
    /* juste avant d'être masqué, il est entièrement caché derrière le dernier disque visible */
    const p = pose(m.back + .98, m); expect(p.hidden).toBe(false);
    const ty = +/translate3d\(-50%,(-?[\d.]+)px,(-?[\d.]+)px\) rotateX\((-?[\d.]+)deg\)/.exec(p.transform)![1];
    const tz = +/translate3d\(-50%,(-?[\d.]+)px,(-?[\d.]+)px\)/.exec(p.transform)![2];
    const rx = +/rotateX\((-?[\d.]+)deg\)/.exec(p.transform)![1];
    expect(screenY(m.H, ty, tz, rx, BAND + m.w)).toBeGreaterThan(occluderTop + 2);
  });
  it("le disque feuilleté bascule à plat vers toi, libère vite la pochette suivante, puis disparaît", () => {
    expect(pose(-FLIP_END / 2, m).transform).toMatch(/rotateX\(-/);           // vers toi
    expect(pose(-FLIP_END, m).hidden).toBe(true);                             // à plat : invisible
    /* à mi-bascule, il ne couvre plus que le bas de la pochette suivante (moins de 40 % de sa hauteur) */
    const nextTop = topAt(1 - FLIP_END / 2, m), nextBottom = m.H - PAD, cover = nextBottom - (nextTop + BAND);
    const covered = Math.max(0, nextBottom - flipTop(FLIP_END / 2, m));
    expect(covered / cover).toBeLessThan(.4);
  });
  it("devant : la pochette est bien de face", () => {
    expect(pose(0, m).transform).toContain("rotateX(0.00deg)");
    expect(pose(1, m).transform).toMatch(/rotateX\(16\.00deg\)/);              // derrière : penché vers le fond
    expect(pose(0, m).z).toBeGreaterThan(pose(1, m).z);
  });
});

describe("calage après le lâcher", () => {
  it("part de la vitesse du doigt (pas de cassure), sans rebond, et s'arrête sur le disque visé", () => {
    let x = -1, v = 6;                                                        // 1 disque avant la cible, lancé vers elle
    const [x1] = springStep(x, v, 1 / 120); expect(x1).toBeGreaterThan(x + 6 / 120 * .9);   // continue à la vitesse du doigt
    let crossed = false;
    for (let t = 0; t < 1; t += 1 / 60) { [x, v] = springStep(x, v, 1 / 60); if (x > .002) crossed = true; }
    expect(Math.abs(x)).toBeLessThan(.002); expect(crossed).toBe(false);
  });
});
