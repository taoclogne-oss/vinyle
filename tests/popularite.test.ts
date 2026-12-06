import {describe, it, expect} from "vitest";
import {POPULARITE, popularite, rarete} from "../src/data/mondial-popularite";
import {WORLD} from "../src/data/mondial";

describe("popularité des genres mondiaux (fichier généré)", () => {
  it("chaque genre (394 + ajoutés) a une note de 0 à 100, et rien d'autre", () => {
    expect(POPULARITE.size).toBe(WORLD.length);
    for (const g of WORLD) {
      const p = POPULARITE.get(g.id)!; expect(p).toBeTruthy();
      expect(p.pop).toBeGreaterThanOrEqual(0); expect(p.pop).toBeLessThanOrEqual(100);
      expect(["wd", "w", "d", "-"]).toContain(p.src);
    }
  });
  it("la note vient des mesures publiques : sans aucune mesure, le genre est classé rare (0)", () => {
    for (const p of POPULARITE.values()) {
      if (p.src === "-") expect(p.pop).toBe(0);
      if (p.src.includes("w")) expect(p.langs).not.toBeNull();
      if (p.src.includes("d")) expect(p.fans).not.toBeNull();
    }
  });
  it("les notes s'étalent vraiment (de très rare à très connu)", () => {
    const pops = [...POPULARITE.values()].map(p => p.pop);
    expect(Math.min(...pops)).toBeLessThanOrEqual(5); expect(Math.max(...pops)).toBeGreaterThanOrEqual(95);
  });
  it("rareté = 100 − popularité ; genre inconnu : rare", () => {
    const id = WORLD[0].id;
    expect(rarete(id)).toBe(100 - popularite(id));
    expect(popularite("genre-qui-n-existe-pas")).toBe(0);
  });
});
