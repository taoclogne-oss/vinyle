import {describe, it, expect, beforeEach, afterEach, vi} from "vitest";
import fs from "node:fs";
import path from "node:path";
import {handle, _resetMemo} from "../tools/supabase/functions/discogs/index";

/* ---------- la fonction Supabase (côté serveur) ---------- */
const ENV = {key: "K", secret: "S"};
/* requête simulée à la main : le simulateur de navigateur efface l'en-tête Origin d'un vrai Request */
const req = (p: string, origin = "https://taoclogne-oss.github.io", method = "GET") =>
  ({method, url: "https://x.supabase.co/functions/v1/discogs?p=" + encodeURIComponent(p),
    headers: {get: (k: string) => (k.toLowerCase() === "origin" && origin ? origin : null)}}) as unknown as Request;

describe("relais Discogs (fonction Supabase)", () => {
  beforeEach(() => _resetMemo());

  it("ajoute la clé de l'appli côté serveur et renvoie la réponse Discogs, lisible par le site", async () => {
    const f = vi.fn(async () => new Response('{"title":"X"}', {status: 200}));
    const r = await handle(req("releases/9"), ENV, f as unknown as typeof fetch);
    expect(r.status).toBe(200);
    expect(await r.text()).toBe('{"title":"X"}');
    expect(r.headers.get("access-control-allow-origin")).toBe("https://taoclogne-oss.github.io");
    expect(r.headers.get("x-phono-relay")).toBe("1");
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.discogs.com/releases/9");
    expect((init.headers as Record<string, string>).Authorization).toBe("Discogs key=K, secret=S");
    expect((init.headers as Record<string, string>)["User-Agent"]).toMatch(/^PHONO\//);
  });

  it("garde la recherche telle quelle, mais retire tout identifiant glissé dans l'adresse", async () => {
    const f = vi.fn(async () => new Response("{}", {status: 200}));
    await handle(req("database/search?barcode=123&type=release&token=pirate&key=x"), ENV, f as unknown as typeof fetch);
    expect((f.mock.calls[0] as unknown as [string])[0]).toBe("https://api.discogs.com/database/search?barcode=123&type=release");
  });

  it("refuse ce qui n'est pas une lecture publique prévue (collection, écriture, autre site, autre méthode)", async () => {
    const f = vi.fn(async () => new Response("{}", {status: 200}));
    const ff = f as unknown as typeof fetch;
    expect((await handle(req("users/tao/collection/folders/0/releases"), ENV, ff)).status).toBe(400);
    expect((await handle(req("releases/9/../../oauth/identity"), ENV, ff)).status).toBe(400);
    expect((await handle(req("releases/9", "https://pirate.example"), ENV, ff)).status).toBe(403);
    expect((await handle(req("releases/9", ""), ENV, ff)).status).toBe(403);
    expect((await handle(req("releases/9", "https://taoclogne-oss.github.io", "POST"), ENV, ff)).status).toBe(405);
    expect((await handle(req("releases/9", "http://localhost:5173"), ENV, ff)).status).toBe(200);
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("clé refusée dans l'en-tête : un seul 2e essai avec la clé dans l'adresse, jamais renvoyée au site", async () => {
    const f = vi.fn(async (u: string) => new Response(u.includes("secret=") ? '{"title":"OK"}' : '{"message":"You must authenticate"}', {status: u.includes("secret=") ? 200 : 401}));
    const r = await handle(req("releases/9"), ENV, f as unknown as typeof fetch);
    expect(r.status).toBe(200);
    expect(f).toHaveBeenCalledTimes(2);
    expect((f.mock.calls[1] as unknown as [string])[0]).toBe("https://api.discogs.com/releases/9?key=K&secret=S");
    expect(await r.text()).not.toMatch(/secret|key=/);
  });

  it("répond au contrôle préalable du navigateur et dit clairement quand la clé manque", async () => {
    const o = await handle(req("releases/9", "https://taoclogne-oss.github.io", "OPTIONS"), ENV);
    expect(o.status).toBe(204);
    expect(o.headers.get("access-control-allow-methods")).toMatch(/GET/);
    const f = vi.fn();
    const n = await handle(req("releases/9"), {}, f as unknown as typeof fetch);
    expect(n.status).toBe(503);
    expect(f).not.toHaveBeenCalled();
  });

  it("mémoire : le catalogue resservi sans redemander, un prix jamais plus de 30 min, les erreurs jamais gardées", async () => {
    vi.useFakeTimers();
    try {
      let n = 0;
      const f = vi.fn(async () => { n++; return new Response(JSON.stringify({n}), {status: 200}); }) as unknown as typeof fetch;
      await handle(req("releases/9"), ENV, f); await handle(req("releases/9"), ENV, f);
      expect(n).toBe(1);
      await handle(req("marketplace/stats/9?curr_abbr=EUR"), ENV, f);
      vi.advanceTimersByTime(31 * 60e3);
      await handle(req("marketplace/stats/9?curr_abbr=EUR"), ENV, f);
      expect(n).toBe(3);
      const busy = vi.fn(async () => new Response('{"message":"slow down"}', {status: 429})) as unknown as typeof fetch;
      expect((await handle(req("releases/10"), ENV, busy)).status).toBe(429);
      expect((await handle(req("releases/10"), ENV, busy)).status).toBe(429);
      expect(busy).toHaveBeenCalledTimes(2);
    } finally { vi.useRealTimers(); }
  });

  it("aucun secret dans le fichier : la clé vient uniquement des réglages Supabase", () => {
    const src = fs.readFileSync(path.join(__dirname, "../tools/supabase/functions/discogs/index.ts"), "utf8");
    expect(src).toMatch(/D\.env\.get\("DISCOGS_KEY"\)/);
    expect(src).not.toMatch(/sb_secret_|service_role/);
  });
});

/* ---------- l'appli (côté téléphone) ---------- */
vi.mock("../src/features/account/config", () => ({SUPABASE_URL: "https://proj.supabase.co", SUPABASE_KEY: "sb_publishable_x"}));

describe("l'appli passe par le relais", () => {
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  const settle = async () => { for (let i = 0; i < 12; i++) await vi.advanceTimersByTimeAsync(500); };

  it("relais d'abord ; s'il n'est pas encore installé, Discogs en direct comme avant", async () => {
    vi.resetModules(); localStorage.clear(); vi.useFakeTimers();
    const urls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (u: string) => {
      urls.push(u);
      return new Response('{"title":"X","year":1990}', {status: 200, headers: {"x-phono-relay": "1"}});
    }));
    const d = await import("../src/services/discogs");
    const p = d.release(9); await settle(); expect((await p).y).toBe(1990);
    expect(urls).toEqual(["https://proj.supabase.co/functions/v1/clever-api?p=releases%2F9"]);

    urls.length = 0;
    vi.stubGlobal("fetch", vi.fn(async (u: string) => {
      urls.push(u);
      if (u.includes("supabase")) return new Response('{"msg":"not found"}', {status: 404});   // fonction pas encore créée
      return new Response('{"title":"Y","year":1991}', {status: 200});
    }));
    const p2 = d.release(10); await settle(); expect((await p2).y).toBe(1991);
    expect(urls).toEqual(["https://proj.supabase.co/functions/v1/clever-api?p=releases%2F10", "https://api.discogs.com/releases/10"]);
  });

  it("fiche d'une édition refusée (compte exigé) : retrouvée par la recherche, sans note inventée, puis plus redemandée", async () => {
    vi.resetModules(); localStorage.clear(); vi.useFakeTimers();
    const urls: string[] = [];
    const H = {headers: {"x-phono-relay": "1"}};
    vi.stubGlobal("fetch", vi.fn(async (u: string) => {
      urls.push(decodeURIComponent(u.split("?p=")[1] || u));
      if (u.includes("releases%2F")) return new Response('{"message":"You must authenticate"}', {status: 401, ...H});
      return new Response(JSON.stringify({results: [
        {id: 8, title: "Autre", catno: "MOON-1"},
        {id: 7, title: "Tatsuro Yamashita (2) - For You", year: "1982", country: "Japan", label: ["Moon Records (2)", "Moon Records (2)"], catno: "MOON-28008", master_id: 42,
          barcode: ["4 988014 123456", "JASRAC", "4988014123456-A"], community: {have: 812, want: 1540},
          formats: [{name: "Vinyl", qty: "1", descriptions: ["LP", "Album"], text: "Gatefold"}]}]}), {status: 200, ...H});
    }));
    const d = await import("../src/services/discogs");
    const p = d.release(7, {catno: "MOON-28008", label: "Moon", t: "For You", y: 1982}); await settle(); const r = await p;
    expect(r).toMatchObject({id: 7, title: "For You", y: 1982, country: "Japan", labels: ["Moon Records"], catnos: ["MOON-28008"], have: 812, want: 1540, rating: null, votes: 0, barcodes: ["4988014123456"], master: 42});
    expect(r.tags).toEqual(["Gatefold", "Japon"]);
    expect(urls).toEqual(["releases/7", "database/search?type=release&catno=MOON-28008&per_page=100"]);
    urls.length = 0;
    const p2 = d.release(8, {catno: "MOON-1"}); await settle(); await p2;
    expect(urls).toEqual(["database/search?type=release&catno=MOON-1&per_page=100"]);   // on ne redemande plus la fiche refusée
    const p3 = d.release(99).then(() => "ok", (e: Error) => e.message); await settle();
    expect(await p3).toMatch(/401/);                                                      // sans indice : l'erreur est dite, rien d'inventé
  });

  it("une erreur venue du relais (limite atteinte) est dite, sans repasser en direct", async () => {
    vi.resetModules(); localStorage.clear(); vi.useFakeTimers();
    const urls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (u: string) => { urls.push(u); return new Response("{}", {status: 429, headers: {"x-phono-relay": "1"}}); }));
    const d = await import("../src/services/discogs");
    const p = d.price(3).then(() => "ok", (e: Error) => e.message); await settle();
    expect(await p).toMatch(/429/);
    expect(urls).toHaveLength(1);
  });
});
