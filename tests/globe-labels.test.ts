import {describe, it, expect, beforeEach} from "vitest";
import {COUNTRIES} from "../src/data/countries";
import {countryName, setLang, ORDER, _resetLang} from "../src/i18n/i18n";

/* noms des pays dessinés sur le globe (étiquettes « k < 30 ») : traduits par le téléphone dans chaque langue */
const SHOWN = (COUNTRIES as {c: string; name: string; k: number}[]).filter(c => c.k < 30);

describe("noms de pays du globe dans la langue choisie", () => {
  beforeEach(() => { localStorage.clear(); _resetLang(); });
  it("en français : le nom d'origine, inchangé", () => {
    for (const c of SHOWN) expect(countryName(c.c, c.name)).toBe(c.name);
  });
  it("dans les 5 autres langues : un vrai nom (jamais un code ISO), quasiment tous traduits", async () => {
    for (const l of ORDER) {
      await setLang(l, {save: false, quiet: true});
      let same = 0;
      for (const c of SHOWN) {
        const n = countryName(c.c, c.name);
        expect(n).not.toBe(c.c); expect(n.length).toBeGreaterThan(1);   // « 日本 » fait 2 signes
        if (n === c.name) same++;
      }
      expect(same / SHOWN.length).toBeLessThan(l === "ja" ? 0.02 : 0.6);   // les noms identiques (Chili, Japon en anglais…) restent possibles
    }
  });
  it("quelques repères", async () => {
    await setLang("en", {save: false, quiet: true});
    expect(countryName("DE", "Allemagne")).toBe("Germany");
    expect(countryName("UK", "Royaume-Uni")).toBe("United Kingdom");
    await setLang("ja", {save: false, quiet: true});
    expect(countryName("JP", "Japon")).toBe("日本");
  });
});
