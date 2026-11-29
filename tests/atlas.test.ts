import {describe, it, expect, beforeEach, afterEach, vi} from "vitest";
import type {Album} from "../src/core/types";
import type {GlobeCallbacks, FocusOpts} from "../src/features/atlas/globe";

/* --- globe simulé (pas de carte graphique dans les tests) : on garde ses rappels pour les déclencher --- */
const mockGlobe = vi.hoisted(() => ({cb: null as unknown, calls: [] as [string, unknown[]][]}));
vi.mock("../src/features/atlas/globe", () => ({
  createGlobe: (_host: HTMLElement, _scenes: unknown, cb: unknown) => {
    mockGlobe.cb = cb; mockGlobe.calls = [];
    const rec = (name: string) => (...a: unknown[]) => { mockGlobe.calls.push([name, a]); };
    return {start: rec("start"), stop: rec("stop"), flyTo: rec("flyTo"), focusCountry: rec("focusCountry"), reset: rec("reset"), zoomBy: rec("zoomBy"), redraw: rec("redraw"),
      setDim: rec("setDim"), setActive: rec("setActive"), hasGL: () => true, project: () => null, state: {lon: 0, lat: 0, k: 1, focus: null, active: null},
      focusScene: (id: string, o: FocusOpts = {}) => { mockGlobe.calls.push(["focusScene", [id, o]]); o.done?.(); }};
  }
}));
vi.mock("../src/services/data", () => ({
  resolveItem: async (it: {a: string; t: string; y: number}) => ({id: "x" + it.t, t: it.t, a: it.a, year: it.y, src: "apple", cover: null}),
  resolvedSync: () => false, loadArtist: async () => [], dzRelated: async () => [], itunesDown: () => false, srcOf: () => "apple",
  albumTracks: async () => [{i: 0, n: 1, disc: 1, t: "Piste 1", ms: 200000, src: "https://audio.test/p.m4a", id: "t0"}],
  refreshTrack: async () => null, forgetTracks: () => {}, jsonp: async () => ({}), searchAlbumsAny: async () => [], probe: async () => [], quickProbe: async () => true
}));
vi.mock("../src/services/liner", () => ({historyText: async () => null, credits: async () => null, mbAlbum: async () => null}));

const SHELL = `<div id="app"><main id="views"><section class="view" id="v-atlas"></section></main>
<div id="scrim"></div><div id="sheet" aria-hidden="true"><div id="sheetin"></div></div><div id="toast"></div></div>`;
async function freshAtlas() {
  vi.resetModules();
  document.body.innerHTML = SHELL;
  const atlas = await import("../src/features/atlas/ui-atlas");
  const st = await import("../src/core/store");
  const {NAV} = await import("../src/app/nav");
  const calls: {play: {al: Album; o: unknown}[]; bac: unknown[][]} = {play: [], bac: []};
  NAV.play = (al: Album, o?: unknown) => { calls.play.push({al, o}); };
  NAV.bac = (...a: unknown[]) => { calls.bac.push(a); };
  NAV.view = () => "atlas";
  const V = document.getElementById("v-atlas")!;
  atlas.mountAtlas(V);
  return {atlas, st, V, calls, cb: mockGlobe.cb as GlobeCallbacks};
}
const sheet = () => document.getElementById("sheet")!;
const text = (root: ParentNode, sel: string) => root.querySelector(sel)?.textContent || "";

beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); });
afterEach(() => vi.useRealTimers());

