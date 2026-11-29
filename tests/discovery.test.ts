import {describe, it, expect, beforeEach, vi} from "vitest";
import type {Album} from "../src/core/types";

/* --- catalogue factice : chaque disque de la Sélection est « trouvé », aucun appel réseau --- */
vi.mock("../src/services/data", () => ({
  resolveItem: async (it: {a: string; t: string; y: number}) => ({id: "x" + it.a + it.t, t: it.t, a: it.a, year: it.y, src: "apple"}),
  resolvedSync: () => false,
  loadArtist: async () => [],
  dzRelated: async () => [],
  srcOf: () => "apple",
  itunesDown: () => false
}));

/* discover.js et curation.js sont encore en JavaScript (migration écran par écran) : on décrit ici ce qu'on en utilise */
type Stream = {next: (n?: number) => Promise<Album[]>; done: boolean};
interface Discover {
  makeStream(o: {sc: string; dec?: number; adv?: number; seenOk?: boolean}): Stream;
  farScene(fromId: string): {sc: {id: string}; dec: number} | null;
  dayPick(d: Date): {it: unknown; key: string};
}
interface Curation { SCENES10: {id: string; items: {a: string; t: string}[]}[] }

async function fresh() {
  vi.resetModules();
  const d = await import("../src/features/discovery/discover") as unknown as Discover;
  const st = await import("../src/core/store");
  const cur = await import("../src/features/discovery/curation") as unknown as Curation;
  return {d, st, cur};
}
/* vide un flux jusqu'au bout, en marquant chaque disque « proposé » comme le fait l'interface */
async function drain(stream: Stream, markSeen?: (al: Album) => void) {
  const all: Album[] = [];
  for (let k = 0; k < 60 && !stream.done; k++) { const got = await stream.next(6); got.forEach(al => { all.push(al); markSeen?.(al); }); if (!got.length) break; }
  return all;
}

beforeEach(() => localStorage.clear());

describe("découverte anti-boucle", () => {
  it("chaque disque dit pourquoi il est là", async () => {
    const {d} = await fresh();
    const got = await d.makeStream({sc: "citypop", adv: 0}).next(6);
    expect(got.length).toBe(6);
    got.forEach(al => expect(al.why).toBe("Sélection City Pop"));
  });

  it("ne propose jamais deux fois le même disque dans un flux", async () => {
    const {d, st} = await fresh();
    const all = await drain(d.makeStream({sc: "citypop", adv: 0}));
    const keys = all.map(st.akey);
    expect(new Set(keys).size).toBe(keys.length);
    expect(all.length).toBeGreaterThan(10);
  });

  it("ce qui a été proposé ne revient jamais, même après réouverture de l'app", async () => {
    let s = await fresh();
    const first = await drain(s.d.makeStream({sc: "citypop", adv: 0}), s.st.markSeen);
    expect(first.length).toBeGreaterThan(0);

    s = await fresh();   // app rouverte : la mémoire « ph17:seen » est relue
    const again = await drain(s.d.makeStream({sc: "citypop", adv: 0}), s.st.markSeen);
    expect(again).toEqual([]);
    expect(s.st.seenCount()).toBe(first.length);
  });

  it("le réglage « revoir » laisse revenir les disques déjà proposés", async () => {
    const s = await fresh();
    await drain(s.d.makeStream({sc: "shibuya", adv: 0}), s.st.markSeen);
    const back = await s.d.makeStream({sc: "shibuya", adv: 0, seenOk: true}).next(3);
    expect(back.length).toBe(3);
  });

  it("mode strict : uniquement la scène demandée, même curseur à fond sur « aventure »", async () => {
    const {d} = await fresh();
    const got = await drain((d as unknown as {makeStream(o: object): Stream}).makeStream({sc: "afrobeat", adv: 1, strict: true}));
    expect(got.length).toBeGreaterThan(5);
    got.forEach(al => { expect(al.sc).toBe("afrobeat"); expect(String(al.why)).not.toMatch(/Ailleurs|Voisin/); });
  });

  it("sans le mode strict (Atlas), l'aventure part bien ailleurs", async () => {
    const {d} = await fresh();
    const got = await drain(d.makeStream({sc: "afrobeat", adv: 1}));
    expect(got.some(al => String(al.why).startsWith("Ailleurs"))).toBe(true);
  });

  it("la décennie choisie filtre la Sélection", async () => {
    const {d} = await fresh();
    const got = await drain(d.makeStream({sc: "citypop", dec: 1980, adv: 0}));
    expect(got.length).toBeGreaterThan(0);
    got.forEach(al => expect(Math.floor(Number(al.year) / 10) * 10).toBe(1980));
  });

  it("« Ailleurs » part loin et seulement vers une scène qui a encore du neuf", async () => {
    const {d, st, cur} = await fresh();
    const pick = d.farScene("citypop");
    expect(pick).not.toBeNull();
    expect(pick!.sc.id).not.toBe("citypop");
    // tout est vu, sauf le Reggae → « Ailleurs » ne peut mener qu'au Reggae
    cur.SCENES10.filter(s => s.id !== "reggae").forEach(s => s.items.forEach(st.markSeen));
    for (let k = 0; k < 10; k++) expect(d.farScene("citypop")!.sc.id).toBe("reggae");
  });

  it("le disque du jour est le même pour tout le monde un jour donné", async () => {
    const {d} = await fresh();
    const a = d.dayPick(new Date(2026, 10, 29)), b = d.dayPick(new Date(2026, 10, 29, 22));
    expect(a.it).toBe(b.it);
    expect(d.dayPick(new Date(2026, 10, 30)).key).not.toBe(a.key);
  });
});
