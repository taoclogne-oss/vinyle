import {describe, it, expect} from "vitest";
import {appleAff, affiliateOn, supportUrl, shopAff, amazonTag, amazonUrl, anyAffiliate} from "../src/features/money/money";
import {APPLE_AFFILIATE, SUPPORT_URL} from "../src/features/money/config";
import {listenUrl} from "../src/features/platine/listen-out";

/* point 7 : dons + affiliation — éteints tant que la config est vide */
describe("dons et affiliation", () => {
  it("livré éteint : aucun jeton, aucune page de dons, liens Apple inchangés", () => {
    expect(APPLE_AFFILIATE).toBe(""); expect(SUPPORT_URL).toBe("");
    expect(affiliateOn()).toBe(false); expect(supportUrl()).toBeNull();
    const u = "https://music.apple.com/fr/album/kind-of-blue/268443092";
    expect(appleAff(u)).toBe(u);
    expect(listenUrl("apple", {a: "Miles Davis", t: "So What", url: u})).toBe(u);
  });
  it("avec un jeton : ajouté aux seuls liens Apple Music, une seule fois", () => {
    const u = "https://music.apple.com/fr/album/kind-of-blue/268443092?i=268443097";
    const a = appleAff(u, "1l3vabc");
    expect(new URL(a).searchParams.get("at")).toBe("1l3vabc");
    expect(new URL(a).searchParams.get("i")).toBe("268443097");
    expect(appleAff(a, "1l3vabc")).toBe(a);
    expect(appleAff("https://www.deezer.com/album/1", "1l3vabc")).toBe("https://www.deezer.com/album/1");
    expect(appleAff(u, "pas un jeton !")).toBe(u);
  });
  it("page de dons : https seulement", () => {
    expect(supportUrl("https://ko-fi.com/exemple")).toBe("https://ko-fi.com/exemple");
    expect(supportUrl("http://ko-fi.com/exemple")).toBeNull();
    expect(supportUrl("javascript:alert(1)")).toBeNull();
  });
});

describe("enseignes affiliées (point 6)", () => {
  const off = {affid: "", merchants: {Fnac: ""}, amazon: ""};
  const on = {affid: "123456", merchants: {Fnac: "12665", Cultura: ""}, amazon: "tuneaway-21"};
  it("éteint : liens inchangés, pas d'Amazon", () => {
    const u = "https://www.fnac.com/SearchResult/ResultList.aspx?Search=a";
    expect(shopAff("Fnac", u, off)).toBe(u);
    expect(amazonTag(off)).toBeNull();
    expect(anyAffiliate(off)).toBe(false);
  });
  it("allumé : lien Awin pour l'enseigne configurée seulement", () => {
    const u = "https://www.fnac.com/SearchResult/ResultList.aspx?Search=a b";
    expect(shopAff("Fnac", u, on)).toBe("https://www.awin1.com/cread.php?awinmid=12665&awinaffid=123456&ued=" + encodeURIComponent(u));
    expect(shopAff("Cultura", "https://www.cultura.com/x", on)).toBe("https://www.cultura.com/x");
    expect(shopAff("Fnac", "javascript:alert(1)", on)).toBe("javascript:alert(1)");
    expect(amazonTag(on)).toBe("tuneaway-21");
    expect(amazonUrl("Air Moon Safari", "tuneaway-21")).toContain("&tag=tuneaway-21");
    expect(anyAffiliate(on)).toBe(true);
    expect(amazonTag({...on, amazon: "x\"<"})).toBeNull();
  });
});
