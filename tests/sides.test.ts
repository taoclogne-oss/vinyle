import {describe, it, expect} from "vitest";
import {sidesOf} from "../src/features/platine/sides";

const min = (m: number) => m * 60000;
const disc = (durs: number[], d = 1, start = 0) => durs.map((m, k) => ({i: start + k, disc: d, ms: min(m)}));

describe("découpage des faces A/B", () => {
  it("coupe un disque régulier en deux moitiés égales", () => {
    const s = sidesOf(disc([4, 4, 4, 4, 4, 4, 4, 4, 4, 4]));
    expect(s.map(x => x.l)).toEqual(["A", "B"]);
    expect(s[0].idx).toEqual([0, 1, 2, 3, 4]);
    expect(s[1].idx).toEqual([5, 6, 7, 8, 9]);
  });

  it("coupe au plus près de la moitié de la DURÉE, pas du nombre de pistes", () => {
    // 10 + 10 + 10 = 30 min, puis 30 min : la face B n'a qu'une longue piste
    const s = sidesOf(disc([10, 10, 10, 30]));
    expect(s[0].idx).toEqual([0, 1, 2]);
    expect(s[1].idx).toEqual([3]);
  });

  it("met un disque de moins de 3 pistes sur une seule face", () => {
    const s = sidesOf(disc([20, 22]));
    expect(s).toEqual([{l: "A", idx: [0, 1]}]);
  });

  it("continue les lettres sur le 2e disque (C, D)", () => {
    const s = sidesOf([...disc([5, 5, 5, 5], 1, 0), ...disc([6, 6, 6, 6], 2, 4)]);
    expect(s.map(x => x.l)).toEqual(["A", "B", "C", "D"]);
    expect(s[2].idx).toEqual([4, 5]);
    expect(s[3].idx).toEqual([6, 7]);
  });

  it("compte 4 min par piste quand la durée est inconnue", () => {
    const s = sidesOf([0, 0, 0, 0, 0, 0].map((_, i) => ({i, disc: 1, ms: 0})));
    expect(s[0].idx).toEqual([0, 1, 2]);
  });

  it("garde chaque piste une seule fois, dans l'ordre (pas d'aléatoire)", () => {
    const tracks = disc([3, 7, 2, 9, 4, 5, 6, 1, 8]);
    const flat = sidesOf(tracks).flatMap(x => x.idx);
    expect(flat).toEqual(tracks.map(t => t.i));
  });
});
