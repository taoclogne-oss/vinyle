import {describe, it, expect} from "vitest";
import {readFileSync} from "node:fs";
import {join} from "node:path";
import * as CUR from "../src/features/discovery/curation";
import * as ART from "../src/data/artists";
import {GENRE_SHEETS, SCENE_ORDER, genreById} from "../src/data/genres";

/* Instantané des données de la v18 (avant le passage aux fiches genre) : l'app doit lire EXACTEMENT les mêmes données. */
const V18 = JSON.parse(readFileSync(join(process.cwd(), "tests/fixtures/catalogue-v18.json"), "utf8"));
const plain = (x: unknown) => JSON.parse(JSON.stringify(x));

describe("fiches genre : aucune donnée perdue ni modifiée", () => {
  it("les 10 scènes de l'Atlas sont identiques (Sélection, histoire, lieux, couleurs, décennies)", () => {
    expect(plain(CUR.SCENES10)).toEqual(V18.SCENES10);
    expect(CUR.DECADES).toEqual(V18.DECADES);
    expect(CUR.CURATEUR).toEqual(V18.CURATEUR);
  });
  it("le catalogue des genres est identique (les listes d'artistes, elles, évoluent volontairement)", () => {
    expect(plain(ART.GENRES)).toEqual(V18.GENRES);
    expect(ART.ARTISTS.length).toBeGreaterThan(V18.ARTISTS.length);           // +115 vérifiés, −37 hors genre
    expect(ART.MOODS).toEqual(V18.MOODS); expect(ART.TIERS).toEqual(V18.TIERS);
    expect(ART.FORMATS).toEqual(V18.FORMATS); expect(ART.COUNTRY).toEqual(V18.COUNTRY);
  });
});

describe("format des fiches genre", () => {
  it("une fiche par genre, identifiants uniques, chaque scène de l'Atlas a sa fiche", () => {
    const ids = GENRE_SHEETS.map(g => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    SCENE_ORDER.forEach(id => expect(genreById.get(id)?.scene).toBeTruthy());
  });
  it("chaque ligne d'artiste est bien formée (Nom | décennies | pays | rareté | ambiances | nom japonais)", () => {
    for (const g of GENRE_SHEETS) for (const line of g.artistes.trim().split("\n").filter(Boolean)) {
      const [n, dec, c, tier, m = ""] = line.split("|");
      expect(n.trim().length, g.id + " : " + line).toBeGreaterThan(0);
      expect(dec, g.id + " : " + line).toMatch(/^[0-9]+$/);
      expect(c, g.id + " : " + line).toMatch(/^[A-Z]{2}$/);
      expect(tier, g.id + " : " + line).toMatch(/^[123]$/);
      expect(m, g.id + " : " + line).toMatch(/^[ngim]*$/);
    }
  });
  it("chaque disque de la Sélection a artiste, titre et année plausibles", () => {
    for (const g of GENRE_SHEETS) for (const d of g.scene?.selection || []) {
      expect(typeof d[0] === "string" && d[0].length > 0).toBe(true);
      expect(typeof d[1] === "string" && d[1].length > 0).toBe(true);
      expect(d[2]).toBeGreaterThanOrEqual(1900); expect(d[2]).toBeLessThanOrEqual(2030);
    }
  });
});
