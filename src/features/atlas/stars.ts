/* ÉTOILES : trois couches (petites et nombreuses → grosses et rares), qui scintillent et dérivent lentement
   avec un léger effet de parallaxe quand on tourne le globe. Tirage déterministe (même ciel à chaque ouverture). */
const TAU = Math.PI * 2;
interface Star { x: number; y: number; r: number; a: number; f: number; p: number; c: string }
export interface StarLayer { sp: number; par: number; tw: number; s: Star[] }

export function makeStars(w: number, h: number): StarLayer[] {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, A = w * h;
  const mkL = (n: number, r0: number, r1: number, a0: number, a1: number, sp: number, par: number, tw: number): StarLayer => ({sp, par, tw,
    s: Array.from({length: Math.round(n)}, () => ({x: rnd() * w, y: rnd() * h, r: r0 + rnd() * rnd() * (r1 - r0), a: a0 + rnd() * (a1 - a0), f: .3 + rnd() * 1.4, p: rnd() * TAU, c: rnd() < .12 ? "#ffd9a8" : rnd() < .2 ? "#bcd2ff" : "#eef2ff"}))});
  return [mkL(A / 1500, .25, .6, .18, .5, .0016, .05, .25), mkL(A / 7000, .5, 1.05, .3, .75, .0034, .12, .45), mkL(A / 26000, .9, 1.6, .5, .95, .0062, .22, .7)];
}

export function drawStars(c: CanvasRenderingContext2D, layers: StarLayer[], o: {w: number; h: number; dpr: number; t: number; lon: number; lat: number}) {
  const {w, h, t} = o; c.setTransform(o.dpr, 0, 0, o.dpr, 0, 0); c.clearRect(0, 0, w, h);
  for (const L of layers) {
    const ox = t * L.sp * 60 + o.lon * L.par * 3, oy = o.lat * L.par * 1.5;
    for (const s of L.s) {
      let x = (s.x - ox) % w; if (x < 0) x += w; let y = (s.y + oy) % h; if (y < 0) y += h;
      const tw = 1 - L.tw * .5 + L.tw * .5 * Math.sin(t * s.f + s.p);
      c.globalAlpha = s.a * tw; c.fillStyle = s.c; c.beginPath(); c.arc(x, y, s.r, 0, TAU); c.fill();
    }
  }
  c.globalAlpha = 1;
}
