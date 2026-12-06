import {describe, it, expect, beforeEach} from "vitest";
import {WORLD, familyOf} from "../src/data/mondial";
import {genreKeys, sceneKeys, loadContent} from "../src/i18n/content/index";
import {SCENES10} from "../src/features/discovery/curation";
import {genreById, SCENE_ORDER} from "../src/data/genres";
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
        /* genres ajoutés le 06/12 (mondial-plus) : pas d'ADN ni d'histoire en français → champs vides attendus */
        const plus = FR.get(f[0])!.a.length === 0 && !FR.get(f[0])!.o;
        if (plus) expect(f[1] && f[2] && !f[3] && !f[4], `${l} : genre ajouté ${f[0]} (nom + pays, rien d'autre)`).toBeTruthy();
        else expect(f[1] && f[2] && f[3] && f[4], `${l} : champ vide pour ${f[0]}`).toBeTruthy();
        if (!plus) expect(f[3].split(" · ").length, `${l} : ADN de ${f[0]} (même nombre de mots-clés qu'en français)`).toBe(FR.get(f[0])!.a.length);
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

describe("scènes signées traduites (lot 5)", () => {
  beforeEach(() => { localStorage.clear(); _resetLang(); });
  for (const l of ORDER) {
    it(`${l} : les 10 scènes ont nom, lieu et les 3 paragraphes d'histoire`, () => {
      const lines = PACKS[l].scenes.split("\n").filter(x => x.trim());
      expect(lines.map(x => x.split("|")[0]).sort()).toEqual([...SCENE_ORDER].sort());
      for (const line of lines) {
        const f = line.split("|"), sc = genreById.get(f[0])!.scene!;
        expect(f.length, `${l} : ${f[0]}`).toBe(3 + sc.histoire.length);
        expect(f.every(Boolean), `${l} : champ vide pour ${f[0]}`).toBe(true);
        expect(f[2].split(" · ").length, `${l} : lieu de ${f[0]}`).toBe(sc.lieu.split(" · ").length);
      }
    });
  }
  it("la scène suit la langue choisie, et revient en français", async () => {
    const s = SCENES10.find(x => x.id === "usjazz")!;
    expect(s.nom).toBe("Jazz new-yorkais");
    await setLang("en", {save: false, quiet: true});
    expect(s.nom).toBe("New York jazz"); expect(s.histoire).toHaveLength(3); expect(s.histoire[2]).toContain("Kind of Blue");
    await setLang("ja", {save: false, quiet: true});
    expect(s.lieu).toBe("ニューヨーク");
    await setLang("fr", {save: false, quiet: true});
    expect(s.nom).toBe("Jazz new-yorkais"); expect(s.histoire[0]).toMatch(/^Dans les clubs de Harlem/);
  });
  it("lecture des lignes de scènes", () => {
    expect(sceneKeys("x|Nom||a|b")).toEqual({"sc:x:n": "Nom", "sc:x:h0": "a", "sc:x:h1": "b"});
    expect(sceneKeys()).toEqual({});
  });
});
