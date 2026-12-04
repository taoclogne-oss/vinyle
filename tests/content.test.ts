import {describe, it, expect, beforeEach} from "vitest";
import {WORLD, familyOf} from "../src/data/mondial";
import {genreKeys, loadContent} from "../src/i18n/content/index";
import {setLang, ORDER, _resetLang} from "../src/i18n/i18n";
import * as en from "../src/i18n/content/en"; import * as es from "../src/i18n/content/es"; import * as de from "../src/i18n/content/de";
import * as itl from "../src/i18n/content/it"; import * as ja from "../src/i18n/content/ja";

const PACKS = {en, es, de, it: itl, ja};
const FR = new Map(WORLD.map(g => [g.id, {n: g.nom, v: g.ville, a: g.adn, o: g.origine}]));

describe("fiches des genres traduites (lot 5)", () => {
  beforeEach(() => { localStorage.clear(); _resetLang(); });
  for (const l of ORDER) {
    it(`${l} : chaque genre a son nom, sa ville, son ADN et son origine ; lignes bien formées`, () => {
      const seen = new Set<string>();
      for (const block of PACKS[l].genres) for (const line of block.split("\n")) {
        if (!line.trim()) continue;
        const f = line.split("|");
        expect(f.length, `${l} : ${line}`).toBe(5);
        expect(FR.has(f[0]), `${l} : genre inconnu ${f[0]}`).toBe(true);
        expect(seen.has(f[0]), `${l} : ${f[0]} en double`).toBe(false); seen.add(f[0]);
        expect(f[1] && f[2] && f[3] && f[4], `${l} : champ vide pour ${f[0]}`).toBeTruthy();
        expect(f[3].split(" · ").length, `${l} : ADN de ${f[0]} (même nombre de mots-clés qu'en français)`).toBe(FR.get(f[0])!.a.length);
      }
      const missing = [...FR.keys()].filter(id => !seen.has(id));
      expect(missing, `${l} : genres sans traduction`).toEqual([]);
    });
  }
  it("le genre s'affiche dans la langue choisie, et revient en français", async () => {
    const g = WORLD.find(x => x.id === "jjazz")!;
    expect(g.nom).toBe("Jazz japonais");
    await setLang("ja", {save: false, quiet: true});
    expect(g.nom).toBe("日本のジャズ"); expect(g.ville).toBe("東京"); expect(g.adn[2]).toBe("ジャズ喫茶");
    expect(familyOf("jazz")![1]).not.toBe("Jazz & improvisation");
    await setLang("fr", {save: false, quiet: true});
    expect(g.nom).toBe("Jazz japonais"); expect(familyOf("jazz")![1]).toBe("Jazz & improvisation");
  });
  it("lecture des lignes : un champ vide garde le français", async () => {
    expect(genreKeys(["x|Nom||a · b|Texte"])).toEqual({"g:x:n": "Nom", "g:x:a": "a · b", "g:x:o": "Texte"});
    expect(Object.keys((await loadContent("en"))!).length).toBeGreaterThan(300);
  });
});
