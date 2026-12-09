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
      setDim: rec("setDim"), setActive: rec("setActive"), setWorldFilter: rec("setWorldFilter"), hasGL: () => true, project: () => null, state: {lon: 0, lat: 0, k: 1, focus: null, active: null},
      focusScene: (id: string, o: FocusOpts = {}) => { mockGlobe.calls.push(["focusScene", [id, o]]); o.done?.(); },
      focusWorld: (id: string, o: FocusOpts = {}) => { mockGlobe.calls.push(["focusWorld", [id, o]]); o.done?.(); }};
  }
}));
vi.mock("../src/services/data", () => ({
  resolveItem: async (it: {a: string; t: string; y: number}) => ({id: "x" + it.t, t: it.t, a: it.a, year: it.y, src: "apple", cover: null}),
  resolvedSync: () => false, loadArtist: async () => [], dzRelated: async () => [], itunesDown: () => false, srcOf: () => "apple",
  albumTracks: async () => [{i: 0, n: 1, disc: 1, t: "Piste 1", ms: 200000, src: "https://audio.test/p.m4a", id: "t0"}],
  refreshTrack: async () => null, forgetTracks: () => {}, jsonp: async () => ({}), searchAlbumsAny: async () => [], probe: async () => [], quickProbe: async () => true
}));
vi.mock("../src/services/liner", () => ({historyText: async () => null, credits: async () => null, mbAlbum: async () => null,
  trimText: (t: string) => t,
  genreHistory: async (_id: string, fr: string | null) => fr ? {text: "L'arabesk est un genre musical turc.", url: "https://fr.wikipedia.org/wiki/Arabesk", lang: "fr", title: fr} : null}));
/* données de test : un genre avec des artistes vérifiés (arabesk), un sans (kizomba) */
vi.mock("../src/data/mondial-artistes", () => ({WORLD_ARTISTS: new Map([["arabesk", [
  {n: "Orhan Gencebay", dz: 101, am: null, dec: [1970, 1980]}, {n: "Müslüm Gürses", dz: 102, am: null, dec: [1970, 1980]}]]])}));
