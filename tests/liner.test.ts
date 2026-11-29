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
