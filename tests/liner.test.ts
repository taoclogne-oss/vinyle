import {describe, it, expect, beforeEach, afterEach, vi} from "vitest";

beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("notes de pochette : MusicBrainz", () => {
  it("jamais plus d'une requête par seconde", async () => {
    vi.resetModules();
    const times: number[] = [];
    vi.stubGlobal("fetch", vi.fn(async () => { times.push(Date.now()); return new Response("{}", {status: 200}); }));
    const {mbGet, MB_GAP_MS} = await import("../src/services/liner");
    const all = Promise.all([mbGet("a"), mbGet("b"), mbGet("c"), mbGet("d")]);
    await vi.runAllTimersAsync(); await all;
    expect(times.length).toBe(4);
    for (let k = 1; k < times.length; k++) expect(times[k] - times[k - 1]).toBeGreaterThanOrEqual(MB_GAP_MS);
  });

  it("« 503 trop vite » : attend puis réessaie une fois", async () => {
    vi.resetModules();
    let n = 0;
    vi.stubGlobal("fetch", vi.fn(async () => (++n === 1 ? new Response("", {status: 503}) : new Response('{"ok":1}', {status: 200}))));
    const {mbGet} = await import("../src/services/liner");
    const p = mbGet("x"); await vi.runAllTimersAsync();
    expect(await p).toEqual({ok: 1});
    expect(n).toBe(2);
  });

  it("traduit les rôles et instruments en français", async () => {
    const {roleOf} = await import("../src/services/liner");
    expect(roleOf({type: "producer"})).toBe("Production");
    expect(roleOf({type: "instrument", attributes: ["Rhodes piano", "bass guitar"]})).toBe("Fender Rhodes, Basse");
    expect(roleOf({type: "vocal", attributes: ["background vocals"]})).toBe("Chœurs");
    expect(roleOf({type: "inconnu"})).toBeNull();
  });
});

describe("notes de pochette : texte Wikipédia", () => {
  it("coupe à la fin d'une phrase sans dépasser la longueur", async () => {
    const {trimText} = await import("../src/services/liner");
    const t = "Première phrase courte. Deuxième phrase un peu plus longue. Troisième phrase qui ne rentre plus.";
    expect(trimText(t, 60)).toBe("Première phrase courte. Deuxième phrase un peu plus longue.");
    expect(trimText(t, 500)).toBe(t);
  });
});

describe("Wikipédia dans la langue choisie (lot 5)", () => {
  it("ordre des langues : choisie, puis anglais, puis français", async () => {
    const {wikiLangs} = await import("../src/services/liner");
    expect(wikiLangs("ja")).toEqual(["ja", "en", "fr"]);
    expect(wikiLangs("en")).toEqual(["en", "fr"]);
    expect(wikiLangs("fr")).toEqual(["fr", "en"]);
  });
  it("coupe aussi les phrases japonaises (。)", async () => {
    const {trimText} = await import("../src/services/liner");
    expect(trimText("一文目です。二文目はもう少し長いです。三文目は入りません。", 20)).toBe("一文目です。二文目はもう少し長いです。");
  });
  it("genre en japonais : titre trouvé via Wikidata, article japonais, sans mention de langue", async () => {
    vi.resetModules(); vi.useRealTimers();
    const urls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (u: string) => {
      urls.push(u);
      if (u.includes("wikidata")) return new Response(JSON.stringify({entities: {Q1: {sitelinks: {jawiki: {title: "日本のジャズ"}}}}}));
      if (u.includes("ja.wikipedia")) return new Response(JSON.stringify({type: "standard", title: "日本のジャズ", extract: "日本のジャズは、日本で演奏されるジャズである。".repeat(4), content_urls: {desktop: {page: "https://ja.wikipedia.org/wiki/x"}}}));
      return new Response("", {status: 404});
    }));
    const i18n = await import("../src/i18n/i18n");
    await i18n.setLang("ja", {save: false, quiet: true});
    const {genreHistory} = await import("../src/services/liner");
    const h = await genreHistory("jjazz", "Jazz japonais", "Japanese jazz", "Q1");
    expect(h!.lang).toBe("ja"); expect(h!.title).toBe("日本のジャズ");
    expect(urls[0]).toContain("sitefilter=jawiki");
    expect(i18n.langNote("ja")).toBe(""); expect(i18n.langNote("en")).toBe("（英語）");
    expect(localStorage.getItem("ph17wg:jjazz:ja")).toBeTruthy(); expect(localStorage.getItem("ph17wg:jjazz")).toBeNull();
    await i18n.setLang("fr", {save: false, quiet: true});
    expect(i18n.langNote("en")).toBe(" (anglais)");
  });
});
