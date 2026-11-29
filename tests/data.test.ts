import {describe, it, expect, beforeEach, afterEach, vi} from "vitest";

beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

type Disco = {cleanDiscography(l: object[]): {t: string; year: number | null}[]; loadArtist(a: object, prio?: number): Promise<{t: string; year: number | null; cc?: string; src?: string}[]>};
async function data() { vi.resetModules(); return await import("../src/services/data") as unknown as Disco; }

describe("identité exacte des artistes (plus d'homonymes)", () => {
  it("« Omega Tribe » n'attrape plus « Omega » (hard rock), « Happy End » plus « Happy Mondays »", async () => {
    vi.resetModules();
    const {nameOk} = await import("../src/services/data") as unknown as {nameOk(f: string, a: {n: string; ja?: string | null}): boolean};
    expect(nameOk("Omega", {n: "Omega Tribe"})).toBe(false);
    expect(nameOk("Happy Mondays", {n: "Happy End"})).toBe(false);
    expect(nameOk("Omega Tribe", {n: "Omega Tribe"})).toBe(true);
    expect(nameOk("山下達郎", {n: "Tatsuro Yamashita", ja: "山下達郎"})).toBe(true);          // nom japonais exact : oui
    expect(nameOk("山下久美子", {n: "Tatsuro Yamashita", ja: "山下達郎"})).toBe(false);        // autre nom japonais : non (avant : accepté d'office)
    expect(nameOk("Kiyotaka Sugiyama & Omega Tribe", {n: "Kiyotaka Sugiyama"})).toBe(true);  // premier crédité
    expect(nameOk("Various Artists", {n: "Anri"})).toBe(false);
  });
});

describe("discographie complète d'un artiste", () => {
  it("garde albums et EP, écarte singles, compilations, best-of et doublons remastérisés", async () => {
    const {cleanDiscography} = await data();
    const out = cleanDiscography([
      {t: "For You", a: "X", year: 1982, fmt: "album"},
      {t: "For You (2020 Remaster)", a: "X", year: 2020, fmt: "album"},
      {t: "Greatest Hits", a: "X", year: 1990, fmt: "album"},
      {t: "Sparkle", a: "X", year: 1982, fmt: "single"},
      {t: "Spacy", a: "X", year: 1977, fmt: "album"},
      {t: "Ride on Time EP", a: "X", year: 1980, fmt: "ep"}
    ]);
    expect(out.map(x => x.t)).toEqual(["Spacy", "Ride on Time EP", "For You"]);   // du plus ancien au plus récent
  });

  it("reconnaît aussi les compilations en espagnol, portugais, français et italien", async () => {
    const {cleanDiscography} = await data();
    const out = cleanDiscography(["15 Grandes Éxitos de Carlos Gardel", "80 Años Sin Gardel", "The Great Carlos Gardel, Vol. 6", "O Melhor de Cartola",
      "Le meilleur de Barbara", "Intégrale", "Il meglio di Mina", "Su Obra Integral, Vol. 1", "Le Créateur Du Tango Argentin - 20 Succès", "Inigualable"].map((t, i) => ({t, a: "X", year: 1950 + i, fmt: "album"})));
    expect(out.map(x => x.t)).toEqual(["Inigualable"]);
  });

  it("artiste à identité vérifiée (identifiant Apple) : sa discographie directement, AUCUNE recherche par nom (pas d'homonyme)", async () => {
    const calls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      calls.push(url);
      if (url.includes("lookup?id=77")) return new Response(JSON.stringify({results: [{wrapperType: "artist", artistId: 77},
        {wrapperType: "collection", collectionType: "Album", collectionId: 5, collectionName: "Rainbow Kiss", artistName: "Eve", artworkUrl100: "https://is1-ssl.mzstatic.com/x/100x100bb.jpg", releaseDate: "1984-01-01", trackCount: 10}]}));
      return new Response("{}", {status: 404});
    }));
    const {loadArtist} = await data();
    const p = loadArtist({n: "Eve", ja: null, dec: [1980], c: "JP", tier: 2, m: [], am: 77, dz: 9});
    await vi.runAllTimersAsync();
    const list = await p;
    expect(list.map(x => x.t)).toEqual(["Rainbow Kiss"]);
    expect(calls.some(u => u.includes("/search?"))).toBe(false);
    expect(localStorage.getItem("ph17ad2:Eve#77")).not.toBeNull();             // cache à part : jamais mélangé à un homonyme « Eve »
  });

  it("Apple : trouve l'artiste puis TOUTE sa discographie (et pas seulement 40 morceaux)", async () => {
    const calls: string[] = [];
    const albums = Array.from({length: 25}, (_, i) => ({wrapperType: "collection", collectionType: "Album", collectionId: 100 + i, collectionName: "Album " + (i + 1), artistName: "Tatsuro Yamashita", artworkUrl100: "https://is1-ssl.mzstatic.com/x/100x100bb.jpg", releaseDate: (1976 + i) + "-01-01", trackCount: 10}));
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      calls.push(url);
      if (url.includes("entity=musicArtist")) return new Response(JSON.stringify({results: [{artistId: 7, artistName: "山下達郎"}, {artistId: 8, artistName: "Tatsuro Yamashita"}]}));
      if (url.includes("lookup?id=")) return new Response(JSON.stringify({results: [
        {wrapperType: "artist", artistId: 8},
        ...albums,
        {wrapperType: "collection", collectionType: "Compilation", collectionId: 1, collectionName: "Opus: All Time Best", artistName: "Tatsuro Yamashita"},
        {wrapperType: "collection", collectionType: "Album", collectionId: 2, collectionName: "City Pop Hits", artistName: "Various Artists"}]}));
      return new Response("{}", {status: 404});
    }));
    const {loadArtist} = await data();
    const p = loadArtist({n: "Tatsuro Yamashita", ja: "山下達郎", dec: [1970], c: "JP", tier: 3, m: []});
    await vi.runAllTimersAsync();
    const list = await p;
    expect(list.length).toBe(25);                                        // toute la discographie
    expect(list.every(al => al.cc === "JP" && al.src === "apple")).toBe(true);
    expect(calls.some(u => u.includes("lookup?id=7") || u.includes("lookup?id=8"))).toBe(true);
    expect(localStorage.getItem("ph17ad2:Tatsuro Yamashita")).not.toBeNull();   // mis en cache 7 jours
  });
});
