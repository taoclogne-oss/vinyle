import {describe, it, expect, vi} from "vitest";
import {countVisit, VISIT_KEY} from "../src/features/stats/visit";

const mem = () => { const m = new Map<string, string>(); return {getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m}; };

describe("compteur de visites anonyme (point 11)", () => {
  it("rien hors du site publié", () => {
    const send = vi.fn();
    expect(countVisit({host: "localhost", store: mem(), send})).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });
  it("un seul envoi par jour, sans rien sur la personne", async () => {
    const store = mem(), send = vi.fn().mockResolvedValue({ok: true});
    const now = new Date(2026, 11, 6, 10);
    expect(countVisit({host: "taoclogne-oss.github.io", now, store, send})).toBe(true);
    await new Promise(r => setTimeout(r, 0));
    const [url, opt] = send.mock.calls[0];
    expect(url).toMatch(/\/rest\/v1\/rpc\/count_visit$/);
    expect(opt.body).toBe("{}");
    expect(Object.keys(opt.headers).sort()).toEqual(["Content-Type", "apikey"]);
    expect(store.m.get(VISIT_KEY)).toBe("2026-12-06");
    expect(VISIT_KEY.startsWith("ph17:")).toBe(false);
    expect(countVisit({host: "taoclogne-oss.github.io", now, store, send})).toBe(false);
    expect(countVisit({host: "taoclogne-oss.github.io", now: new Date(2026, 11, 7, 9), store, send})).toBe(true);
  });
  it("échec réseau : rien n'est noté, on réessaiera", async () => {
    const store = mem(), send = vi.fn().mockRejectedValue(new Error("hors ligne"));
    countVisit({host: "x.github.io", now: new Date(2026, 11, 6), store, send});
    await new Promise(r => setTimeout(r, 0));
    expect(store.m.has(VISIT_KEY)).toBe(false);
  });
});