describe("écran Atlas", () => {
  it("s'ouvre sur le globe, la marque, les puces de décennie et le dock", async () => {
    const {V} = await freshAtlas();
    expect(V.querySelector(".gholder")).not.toBeNull();
    expect(text(V, ".brand .kick")).toBe("Atlas · 10 scènes · lieu × époque");
    const chips = [...V.querySelectorAll<HTMLButtonElement>(".a-decs .dchip")].map(b => b.textContent);
    expect(chips[0]).toBe("Toutes"); expect(chips).toContain("70s"); expect(chips).toContain("80s");
    expect([...V.querySelectorAll(".dbtn span")].map(s => s.textContent)).toEqual(["Ailleurs", "Avion"]);
    expect(V.textContent).not.toMatch(/taxi/i);                                  // le mot « taxi » est banni
  });

  it("une puce de décennie est mémorisée et grise les scènes qui n'en ont pas", async () => {
    const {V} = await freshAtlas();
    [...V.querySelectorAll<HTMLButtonElement>(".a-decs .dchip")].find(b => b.textContent === "70s")!.click();
    expect(JSON.parse(localStorage.getItem("ph17:set")!).dec).toBe(1970);
    expect(V.querySelector(".a-decs .dchip.on")!.textContent).toBe("70s");
    const setDim = mockGlobe.calls.find(c => c[0] === "setDim")![1][0] as (sc: {items: {y: number}[]}) => boolean;
    expect(setDim({items: [{y: 1985}]} as never)).toBe(true);                    // scène sans disque des 70s : grisée
  });

  it("curseur familier ↔ aventure : légende et réglage mémorisé", async () => {
    const {V, atlas} = await freshAtlas();
    expect([0, .3, .6, .9].map(atlas.advCaption)).toEqual(["la sélection", "+ même scène", "+ artistes voisins", "+ le reste du monde"]);
    const rg = V.querySelector<HTMLInputElement>(".advs input")!;
    rg.value = "0.9"; rg.dispatchEvent(new Event("input"));
    expect(text(V, ".advl")).toBe("+ le reste du monde");
    expect(JSON.parse(localStorage.getItem("ph17:set")!).adv).toBe(.9);
  });

  it("viseur : une scène dans l'anneau → encart, puis un extrait discret après un court instant", async () => {
    const {V, cb, atlas} = await freshAtlas();
    const CUR = await import("../src/features/discovery/curation");
    const tokyo = (CUR.SC as Map<string, never>).get("citypop")!;
    cb.onAim!(tokyo);
    expect(V.querySelector(".aimp")!.classList.contains("on")).toBe(true);
    expect(V.querySelector(".reticle")!.classList.contains("lock")).toBe(true);
    expect(text(V, ".aimp b")).toBe("City Pop");
    await vi.advanceTimersByTimeAsync(atlas.AIM_PREVIEW_MS + 50);
    expect(text(V, ".aimp .astat")).toMatch(/^♪ /);
    cb.onAim!(null);
    expect(V.querySelector(".aimp")!.classList.contains("on")).toBe(false);
  });

  it("toucher une scène ouvre sa fiche : histoire, Sélection PHØNO par décennie, « Fermer »", async () => {
    const {cb, calls} = await freshAtlas();
    const CUR = await import("../src/features/discovery/curation");
    cb.onPick((CUR.SC as Map<string, never>).get("afrobeat")!, 0, 0);
    const s = sheet();
    expect(s.classList.contains("on")).toBe(true);
    expect(s.querySelector(".sheet-x")).not.toBeNull();
    expect(text(s, ".sc-ht h2")).toBe("Afrobeat & highlife");
    expect(s.querySelectorAll(".sc-hist p").length).toBeGreaterThan(0);
    expect(text(s, ".curator")).toMatch(/^Sélection PHØNO/);
    expect(s.textContent).not.toMatch(/100 % humain/);
    const all = s.querySelectorAll(".grid3 .acard").length;
    expect(text(s, ".sc-decs .dchip")).toBe("Toutes · " + all);
    [...s.querySelectorAll<HTMLButtonElement>(".sc-decs .dchip")].find(b => b.textContent!.startsWith("70s"))!.click();
    expect(s.querySelectorAll(".grid3 .acard").length).toBeLessThan(all);
    [...s.querySelectorAll<HTMLButtonElement>(".sc-acts .big")].find(b => b.textContent === "Remplir le bac")!.click();
    expect(calls.bac[0]).toEqual(["afrobeat", 1970]);
    expect(mockGlobe.calls.some(c => c[0] === "focusScene" && c[1][0] === "afrobeat")).toBe(true);
  });

  it("« Sortir un disque » depuis une scène envoie un disque de la Sélection sur la platine", async () => {
    const {cb, calls} = await freshAtlas();
    const CUR = await import("../src/features/discovery/curation");
    cb.onPick((CUR.SC as Map<string, never>).get("reggae")!, 0, 0);
    [...sheet().querySelectorAll<HTMLButtonElement>(".sc-acts .big")].find(b => b.textContent === "Sortir un disque")!.click();
    await vi.advanceTimersByTimeAsync(10);
    expect(calls.play.length).toBe(1);
    expect(calls.play[0].al.why).toBe("Sélection Reggae & dub");
  });

  it("« Ailleurs » saute vers une scène lointaine et propose un disque", async () => {
    const {V} = await freshAtlas();
    (V.querySelector(".dbtn") as HTMLButtonElement).click();
    await vi.advanceTimersByTimeAsync(10);
    expect(mockGlobe.calls.some(c => c[0] === "focusScene")).toBe(true);
    expect(sheet().querySelector(".farban")).not.toBeNull();
    expect(text(sheet(), ".farban .kick")).toMatch(/^Ailleurs · /);
  });

  it("« Avion » : trois escales (ville + année), puis embarquement en file d'attente", async () => {
    const {V, calls} = await freshAtlas();
    [...V.querySelectorAll<HTMLButtonElement>(".dbtn")][1].click();
    await vi.advanceTimersByTimeAsync(10);
    const s = sheet();
    expect(s.querySelector(".sheet-x")).not.toBeNull();
    expect(s.querySelectorAll(".ticket .stop").length).toBe(3);
    expect(text(s, ".route")).toMatch(/^✈ .+ \d{4} → .+ \d{4} → .+ \d{4}$/);
    [...s.querySelectorAll<HTMLButtonElement>(".big")].find(b => b.textContent === "Embarquer")!.click();
    expect(calls.play.length).toBe(1);
    expect((calls.play[0].o as {queue: Album[]}).queue.length).toBe(2);
    expect((calls.play[0].o as {ctx: {label: string}}).ctx.label).toMatch(/^Vol · /);
  });
});

