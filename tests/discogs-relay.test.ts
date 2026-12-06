import {describe, it, expect, beforeEach, afterEach, vi} from "vitest";
import fs from "node:fs";
import path from "node:path";
import {handle, _resetMemo, hmacSig} from "../tools/supabase/functions/discogs/index";

/* ---------- la fonction Supabase (côté serveur) ---------- */
const ENV = {key: "K", secret: "S"};
/* requête simulée à la main : le simulateur de navigateur efface l'en-tête Origin d'un vrai Request */
const req = (p: string, origin = "https://taoclogne-oss.github.io", method = "GET") =>
  ({method, url: "https://x.supabase.co/functions/v1/discogs?p=" + encodeURIComponent(p),
    headers: {get: (k: string) => (k.toLowerCase() === "origin" && origin ? origin : null)}}) as unknown as Request;

/** revérifie une signature HMAC-SHA1 envoyée à Discogs (secret de l'appli « S » + secret du jeton) */
async function verify(x: {u: string; m: string; h: string}, ts: string) {
  const p: Record<string, string> = {};
  x.h.replace(/^OAuth /, "").split(", ").forEach(kv => { const i = kv.indexOf("="); p[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 2, -1)); });
  const sig = p.oauth_signature; delete p.oauth_signature;
  return p.oauth_signature_method === "HMAC-SHA1" && sig === await hmacSig(x.m, x.u, p, "S", ts);
}

