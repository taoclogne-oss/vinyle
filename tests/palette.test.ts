import {describe, it, expect, beforeEach} from "vitest";
import {applyPalette} from "../src/app/palette";
import {readFileSync} from "node:fs";

beforeEach(() => {
  document.documentElement.removeAttribute("data-pal");
  document.head.innerHTML = '<meta name="theme-color" content="#09090B">';
  localStorage.clear();
});

describe("prototypes de couleurs (?palette=)", () => {
  it("le lien choisit la palette et la couleur de la barre du navigateur, sans rien enregistrer", () => {
    expect(applyPalette("?palette=nuit")).toBe("nuit");
    expect(document.documentElement.dataset.pal).toBe("nuit");
    expect(document.querySelector('meta[name="theme-color"]')!.getAttribute("content")).toBe("#0B1036");
    expect(localStorage.length).toBe(0);                                             // aucune clé ph17: touchée
  });

  it("sans paramètre, ou avec un nom inconnu, l'app garde ses couleurs", () => {
    expect(applyPalette("")).toBeNull();
    expect(applyPalette("?palette=<script>")).toBeNull();
    expect(document.documentElement.hasAttribute("data-pal")).toBe(false);
  });

  it("chaque palette existe dans les jetons ; en thème clair l'Atlas reste sombre (globe intact)", () => {
    const css = readFileSync("src/design/tokens.css", "utf8");
    for (const p of ["nuit", "galerie"]) expect(css).toContain(`html[data-pal=${p}]{`);
    expect(css).toMatch(/--cop:#FF6B1F;/);                                            // « Coucher de soleil » = la base
    expect(css).toMatch(/html\[data-pal=galerie\] #v-atlas\{--bg:#09090B/);
  });
});