vi.mock("../src/data/mondial-liens", () => ({WORLD_LINKS: new Map([["arabesk", {qid: "Q1", fr: "Arabesk", en: "Arabesque (Turkish music)", exact: true}]])}));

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
    expect(text(V, ".brand .kick")).toMatch(/^Atlas · 10 scènes · \d{3,4} genres$/);   // 394 + genres ajoutés le 06/12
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

  it("plus de curseur familier ↔ aventure : le dock n'a que « Ailleurs » et « Avion »", async () => {
    const {V} = await freshAtlas();
    expect(V.querySelector(".a-dock input[type=range]")).toBeNull();
    expect(V.textContent).not.toMatch(/Familier|Aventure/);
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

  it("toucher une scène ouvre sa fiche : histoire, Sélection Tuneaway par décennie, « Fermer »", async () => {
    const {cb, calls} = await freshAtlas();
    const CUR = await import("../src/features/discovery/curation");
    cb.onPick((CUR.SC as Map<string, never>).get("afrobeat")!, 0, 0);
    const s = sheet();
    expect(s.classList.contains("on")).toBe(true);
    expect(s.querySelector(".sheet-x")).not.toBeNull();
    expect(text(s, ".sc-ht h2")).toBe("Afrobeat & highlife");
    expect(s.querySelectorAll(".sc-hist p").length).toBeGreaterThan(0);
    expect(text(s, ".curator")).toMatch(/^Sélection Tuneaway/);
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
    for (let i = 0; i < 400 && !calls.play.length; i++) await vi.advanceTimersByTimeAsync(20);   // machine lente (CI) : on attend sans délai fixe
    expect(calls.play.length).toBe(1);
    expect(calls.play[0].al.why).toBe("Sélection Reggae & dub");
  });

  it("« Ailleurs » saute vers une scène lointaine et propose un disque", async () => {
    const {V} = await freshAtlas();
    (V.querySelector(".dbtn") as HTMLButtonElement).click();
    for (let i = 0; i < 400 && !sheet()?.querySelector(".farban"); i++) await vi.advanceTimersByTimeAsync(20);
    expect(mockGlobe.calls.some(c => c[0] === "focusScene")).toBe(true);
    expect(sheet().querySelector(".farban")).not.toBeNull();
    expect(text(sheet(), ".farban .kick")).toMatch(/^Ailleurs · /);
  });

  it("« Avion » : trois escales (ville + année), puis embarquement en file d'attente", async () => {
    const {V, calls} = await freshAtlas();
    [...V.querySelectorAll<HTMLButtonElement>(".dbtn")][1].click();
    for (let i = 0; i < 400 && sheet().querySelectorAll(".ticket .stop").length < 3; i++) await vi.advanceTimersByTimeAsync(20);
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

describe("Atlas mondial : 394 genres à leur ville d'origine + genres ajoutés (06/12)", () => {
  it("données propres : pas de doublon avec les scènes signées, coordonnées et familles valides", async () => {
    const {WORLD, FAMILIES} = await import("../src/data/mondial");
    expect(WORLD.length).toBeGreaterThan(394);
    expect(WORLD.filter(g => g.origine).length).toBe(394);                     // les 394 d'origine gardent leur histoire écrite
    WORLD.forEach(g => expect(g.pays, g.id).toMatch(/^[A-Z]{2}$/));             // jamais de genre sans pays sur le globe
    const ids = WORLD.map(g => g.id); expect(new Set(ids).size).toBe(ids.length);
    ["citypop", "afrobeat", "reggae", "usjazz"].forEach(id => expect(ids).not.toContain(id));
    expect(WORLD.some(g => g.nom === "Scène locale")).toBe(false);              // plus d'entrées vides générées
    const fams = new Set(FAMILIES.map(f => f[0]));
    WORLD.forEach(g => { expect(fams.has(g.fam)).toBe(true); expect(Math.abs(g.ll[0])).toBeLessThanOrEqual(180); expect(Math.abs(g.ll[1])).toBeLessThanOrEqual(90); });
  });

  it("recherche : par nom, ville, pays ou artiste fondateur, sans accents ni majuscules", async () => {
    const {atlas} = await freshAtlas();
    expect(atlas.searchGenres("arabesk")[0].nom).toBe("Arabesk");
    expect(atlas.searchGenres("CITY POP")[0]).toMatchObject({kind: "scene", id: "citypop"});
    expect(atlas.searchGenres("barcelone").some(h => h.nom === "Rumba catalane")).toBe(true);
    expect(atlas.searchGenres("orhan gencebay").some(h => h.nom === "Arabesk")).toBe(true);
    expect(atlas.searchGenres("kizomba", "rock")).toEqual([]);                  // filtre de famille
  });

  it("la loupe ouvre la recherche ; choisir un genre fait voler le globe puis ouvre sa fiche", async () => {
    const {V} = await freshAtlas();
    (V.querySelector(".a-find") as HTMLButtonElement).click();
    const s = sheet();
    expect(s.querySelector(".gs-in")).not.toBeNull();
    const inp = s.querySelector<HTMLInputElement>(".gs-in")!;
    inp.value = "kizomba"; inp.dispatchEvent(new Event("input"));
    const row = [...s.querySelectorAll<HTMLButtonElement>(".gs-row")].find(r => r.textContent!.startsWith("Kizomba"))!;
    row.click();
    expect(mockGlobe.calls.some(c => c[0] === "focusWorld" && c[1][0] === "kizomba")).toBe(true);
    expect(text(sheet(), ".sc-ht h2")).toBe("Kizomba");
    expect(text(sheet(), ".sc-ht .kick")).toMatch(/^Luanda · /);
    expect(sheet().querySelector(".sheet-x")).not.toBeNull();
  });

  it("genre SANS artiste vérifié : juste la fiche (origine, ADN, voisins), aucun artiste ni bac", async () => {
    const {cb} = await freshAtlas();
    const {worldById} = await import("../src/data/mondial");
    cb.onPickWorld!(worldById.get("kizomba")!, 0, 0);
    const s = sheet();
    expect(text(s, ".sc-ht h2")).toBe("Kizomba");
    expect(s.querySelector(".sc-hist p")).not.toBeNull();
    expect(s.querySelectorAll(".wg-art").length).toBe(0);
    expect(s.querySelector(".sc-acts")).toBeNull();                             // ni « Sortir un disque », ni « Remplir le bac »
    expect(s.querySelector(".wg-wiki")).toBeNull();                             // pas de page Wikipédia sûre ici
    expect(s.querySelectorAll(".wg-near .wg-nb").length).toBe(6);              // genres voisins
  });

  it("genre AVEC artistes vérifiés : Wikipédia cité, artistes, bac strict ; les voisins ouvrent leur fiche", async () => {
    const {cb, calls} = await freshAtlas();
    const {worldById} = await import("../src/data/mondial");
    cb.onPickWorld!(worldById.get("arabesk")!, 0, 0);
    const s = sheet();
    expect(text(s, ".sc-ht h2")).toBe("Arabesk");
    await vi.advanceTimersByTimeAsync(20);
    expect(text(s, ".wg-wiki p")).toMatch(/genre musical turc/);
    expect(text(s, ".wg-src")).toMatch(/Wikipédia · Arabesk/); expect(text(s, ".wg-src")).toMatch(/CC BY-SA/);
    expect([...s.querySelectorAll(".wg-art")].map(b => b.textContent)).toEqual(["Orhan Gencebay", "Müslüm Gürses"]);
    expect(text(s, ".curator")).toMatch(/2 artistes vérifiés/);
    expect(s.textContent).not.toMatch(/Sélection Tuneaway/);                       // réservé aux 10 scènes signées
    [...s.querySelectorAll<HTMLButtonElement>(".sc-acts .big")].find(b => b.textContent === "Remplir le bac")!.click();
    expect(calls.bac[0]).toEqual(["arabesk", null]);
  });

  it("voisins : les plus proches sur la carte, même famille d'abord, jamais lui-même", async () => {
    const {atlas} = await freshAtlas();
    const {worldById} = await import("../src/data/mondial");
    const g = worldById.get("enka")!, nb = atlas.worldNeighbours(g);
    expect(nb.length).toBe(6); expect(nb.some(x => x.id === "enka")).toBe(false);
    expect(nb[0].fam).toBe(g.fam);
  });

  it("filtre de famille mémorisé (ph17:set) ; la décennie estompe les genres pas encore nés", async () => {
    const {V} = await freshAtlas();
    (V.querySelector(".a-find") as HTMLButtonElement).click();
    [...sheet().querySelectorAll<HTMLButtonElement>(".gs-fams .dchip")].find(b => b.textContent === "Électronique")!.click();
    expect(JSON.parse(localStorage.getItem("ph17:set")!).fam).toBe("electro");
    const last = mockGlobe.calls.filter(c => c[0] === "setWorldFilter").at(-1)![1] as [(g: {fam: string}) => boolean, (g: {debut: number | null}) => boolean];
    expect(last[0]({fam: "rock"})).toBe(true);                                 // autre famille : masquée
    expect(last[0]({fam: "electro"})).toBe(false);
    const {activeIn} = await import("../src/data/mondial");
    expect(activeIn({debut: 1995} as never, 1970)).toBe(false);                // pas encore né dans les 70s
    expect(activeIn({debut: 1965} as never, 1970)).toBe(true);
  });

  it("viseur sur un genre mondial : encart avec origine et « Ouvrir »", async () => {
    const {V, cb} = await freshAtlas();
    const {worldById} = await import("../src/data/mondial");
    cb.onAimWorld!(worldById.get("rumbacat")!);
    expect(V.querySelector(".aimp")!.classList.contains("on")).toBe(true);
    expect(text(V, ".aimp b")).toBe("Rumba catalane");
    (V.querySelector(".aimp .pill") as HTMLButtonElement).click();
    expect(text(sheet(), ".sc-ht h2")).toBe("Rumba catalane");
  });
});

describe("globe : calculs de caméra et d'étiquettes", () => {
  it("niveaux de détail : genres mondiaux invisibles en vue globale, en fondu au zoom", async () => {
    const m = await import("../src/features/atlas/globe-math");
    expect(m.worldAlpha(1)).toBe(0); expect(m.worldAlpha(m.K_WORLD_FULL)).toBe(1);
    expect(m.worldAlpha(1.6)).toBeGreaterThan(0); expect(m.worldAlpha(1.6)).toBeLessThan(1);
  });
  it("les points de genres restent nettement plus gros que les lumières des villes", async () => {
    const m = await import("../src/features/atlas/globe-math");
    expect(m.worldDotR(m.K_WORLD_FULL)).toBeGreaterThanOrEqual(2.9);
    expect(m.worldDotR(8)).toBeCloseTo(3.6);
    expect(m.worldDotR(3, true)).toBeGreaterThan(m.worldDotR(3) + 1);
  });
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