describe("relais Discogs (fonction Supabase)", () => {
  it("signature HMAC-SHA1 conforme à l'exemple officiel d'OAuth (RFC 5849)", async () => {
    const sig = await hmacSig("GET", "http://photos.example.net/photos?file=vacation.jpg&size=original", {oauth_consumer_key: "dpf43f3p2l4k3l03", oauth_token: "nnch734d00sl2jdk",
      oauth_signature_method: "HMAC-SHA1", oauth_timestamp: "1191242096", oauth_nonce: "kllo9940pd9333jh", oauth_version: "1.0"}, "kd94hf93k423kf44", "pfkkdhi9sl3r4s00");
    expect(sig).toBe("tR3+Ty81lMeYAr/Fid0kMTYa/WM=");
  });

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

  it("liaison du compte : Discogs → retour → l'appli récupère son pass chiffré, une seule fois", async () => {
    const E2 = {...ENV, sbUrl: "https://sb.test", sbKey: "sb_secret_x"};
    const rows = new Map<string, Record<string, unknown>>();
    const auths: string[] = [], signed: {u: string; m: string; h: string}[] = [];
    const f = vi.fn(async (u: string, init: RequestInit = {}) => {
      const h = (init.headers || {}) as Record<string, string>, m = init.method || "GET";
      if (h.Authorization && h.Authorization.startsWith("OAuth")) signed.push({u, m, h: h.Authorization});
      if (h.Authorization) auths.push(u.replace(/\?.*/, "") + " " + h.Authorization);
      if (u.startsWith("https://sb.test/rest/v1/dgs_pending")) {
        expect(h.apikey).toBe("sb_secret_x");
        const n = decodeURIComponent((/n=eq\.([^&]+)/.exec(u) || [])[1] || "");
        if (m === "POST") { const b = JSON.parse(String(init.body)); rows.set(b.n, b); return new Response(null, {status: 201}); }
        if (m === "PATCH") { rows.set(n, {...rows.get(n), ...JSON.parse(String(init.body))}); return new Response(null, {status: 204}); }
        if (m === "DELETE") { if (n) rows.delete(n); return new Response(null, {status: 204}); }
        const r = rows.get(n); return new Response(JSON.stringify(r && (!u.includes("blob=not.is.null") || r.blob) ? [r] : []), {status: 200});
      }
      if (u.endsWith("oauth/request_token")) return new Response("oauth_token=RT&oauth_token_secret=RTS&oauth_callback_confirmed=true");
      if (u.endsWith("oauth/access_token")) return new Response("oauth_token=JetonAccesClair&oauth_token_secret=SecretAccesClair");
      if (u.endsWith("oauth/identity")) return new Response('{"username":"Tao"}');
      return new Response('{"wants":[]}', {status: 200});
    });
    const ff = f as unknown as typeof fetch;
    const at = (path: string, origin = "", method = "GET", extra: Record<string, string> = {}) =>
      ({method, url: "https://x.supabase.co/functions/v1/clever-api" + path,
        headers: {get: (k: string) => (k.toLowerCase() === "origin" ? origin || null : extra[k.toLowerCase()] || null)}}) as unknown as Request;
    const N = "abcdefghijklmnopqrstuvwxyz012345";
    /* 1) départ : jeton provisoire demandé avec la clé de l'appli, puis envoi sur Discogs */
    const s1 = await handle(at("/oauth/start?n=" + N + "&back=" + encodeURIComponent("https://taoclogne-oss.github.io/vinyle/next/")), E2, ff);
    expect(s1.status).toBe(302);
    expect(s1.headers.get("location")).toBe("https://www.discogs.com/oauth/authorize?oauth_token=RT");
    expect(await verify(signed[0], "")).toBe(true);
    const cb = decodeURIComponent((/oauth_callback="([^"]+)"/.exec(auths[0]) || [])[1]);
    expect(cb).toMatch(/^https:\/\/sb\.test\/functions\/v1\/clever-api\/oauth\/callback\?st=/);
    expect(JSON.stringify(rows.get(N))).not.toMatch(/RTS/);                          // secret provisoire chiffré
    /* 2) retour de Discogs : jeton définitif, nom du compte, pass chiffré rangé */
    const s2 = await handle(at(cb.replace("https://sb.test/functions/v1/clever-api", "") + "&oauth_token=RT&oauth_verifier=V"), E2, ff);
    expect(s2.headers.get("location")).toBe("https://taoclogne-oss.github.io/vinyle/next/?dgs=ok");
    expect(await verify(signed.find(x => x.u.includes("access_token"))!, "RTS")).toBe(true);
    expect(await verify(signed.find(x => x.u.includes("access_token"))!, "faux")).toBe(false);
    expect(String(rows.get(N)!.blob)).not.toMatch(/JetonAccesClair|SecretAccesClair/);   // chiffré : jamais en clair (des jetons longs, car un texte chiffré au hasard peut contenir « AT »)
    /* 3) l'appli récupère le pass (depuis le site seulement), une seule fois */
    expect((await handle(at("/oauth/claim?n=" + N), E2, ff)).status).toBe(403);
    const c = await handle(at("/oauth/claim?n=" + N, "https://taoclogne-oss.github.io"), E2, ff);
    const j = await c.json() as {pass: string; user: string};
    expect(j.user).toBe("Tao");
    expect((await handle(at("/oauth/claim?n=" + N, "https://taoclogne-oss.github.io"), E2, ff)).status).toBe(404);
    /* 4) au nom de la personne : seulement SON compte, signé avec son jeton */
    const O = "https://taoclogne-oss.github.io";
    const u = (p: string, m = "GET") => handle(at("?p=" + encodeURIComponent(p), O, m, {"x-dgs": j.pass}), E2, ff);
    expect((await u("users/tao/wants?per_page=100")).status).toBe(200);
    expect(signed[signed.length - 1].h).toMatch(/oauth_token="JetonAccesClair"/);
    expect(await verify(signed[signed.length - 1], "SecretAccesClair")).toBe(true);
    expect((await u("users/tao/collection/folders/1/releases/9", "POST")).status).toBe(200);
    expect((await u("users/tao/wants/9", "PUT")).status).toBe(200);
    expect((await u("users/quelquun/wants")).status).toBe(400);
    expect((await u("users/tao/collection/folders/1/releases/9", "DELETE")).status).toBe(400);
    expect((await handle(at("?p=releases%2F9", O, "GET", {"x-dgs": "faux"}), E2, ff)).status).toBe(401);
    /* refus ou retour mal formé : on revient sur le site sans rien lier */
    expect((await handle(at("/oauth/callback?st=nimporte&oauth_token=RT&oauth_verifier=V"), E2, ff)).headers.get("location")).toBe("https://taoclogne-oss.github.io/vinyle/?dgs=no");
    expect((await handle(at("/oauth/start?n=court"), E2, ff)).status).toBe(400);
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

  it("compte lié : pass récupéré, synchro (ajouts seulement, wantlist sans les disques possédés), envoi vers Discogs", async () => {
    vi.resetModules(); localStorage.clear(); vi.useFakeTimers();
    const calls: string[] = [];
    const item = (id: number, a: string, t: string, extra: Record<string, unknown> = {}) => ({id, date_added: "2026-11-0" + (id % 9 + 1) + "T10:00:00-08:00",
      basic_information: {id, title: t, year: 1982, artists: [{name: a + " (2)", join: ""}], labels: [{name: "Moon (3)", catno: "MOON-" + id}],
        formats: [{name: "Vinyl", descriptions: ["LP", "Album"]}], cover_image: "https://i.discogs.com/" + id + ".jpg", genres: ["Pop"], ...extra}});
    vi.stubGlobal("fetch", vi.fn(async (u: string, init: RequestInit = {}) => {
      const H = {headers: {"x-phono-relay": "1"}};
      const p = decodeURIComponent(u.split("?p=")[1] || u);
      calls.push((init.method || "GET") + " " + p + ((init.headers as Record<string, string> || {})["x-dgs"] ? " +pass" : ""));
      if (u.includes("/oauth/claim")) return new Response('{"pass":"PASS","user":"Tao"}', {status: 200});
      if (p.startsWith("users/Tao/collection/folders/0/releases")) return new Response(JSON.stringify({pagination: {pages: 1},
        releases: [item(1, "Tatsuro Yamashita", "For You"), item(2, "Mariya Takeuchi", "Variety")]}), {status: 200, ...H});
      if (p.startsWith("users/Tao/wants?")) return new Response(JSON.stringify({pagination: {pages: 1},
        wants: [item(3, "Anri", "Timely!!"), item(1, "Tatsuro Yamashita", "For You")]}), {status: 200, ...H});
      if (p.startsWith("users/Tao/collection/releases/9")) return new Response('{"releases":[{"instance_id":1}]}', {status: 200, ...H});
      if (p.startsWith("users/Tao/collection/releases/")) return new Response('{"message":"not found"}', {status: 404, ...H});
      return new Response("{}", {status: 201, ...H});
    }));
    const st = await import("../src/core/store");
    st.toggleOwned({id: "x", a: "Tatsuro Yamashita", t: "For You"} as never);              // déjà là, sans édition
    st.toggleWanted({id: "y", a: "Mariya Takeuchi", t: "Variety"} as never);                // recherché, et en fait possédé sur Discogs
    const u = await import("../src/services/discogs-user");
    expect(u.dgsReady()).toBe(true);
    const url = u.dgsStartUrl("https://taoclogne-oss.github.io/vinyle/");
    expect(url).toMatch(/^https:\/\/proj\.supabase\.co\/functions\/v1\/clever-api\/oauth\/start\?n=[A-Za-z0-9_-]{24}&back=https%3A%2F%2Ftaoclogne/);
    expect(u.dgsPending()).toBe(true);
    expect(await u.dgsClaim()).toBe(true);
    expect(u.dgsLink()).toMatchObject({pass: "PASS", user: "Tao"});
    expect(localStorage.getItem("ph17auth:discogs")).toMatch(/PASS/);
    expect(Object.keys(localStorage).filter(k => k.startsWith("ph17:")).join(" ")).not.toMatch(/discogs|dgs/);   // jamais dans la sauvegarde
    const p = u.dgsSync(); await settle(); const r = await p;
    expect(r).toEqual({own: 1, want: 1, seen: 4, sentC: 0, sentW: 0});                  // rien à envoyer : pas d'édition côté Tuneaway
    const own = st.owned(), want = st.wanted();
    expect(own.map(x => x.a + " — " + x.t).sort()).toEqual(["Mariya Takeuchi — Variety", "Tatsuro Yamashita — For You"]);
    expect(st.editionOf(own.find(x => x.t === "For You"))).toMatchObject({id: 1, label: "Moon", catno: "MOON-1", fmt: "Vinyl, LP, Album"});
    expect(want.map(x => x.t)).toEqual(["Timely!!"]);                                       // possédé → plus dans la wishlist
    expect(calls.filter(c => c.includes("users/")).every(c => c.endsWith("+pass"))).toBe(true);
    /* synchro automatique (06/12) : ajouts Tuneaway avec édition → Discogs ; un disque retiré ne revient pas */
    expect(u.dgsDue()).toBe(false);
    expect(u.dgsDue(Date.now() + 7 * 3600e3)).toBe(true);
    const ed = (id: number) => ({id, y: 1983, c: "JP", label: "Moon", catno: "M-" + id, fmt: "LP"});
    st.setOwnedEdition({id: "z", a: "Taeko Ohnuki", t: "Sunshower"} as never, ed(20));
    st.setWantedEdition({id: "w", a: "Junko Yagami", t: "Communication"} as never, ed(21));
    const pn = u.dgsPushNew(); await settle(); expect(await pn).toEqual({c: 1, w: 1});
    expect(calls).toContain("POST users/Tao/collection/folders/1/releases/20 +pass");
    expect(calls).toContain("PUT users/Tao/wants/21 +pass");
    const pn2 = u.dgsPushNew(); await settle(); expect(await pn2).toEqual({c: 0, w: 0});   // jamais deux fois
    st.toggleOwned({id: "v", a: "Mariya Takeuchi", t: "Variety"} as never);                // retiré dans Tuneaway
    const p2 = u.dgsSync(); await settle(); const r2 = await p2;
    expect(r2).toMatchObject({own: 0, want: 0, sentC: 0, sentW: 0});
    expect(st.owned().some(x => x.t === "Variety")).toBe(false);                           // pas ré-importé
    u.setDgsAuto(false); expect(u.dgsAuto()).toBe(false);
    st.setOwnedEdition({id: "q", a: "Miki Matsubara", t: "Pocket Park"} as never, ed(22));
    const pn3 = u.dgsPushNew(); await settle(); expect(await pn3).toEqual({c: 0, w: 0});   // envoi coupé
    u.setDgsAuto(true);
    expect(u.toPush([], [{a: "A", t: "B", ed: ed(30)} as never, {a: "C", t: "D", ed: ed(22)} as never], {c: [], w: []}, {c: [22], w: []})).toEqual({c: [], w: [30]});
    /* envoyer une édition */
    const a1 = u.dgsAdd("coll", 9); await settle(); expect(await a1).toBe("already");
    const a2 = u.dgsAdd("coll", 10); await settle(); expect(await a2).toBe("added");
    expect(calls).toContain("POST users/Tao/collection/folders/1/releases/10 +pass");
    const a3 = u.dgsAdd("want", 11); await settle(); expect(await a3).toBe("added");
    expect(calls).toContain("PUT users/Tao/wants/11 +pass");
    u.dgsUnlink();
    expect(u.dgsLink()).toBeNull();
    expect(st.owned()).toHaveLength(3);                                                   // délier ne retire rien
    expect(localStorage.getItem("ph17auth:dgsk")).toBeNull();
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