describe("globe : calculs de caméra et d'étiquettes", () => {
  it("prend toujours le plus court chemin en longitude, borne le zoom et la latitude", async () => {
    const m = await import("../src/features/atlas/globe-math");
    expect(m.lonDelta(170, -170)).toBe(20); expect(m.lonDelta(-170, 170)).toBe(-20); expect(m.lonDelta(0, 90)).toBe(90);
    expect(m.clampK(0.1)).toBe(m.K_MIN); expect(m.clampK(99)).toBe(m.K_MAX); expect(m.clampLat(89)).toBe(75);
    expect(m.vectorFade(1)).toBe(0); expect(m.vectorFade(8)).toBe(1);
    expect(m.ease(0)).toBe(0); expect(m.ease(1)).toBe(1);
  });
  it("centre une scène un peu au-dessus du milieu pour laisser la place à la fiche", async () => {
    const m = await import("../src/features/atlas/globe-math");
    expect(m.focusLat(35, undefined, 500)).toBe(35);
    expect(m.focusLat(35, 200, 500)).toBeLessThan(35);
    expect(m.focusLat(-60, 400, 450)).toBe(-70);
  });
  it("place les étiquettes sans chevauchement et hors des zones de l'en-tête et du dock", async () => {
    const m = await import("../src/features/atlas/globe-math");
    const screen = {w: 390, h: 800}, taken: [number, number, number, number][] = [];
    const a = m.placeLabel([200, 400], 80, "Tokyo · 1975–1989", screen, taken)!; taken.push(a.box);
    const b = m.placeLabel([205, 402], 80, "Tokyo · 1989–2001", screen, taken)!;
    expect(m.overlaps(a.box, b.box)).toBe(false);
    expect(m.placeLabel([200, 60], 80, "x", screen, [])).toBeNull();        // sous l'en-tête : pas d'étiquette
    expect(m.placeLabel([200, 760], 80, "x", screen, [])).toBeNull();       // derrière le dock : pas d'étiquette
    expect(m.sceneSub({lieu: "Tokyo · Shibuya", annees: "1989 – 2001"})).toBe("Tokyo · 1989–2001");
  });
});
