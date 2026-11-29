import {describe, it, expect, beforeEach, vi} from "vitest";

async function freshStore() { vi.resetModules(); return import("../src/core/store"); }
beforeEach(() => localStorage.clear());

/* Lien de bac créé par la v18 (même algorithme) : il doit s'ouvrir à l'identique dans toutes les versions. */
const V18_LINK = "https://taoclogne-oss.github.io/vinyle/#bac=eyJuIjoiTnVpdHMgZGUgVG9reW8gw6kiLCJiIjoiVGFvIiwiaSI6W1si5bGx5LiL6YGU6YOOIiwiRm9yIFlvdSIsMTk4Ml0sWyJGZWxhIEt1dGkiLCJab21iaWUiLDE5NzZdXX0";

describe("liens de bacs (#bac=…)", () => {
  it("ouvre un lien créé par la v18", async () => {
    const st = await freshStore();
    const c = st.readCrateLink(new URL(V18_LINK).hash);
    expect(c).toEqual({name: "Nuits de Tokyo é", by: "Tao", items: [
      {a: "山下達郎", t: "For You", y0: 1982, year: 1982},
      {a: "Fela Kuti", t: "Zombie", y0: 1976, year: 1976}]});
  });

  it("aller-retour : accents, japonais, emoji", async () => {
    const st = await freshStore();
    const link = st.crateLink({name: "Été à Shibuya ☀️", by: "Tao", items: [{a: "小沢健二", t: "Life", year: 1994}, {a: "Björk", t: "Début", y0: 1993}]});
    expect(link.startsWith("https://taoclogne-oss.github.io/vinyle/#bac=")).toBe(true);
    const back = st.readCrateLink(new URL(link).hash)!;
    expect(back.name).toBe("Été à Shibuya ☀️");
    expect(back.items.map(x => [x.a, x.t, x.year])).toEqual([["小沢健二", "Life", 1994], ["Björk", "Début", 1993]]);
  });

  it("garde 40 disques au plus", async () => {
    const st = await freshStore();
    const items = Array.from({length: 55}, (_, i) => ({a: "A" + i, t: "T" + i, year: 1970}));
    const back = st.readCrateLink(new URL(st.crateLink({name: "Gros bac", by: "", items})).hash)!;
    expect(back.items.length).toBe(40);
  });

  it("un lien abîmé ou étranger ne plante pas", async () => {
    const st = await freshStore();
    expect(st.readCrateLink("#bac=%%%")).toBeNull();
    expect(st.readCrateLink("#bac=bm9wZQ")).toBeNull();
    expect(st.readCrateLink("#autre=1")).toBeNull();
    expect(st.readCrateLink(null)).toBeNull();
  });
});

describe("mes données survivent (clés « ph17: »)", () => {
  it("relit telles quelles les données d'une v18", async () => {
    const kept = [{id: "1", t: "For You", a: "Tatsuro Yamashita", year: 1982, at: 1}];
    const crates = [{id: "c1", name: "Dimanche", by: "Tao", items: [{t: "Zombie", a: "Fela Kuti"}]}];
    localStorage.setItem("ph17:side", JSON.stringify(kept));
    localStorage.setItem("ph17:crates", JSON.stringify(crates));
    localStorage.setItem("ph17:own", JSON.stringify([{t: "Spacy", a: "Tatsuro Yamashita"}]));
    localStorage.setItem("ph17:want", JSON.stringify([{t: "Variety", a: "Mariya Takeuchi", target: 40}]));
    localStorage.setItem("ph17:set", JSON.stringify({crackle: false, adv: .8, name: "Tao"}));
    localStorage.setItem("ph17:seen", JSON.stringify({"tatsuroyamashita|foryou": 123}));
    const st = await freshStore();
    expect(st.side()).toEqual(kept);
    expect(st.crates()).toEqual(crates);
    expect(st.isOwned({t: "Spacy", a: "Tatsuro Yamashita"})).toBe(true);
    expect(st.wanted()[0].target).toBe(40);
    expect(st.SET).toMatchObject({crackle: false, adv: .8, name: "Tao", showSeen: false});
    expect(st.isSeen({t: "For You (2020 Remaster)", a: "TATSURO YAMASHITA"})).toBe(true);
  });

  it("n'écrit que des clés « ph17: »", async () => {
    const st = await freshStore();
    const al = {id: "9", t: "Zombie", a: "Fela Kuti", year: 1976};
    st.toggleSide(al); st.markSeen(al); st.toggleWanted(al); st.toggleOwned(al); st.newCrate("Test", [al]);
    st.logPlay(al, {y: 1976, c: "NG", sc: "afrobeat"}); st.saveSet();
    st.saveResume({al: st.slim(al), i: 0, t: 0, side: 0, ctx: null, queue: []});
    const keys = Object.keys(localStorage);
    expect(keys.length).toBeGreaterThan(0);
    keys.forEach(k => expect(k.startsWith("ph17:")).toBe(true));
  });

  it("reprend les favoris des toutes premières versions (vb6 / vb7)", async () => {
    localStorage.setItem("vb6:fav", JSON.stringify([{t: "Fantasma", a: "Cornelius"}]));
    localStorage.setItem("vb7:wish", JSON.stringify([{t: "Fantasma", a: "Cornelius"}, {t: "Point", a: "Cornelius"}]));
    const st = await freshStore();
    expect(st.side().map(x => x.t)).toEqual(["Fantasma", "Point"]);
  });

  it("« Je l'ai en vinyle » retire le disque de la wishlist", async () => {
    const st = await freshStore();
    const al = {t: "Aqua City", a: "Omega Tribe"};
    st.toggleWanted(al); expect(st.isWanted(al)).toBe(true);
    st.toggleOwned(al); expect(st.isOwned(al)).toBe(true); expect(st.isWanted(al)).toBe(false);
  });
});

describe("passeport de la semaine", () => {
  it("compte pays, décennies et genres nouveaux de la semaine", async () => {
    const st = await freshStore();
    st.logPlay({t: "Zombie", a: "Fela Kuti"}, {y: 1976, c: "NG", sc: "afrobeat"});
    st.logPlay({t: "For You", a: "Tatsuro Yamashita"}, {y: 1982, c: "JP", sc: "citypop"});
    const w = st.weekStats();
    expect(w.n).toBe(2);
    expect(w.countries.sort()).toEqual(["JP", "NG"]);
    expect(w.decades).toEqual([1970, 1980]);
    expect(w.fresh.sort()).toEqual(["afrobeat", "citypop"]);
  });
});
