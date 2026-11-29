import {describe, it, expect, beforeEach, vi} from "vitest";
import type {Album} from "../src/core/types";

/* --- catalogue factice : chaque disque de la Sélection est « trouvé », aucun appel réseau --- */
const mockState = vi.hoisted(() => ({disco: false}));
vi.mock("../src/services/data", () => ({
  resolveItem: async (it: {a: string; t: string; y: number}) => ({id: "x" + it.a + it.t, t: it.t, a: it.a, year: it.y, src: "apple"}),
  resolvedSync: () => false,
  /* discographie factice pour un artiste City Pop de la liste : une époque City Pop, une époque tardive, une date inconnue */
  loadArtist: async (a: {n: string}) => mockState.disco && a.n === "Tatsuro Yamashita"
    ? [{id: "t1", t: "Moonglow", a: "Tatsuro Yamashita", year: 1979}, {id: "t2", t: "Melodies", a: "Tatsuro Yamashita", year: 1983},
       {id: "t3", t: "Sonorite", a: "Tatsuro Yamashita", year: 2005}, {id: "t4", t: "Sans date", a: "Tatsuro Yamashita", year: null}]
    : mockState.disco && a.n === "Kenji Ozawa" ? [{id: "k1", t: "Eclectic", a: "Kenji Ozawa", year: 1996}]
    : a.n === "Orhan Gencebay" ? [{id: "o1", t: "Batsın Bu Dünya", a: "Orhan Gencebay", year: 1975}, {id: "o2", t: "Plus tard", a: "Orhan Gencebay", year: 2012}] : [],
  dzRelated: async () => [],
  srcOf: () => "apple",
  itunesDown: () => false
}));

vi.mock("../src/data/mondial-artistes", () => ({WORLD_ARTISTS: new Map([["arabesk", [{n: "Orhan Gencebay", dz: 101, am: null, dec: [1970, 1980]}]]])}));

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

  it("mode strict : un artiste n'apporte que les albums de SON époque dans le genre (ni date inconnue, ni période tardive)", async () => {
    mockState.disco = true;
    try {
      const {d} = await fresh();
      const got = await drain((d as unknown as {makeStream(o: object): Stream}).makeStream({sc: "citypop", adv: .9, strict: true}));
      const tats = got.filter(al => String(al.why) === "Même scène · Tatsuro Yamashita").map(al => al.t).sort();
      expect(tats).toEqual(["Melodies", "Moonglow"]);              // 1979 et 1983 oui ; 2005 et « sans date » non
    } finally { mockState.disco = false; }
  });

  it("mode strict : un artiste connu seulement par la Sélection n'apporte que son disque de la Sélection", async () => {
    mockState.disco = true;
    try {
      const {d} = await fresh();
      const got = await drain((d as unknown as {makeStream(o: object): Stream}).makeStream({sc: "shibuya", adv: .9, strict: true}));
      expect(got.some(al => al.t === "Eclectic")).toBe(false);     // Kenji Ozawa : pas dans la liste vérifiée du genre
      expect(got.some(al => al.a === "Kenji Ozawa" && al.t === "Life")).toBe(true);   // son disque de la Sélection, oui
    } finally { mockState.disco = false; }
  });

  it("genre mondial vérifié : bac strict avec SES artistes, dans leur époque ; genre sans artiste vérifié : pas de bac", async () => {
    const {d} = await fresh();
    const dd = d as unknown as {makeStream(o: object): Stream; worldScene(id: string): unknown; sceneById(id: string): {world?: boolean} | null};
    const got = await drain(dd.makeStream({sc: "arabesk", adv: 1, strict: true}));
    expect(got.map(al => al.t)).toEqual(["Batsın Bu Dünya"]);             // 2012 : hors de son époque arabesk
    got.forEach(al => { expect(al.sc).toBe("arabesk"); expect(String(al.why)).not.toMatch(/Ailleurs|Voisin|Sélection/); });
    expect(dd.worldScene("kizomba")).toBeNull();
    expect(dd.sceneById("citypop")!.world).toBeUndefined(); expect(dd.sceneById("arabesk")!.world).toBe(true);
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
