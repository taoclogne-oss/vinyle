import {describe, it, expect} from "vitest";
import {readFileSync, readdirSync} from "node:fs";
import {join} from "node:path";

/* Fluidité (60 → 120 images/s sur iPhone ProMotion) : les animations qui tournent en continu doivent rester
   sur le chemin de la carte graphique (transform, opacity) — sinon le téléphone repeint la page à chaque image. */
const files = ["src/design/style.css", ...readdirSync("src/features").flatMap(d => {
  try { return readdirSync(join("src/features", d)).filter(f => f.endsWith(".css")).map(f => join("src/features", d, f)); } catch { return []; }
})];
const css = files.map(f => readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "")).join("\n");

describe("animations fluides (carte graphique)", () => {
  it("aucune image clé n'anime une propriété qui oblige à repeindre (fond, taille, position, ombre)", () => {
    const frames = css.match(/@keyframes [\w-]+\{(?:[^{}]*\{[^}]*\})+\}/g) || [];
    expect(frames.length).toBeGreaterThan(3);
    for (const k of frames) expect(k).not.toMatch(/background|width:|height:|top:|left:|box-shadow|filter/);
  });

  it("pas de mode de fusion (mix-blend-mode) au-dessus d'un élément qui bouge", () => {
    expect(css).not.toMatch(/mix-blend-mode:(?!normal)/);
  });

  it("le bras de la platine tourne en bloc (élément <svg>), pas à l'intérieur du dessin", () => {
    expect(css).toMatch(/\.rega>\.rg-arm\{[^}]*transform:rotate\(var\(--arm\)\)/);
    expect(css).not.toMatch(/\.rg-armg\{[^}]*transform:rotate/);
  });
});
