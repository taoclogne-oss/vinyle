import {describe, it, expect} from "vitest";
import {readFileSync} from "node:fs";
import {geoOrthographic, geoDistance} from "d3-geo";
import {mesh} from "topojson-client";
import {indexLines, linesInView, viewAngle, LINE_CHUNK} from "../src/features/atlas/globe-math";

/* Fluidité du globe : on ne dessine que les morceaux de frontières/côtes qui peuvent être à l'écran.
   Garantie testée ici : AUCUN point visible n'est jamais écarté (le rendu reste identique). */
const topo = JSON.parse(readFileSync("public/geo/countries-50m.json", "utf8"));
const o = topo.objects.countries;
const borders = mesh(topo, o, (a: unknown, b: unknown) => a !== b) as GeoJSON.MultiLineString;
const coast = mesh(topo, o, (a: unknown, b: unknown) => a === b) as GeoJSON.MultiLineString;
const W = 393, H = 852, CY = H * .44, R0 = Math.min(W * .47, H * .37);

/* petit générateur pseudo-aléatoire reproductible */
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

describe("globe : seuls les tracés visibles sont dessinés, sans rien perdre", () => {
  const lines = [...indexLines(borders), ...indexLines(coast)];

  it("les longs tracés sont coupés en morceaux qui se touchent bout à bout", () => {
    expect(lines.every(l => l.coords.length <= LINE_CHUNK)).toBe(true);
    const total = (ml: GeoJSON.MultiLineString) => ml.coordinates.reduce((s, c) => s + c.length, 0);
    const kept = lines.reduce((s, l) => s + l.coords.length, 0);
    expect(kept).toBeGreaterThanOrEqual(total(borders) + total(coast));      // rien de perdu (quelques points en double aux raccords)
  });

  it("sur 16 vues au hasard (vue globale et zooms), tout point visible à l'écran est dans un morceau gardé", () => {
    let lost = 0, checked = 0;
    for (let n = 0; n < 16; n++) {
      const lon = rnd() * 360 - 180, lat = rnd() * 150 - 75, k = n % 4 === 0 ? 1 : 1 + rnd() * 20, s = R0 * k;
      const proj = geoOrthographic().translate([W / 2, CY]).scale(s).rotate([-lon, -lat, 0]).clipAngle(90);
      const keptSet = new Set(linesInView(lines, [lon, lat], viewAngle(s, W, H, CY)).coordinates);
      for (const l of lines) {
        if (keptSet.has(l.coords)) continue;
        for (const q of l.coords) {
          const ll = q as [number, number];
          if (geoDistance([lon, lat], ll) >= Math.PI / 2) continue;           // face cachée : jamais dessinée
          const p = proj(ll)!; checked++; if (p[0] >= 0 && p[0] <= W && p[1] >= 0 && p[1] <= H) lost++;
        }
      }
    }
    expect(lost).toBe(0);                                                       // aucun point visible écarté
    expect(checked).toBeGreaterThan(1000);                                      // (le test a bien regardé des points)
  }, 60000);

  it("au zoom, on dessine une petite partie des tracés (c'est là que le globe ramait)", () => {
    const s = R0 * 12, kept = linesInView(lines, [139.7, 35.7], viewAngle(s, W, H, CY)).coordinates.length;
    expect(kept / lines.length).toBeLessThan(.15);
  });
});
