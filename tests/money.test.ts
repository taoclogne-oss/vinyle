import {describe, it, expect} from "vitest";
import {appleAff, affiliateOn, supportUrl} from "../src/features/money/money";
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
