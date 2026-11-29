import {describe, it, expect, beforeEach, afterEach, vi} from "vitest";

beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

type Disco = {cleanDiscography(l: object[]): {t: string; year: number | null}[]; loadArtist(a: object, prio?: number): Promise<{t: string; year: number | null; cc?: string; src?: string}[]>};
async function data() { vi.resetModules(); return await import("../src/services/data") as unknown as Disco; }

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
    expect(localStorage.getItem("ph17ad:Tatsuro Yamashita")).not.toBeNull();   // mis en cache 7 jours
  });
});
