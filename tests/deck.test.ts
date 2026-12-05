import {describe, it, expect, beforeEach, afterEach, vi} from "vitest";
import type {Album, Track} from "../src/core/types";
import type {EngineEvents} from "../src/features/platine/engine";

/* --- aucune requête réseau : catalogue et notes de pochette factices --- */
const TRACKS: Record<string, Track[]> = {};
vi.mock("../src/services/data", () => ({
  albumTracks: async (al: Album) => (TRACKS[String(al.id)] || []).map(t => ({...t})),
  refreshTrack: async () => null, forgetTracks: () => {},
  srcOf: (al: Album) => String(al.id || "").startsWith("dz") ? "deezer" : "apple",
  resolveItem: async () => null, resolvedSync: () => false, loadArtist: async () => [], dzRelated: async () => [],
  itunesDown: () => false, jsonp: async () => ({}), searchAlbumsAny: async () => [], probe: async () => [], quickProbe: async () => true
}));
vi.mock("../src/services/liner", () => ({
  historyText: async () => ({text: "Un disque majeur de la City Pop.", url: "https://fr.wikipedia.org/wiki/For_You", lang: "fr", title: "For You"}),
  credits: async () => ({mb: {rg: "rg1", date: "1982-01-21"}, label: "Air Records", catno: "RAL-8801", country: "JP", format: "12\" Vinyl", credits: [{role: "Production", names: ["Tatsuro Yamashita"]}], url: "https://musicbrainz.org/release/r1"}),
  mbAlbum: async () => null
}));

const SHELL = `<div id="app"><main id="views"><section class="view" id="v-deck"></section></main>
<div id="scrim"></div><div id="sheet" aria-hidden="true"><div id="sheetin"></div></div><div id="toast"></div></div>`;
const mkTracks = (n: number): Track[] => Array.from({length: n}, (_, i) => ({i, n: i + 1, disc: 1, t: "Piste " + (i + 1), a: "Tatsuro Yamashita", ms: 240000, src: "https://audio.test/" + i + ".m4a", id: "t" + i}));
const FOR_YOU: Album = {id: "1", t: "For You", a: "Tatsuro Yamashita", year: 1982, y0: 1982, sc: "citypop", cc2: "JP", url: "https://music.apple.com/x", why: "Sélection City Pop"};

function fakeEngine() {
  let ev: EngineEvents | null = null;
  return {kind: "fake", full: false, loaded: null as Track | null, t: 0, d: 30,
    load(tr: Track) { this.loaded = tr; }, play() { queueMicrotask(() => ev?.playing()); return Promise.resolve(); }, retry() { return this.play(); }, pause() {}, seek(t: number) { this.t = t; },
    isLoaded(tr?: Track | null) { return !!tr && this.loaded === tr; }, unlock() {}, bind(x: EngineEvents) { ev = x; }, fire(n: keyof EngineEvents) { ev?.[n](); }};
}
async function freshDeck() {
  vi.resetModules();
  document.body.innerHTML = SHELL;
  const pl = await import("../src/features/platine/player");
  const deck = await import("../src/features/platine/ui-deck");
  const eng = fakeEngine(); pl.setEngine(eng);
  const V = document.getElementById("v-deck")!;
  deck.mountDeck(V);
  return {pl, deck, eng, V};
}
const text = (root: ParentNode, sel: string) => root.querySelector(sel)?.textContent || "";

beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); TRACKS["1"] = mkTracks(6); });
afterEach(() => vi.useRealTimers());

describe("écran Platine", () => {
  it("sans disque : la platine attend, avec un accès à l'Atlas", async () => {
    const {V} = await freshDeck();
    expect(text(V, ".kick")).toBe("Aucun disque");
    expect(V.textContent).toContain("La platine attend un disque.");
    expect(V.querySelector(".rega")).not.toBeNull();
  });

  it("affiche le disque, la face A, et dit honnêtement « Extrait 30 s »", async () => {
    const {pl, V} = await freshDeck();
    await pl.load(FOR_YOU);
    expect(text(V, ".dk-meta h2")).toBe("For You");
    expect(text(V, ".dk-meta p")).toBe("Tatsuro Yamashita · 1982");
    expect(text(V, ".badge")).toBe("Extrait 30 s · Apple Music");
    expect(text(V, ".kick")).toBe("Face A");
    expect([...V.querySelectorAll(".sides button")].map(b => b.textContent)).toEqual(["Face A", "Face B"]);
    expect(V.querySelectorAll(".trk").length).toBe(3);
    expect(text(V, ".dk-ctx")).toBe("Pourquoi ce disque : Sélection City Pop");
    expect(text(V, ".dk-msg")).toBe("Touche lecture : le disque tourne, le bras se pose, la musique part.");
    expect(V.querySelector(".rega")!.getAttribute("data-theme")).toBe("graphite");
  });

  it("commandes sous le pouce : ❤ · ⏮ · ⏯ · ⏭ · 🔖 ; « Mettre de côté » n'est plus à côté du titre", async () => {
    const {pl, V} = await freshDeck();
    await pl.load(FOR_YOU);
    expect([...V.querySelectorAll(".dk-ctl > button")].map(b => b.getAttribute("aria-label"))).toEqual(["Coup de cœur", "Piste précédente", "Lecture / pause", "Piste suivante", "Mettre de côté"]);
    expect(V.querySelector(".dk-now .keep")).toBeNull();                               // plus de doublon près du titre
  });

  it("coup de cœur : le morceau en cours est gardé (ph17:heart), le cœur s'allume, et s'éteint au morceau suivant", async () => {
    const {pl, V} = await freshDeck();
    await pl.load(FOR_YOU);
    const heart = V.querySelector<HTMLButtonElement>(".dk-ctl .heart")!;
    heart.click();
    expect(heart.classList.contains("on")).toBe(true);
    expect(JSON.parse(localStorage.getItem("ph17:heart")!)[0]).toMatchObject({t: "For You", a: "Tatsuro Yamashita", tr: {i: 0, t: "Piste 1"}});
    expect(text(document.body, "#toast")).toBe("Coup de cœur · Piste 1");
    pl.playTrack(1); await vi.advanceTimersByTimeAsync(3000);
    expect(heart.classList.contains("on")).toBe(false);                                // autre morceau : pas (encore) aimé
    pl.playTrack(0); await vi.advanceTimersByTimeAsync(3000);
    expect(heart.classList.contains("on")).toBe(true);
    heart.click();                                                                      // retiré
    expect(JSON.parse(localStorage.getItem("ph17:heart")!)).toEqual([]);
  });

  it("aucun bouton « poser le diamant » : la touche lecture fait tout", async () => {
    const {pl, V} = await freshDeck();
    await pl.load(FOR_YOU);
    expect(V.textContent).not.toMatch(/diamant/i);
    (V.querySelector(".pp") as HTMLButtonElement).click();
    expect(text(V, ".dk-msg")).toBe("Le bras se pose…");
    expect(V.querySelector(".rega")!.classList.contains("spin")).toBe(true);
    expect(V.querySelector(".rega")!.classList.contains("armdown")).toBe(true);
    vi.advanceTimersByTime(pl.ARM_DROP_MS + 10);
    expect(pl.P.state).toBe("playing");
    expect(V.querySelector(".trk.cur b")!.textContent).toBe("Piste 1");
  });

  it("le bras pivote levé (1 s), puis se pose (1 s), puis le son part ; le disque tourne dès le clic", async () => {
    const {pl, eng, V} = await freshDeck();
    await pl.load(FOR_YOU);
    const deck = V.querySelector(".rega")!;
    (V.querySelector(".pp") as HTMLButtonElement).click();
    expect(deck.classList.contains("spin")).toBe(true);           // le plateau tourne tout de suite
    expect(deck.classList.contains("cue-up")).toBe(true);         // bras levé pendant le pivot
    expect((deck as HTMLElement).style.getPropertyValue("--arm")).toBe("31deg");
    vi.advanceTimersByTime(pl.ARM_SWING_MS);
    expect(deck.classList.contains("cue-up")).toBe(false);        // le diamant descend…
    expect(eng.loaded).toBeNull();                                // …toujours pas de son
    vi.advanceTimersByTime(pl.CUE_DROP_MS);
    expect(pl.P.state).toBe("playing");
    expect(eng.loaded?.i).toBe(0);
    expect(deck.classList.contains("spin")).toBe(true);
  });

  it("pause : le disque s'arrête (sans être remis à zéro) ; lecture : il repart", async () => {
    const {pl, V} = await freshDeck();
    await pl.load(FOR_YOU, {autoplay: true});
    const deck = V.querySelector(".rega")!;
    expect(deck.classList.contains("spin")).toBe(true);
    pl.toggle(); expect(deck.classList.contains("spin")).toBe(false);
    expect(V.querySelector(".rega")).toBe(deck);                  // même élément : pas de redessin, donc pas de saut
    pl.toggle(); expect(deck.classList.contains("spin")).toBe(true);
  });

  it("retourner le disque n'arrête pas la rotation : l'animation est sur une autre couche et s'efface", async () => {
    const {pl, eng, V} = await freshDeck();
    await pl.load(FOR_YOU, {autoplay: true});
    eng.fire("ended"); eng.fire("ended"); eng.fire("ended");
    (V.querySelector(".flipcard button") as HTMLButtonElement).click();
    const flip = V.querySelector(".rg-flip")!, disc = V.querySelector(".rg-disc")!;
    expect(flip.classList.contains("flipping")).toBe(true);
    expect(disc.classList.contains("flipping")).toBe(false);
    flip.dispatchEvent(new Event("animationend"));
    expect(flip.classList.contains("flipping")).toBe(false);
    expect(V.querySelector(".rega")!.classList.contains("spin")).toBe(true);
  });

  it("fin de face : la carte « Retourner le disque » apparaît et lance la face B", async () => {
    const {pl, eng, V} = await freshDeck();
    await pl.load(FOR_YOU, {autoplay: true});
    eng.fire("ended"); eng.fire("ended"); eng.fire("ended");
    const card = V.querySelector(".flipcard")!;
    expect(card.classList.contains("on")).toBe(true);
    expect(text(card, "b")).toBe("Fin de la face A · face B ensuite");
    (card.querySelector("button") as HTMLButtonElement).click();
    expect(pl.P.side).toBe(1);
    expect(card.classList.contains("on")).toBe(false);
    expect(text(V, ".kick")).toBe("Face B");
  });

  it("toucher la pochette ouvre les notes : histoire Wikipédia + crédits MusicBrainz, sources citées", async () => {
    const {pl, V} = await freshDeck();
    await pl.load(FOR_YOU);
    const sl = V.querySelector(".dk-sleeve")!;
    sl.dispatchEvent(new PointerEvent("pointerdown", {clientY: 300})); sl.dispatchEvent(new PointerEvent("pointerup", {clientY: 300}));
    await vi.runAllTimersAsync();
    const sheet = document.getElementById("sheet")!;
    expect(sheet.classList.contains("on")).toBe(true);
    expect(sheet.textContent).toContain("Un disque majeur de la City Pop.");
    expect(sheet.textContent).toContain("Air Records");
    expect(sheet.textContent).toContain("RAL-8801");
    expect(sheet.textContent).toContain("Tatsuro Yamashita");
    const chips = [...sheet.querySelectorAll(".chip")].map(a => a.textContent);
    expect(chips).toContain("Texte : Wikipédia · CC BY-SA");
    expect(chips).toContain("Crédits : MusicBrainz · CC0");
  });

  it("notes de pochette : un bouton « Fermer » (chevron bas) en haut à droite referme la fiche d'un appui", async () => {
    const {pl, V} = await freshDeck();
    await pl.load(FOR_YOU);
    [...V.querySelectorAll<HTMLButtonElement>(".dk-foot .tog")].find(b => b.textContent === "Notes de pochette")!.click();
    const sheet = document.getElementById("sheet")!;
    expect(sheet.classList.contains("on")).toBe(true);
    const x = sheet.querySelector<HTMLButtonElement>(".grab .sheet-x")!;
    expect(x).not.toBeNull();
    expect(x.getAttribute("aria-label")).toBe("Fermer");
    expect(x.innerHTML).toContain("m5 9 7 7 7-7");                       // chevron vers le bas
    x.dispatchEvent(new PointerEvent("pointerdown", {bubbles: true}));  // l'appui ne lance pas le glissement…
    expect(sheet.style.transform).toBe("");
    x.click();                                                          // …et le referme
    expect(sheet.classList.contains("on")).toBe(false);
    expect(document.getElementById("scrim")!.classList.contains("on")).toBe(false);
  });

  it("le craquement se coupe et le réglage est mémorisé (ph17:set)", async () => {
    const {pl, V} = await freshDeck();
    await pl.load(FOR_YOU);
    const cr = [...V.querySelectorAll<HTMLButtonElement>(".dk-foot .tog")].find(b => b.textContent === "Craquement")!;
    expect(cr.classList.contains("on")).toBe(true);
    cr.click();
    expect(cr.classList.contains("on")).toBe(false);
    expect(JSON.parse(localStorage.getItem("ph17:set")!).crackle).toBe(false);
  });
});

describe("textes de la Platine", () => {
  it("message de reprise : face, piste et minute", async () => {
    const {deck} = await freshDeck();
    const p = {al: FOR_YOU, tracks: mkTracks(6), sides: [{l: "A", idx: [0, 1, 2]}, {l: "B", idx: [3, 4, 5]}], side: 1, i: 4, state: "paused" as const, queue: [], ctx: null, msg: "", started: true, pendingSeek: 72};
    expect(deck.deckMessage(p)).toBe("Reprise · face B, piste 2 à 1:12");
    expect(deck.deckMessage({...p, pendingSeek: 1})).toBe("Reprise · face B, piste 2");
  });

  it("secours Deezer signalé, écoute intégrale prête pour MusicKit", async () => {
    const {deck} = await freshDeck();
    expect(deck.sourceBadge({...FOR_YOU, id: "dz42"}, false)).toBe("Extrait 30 s · Deezer (secours)");
    expect(deck.sourceBadge(FOR_YOU, true)).toBe("Écoute intégrale");
  });

  it("platine DJ : START/STOP lance et arrête vraiment ; 33/45 ne changent que la rotation à l'écran", async () => {
    const {pl, V} = await freshDeck();
    await pl.load(FOR_YOU);
    const deck = V.querySelector<HTMLElement>(".rega")!;
    (deck.querySelector(".tt-hit.ss") as HTMLButtonElement).click();
    expect(deck.classList.contains("spin")).toBe(true);                     // même effet que le bouton lecture
    vi.advanceTimersByTime(pl.ARM_SWING_MS + pl.CUE_DROP_MS);
    expect(pl.P.state).toBe("playing");
    (deck.querySelector(".tt-hit.ss") as HTMLButtonElement).click();
    expect(pl.P.state).toBe("paused");
    expect(deck.dataset.speed).toBe("33");
    const k45 = deck.querySelector<HTMLButtonElement>(".tt-hit.k45")!; k45.click();
    expect(deck.dataset.speed).toBe("45"); expect(k45.getAttribute("aria-pressed")).toBe("true");
    expect(document.getElementById("toast")!.textContent).toMatch(/le son ne change pas/);   // dit honnêtement
    (deck.querySelector(".tt-hit.k33") as HTMLButtonElement).click(); expect(deck.dataset.speed).toBe("33");
    /* aucune marque réelle sur l'appareil, et le fader de pitch n'est pas une commande */
    expect(deck.textContent).toContain("Tuneaway");
    expect(deck.querySelector(".tt-hit.pitch,input[type=range]")).toBeNull();
  });

  it("platine sans disque : START/STOP explique quoi faire au lieu de ne rien faire", async () => {
    const {V} = await freshDeck();
    (V.querySelector(".rega .tt-hit.ss") as HTMLButtonElement).click();
    expect(document.getElementById("toast")!.textContent).toMatch(/Pose d'abord un disque/);
    expect(V.querySelector(".rg-label.blank")!.textContent).toBe("Tuneaway");
  });

  it("le bras avance dans la face : repos 5°, début 31°, fin 45°", async () => {
    const tt = await import("../src/features/platine/turntable");
    expect(tt.armAngle(false, .5)).toBe(5);
    expect(tt.armAngle(true, 0)).toBe(31);
    expect(tt.armAngle(true, 1)).toBe(45);
    expect(tt.armAngle(true, 3)).toBe(45);
  });

  it("« Écouter en entier » : 4 plateformes, lien direct si connu, et l'extrait se met en pause avant d'ouvrir", async () => {
    TRACKS["1"] = mkTracks(3).map((t, i) => ({...t, url: i === 0 ? "https://music.apple.com/fr/album/for-you/1?i=11" : null}));
    const {pl, V} = await freshDeck();
    await pl.load(FOR_YOU);
    const b = V.querySelector<HTMLButtonElement>(".lbtn")!;
    expect(b.textContent).toBe("Écouter en entier");
    (V.querySelector(".tt-hit.ss") as HTMLButtonElement).click(); vi.advanceTimersByTime(pl.ARM_SWING_MS + pl.CUE_DROP_MS);
    expect(pl.P.state).toBe("playing");
    b.click();
    const rows = [...document.querySelectorAll<HTMLAnchorElement>("#lpop .lrow")];
    expect(rows.map(r => r.textContent!.replace("↗", ""))).toEqual(["Deezer", "Spotify", "Apple Music", "YouTube Music"]);
    expect(b.getAttribute("aria-expanded")).toBe("true");
    expect(rows[2].href).toBe("https://music.apple.com/fr/album/for-you/1?i=11");             // lien direct de la piste
    expect(rows[1].href).toBe("https://open.spotify.com/search/Tatsuro%20Yamashita%20Piste%201");
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    rows[1].click();
    expect(open).toHaveBeenCalledWith("https://open.spotify.com/search/Tatsuro%20Yamashita%20Piste%201", "_blank", "noopener,noreferrer");
    expect(pl.P.state).toBe("paused");                                                        // jamais deux sons en même temps
    expect(b.getAttribute("aria-expanded")).toBe("false");
    /* Échap referme */
    b.click(); expect(document.querySelector("#lpop.on, #lpop:not(.out)")).not.toBeNull();
    document.dispatchEvent(new KeyboardEvent("keydown", {key: "Escape"}));
    expect(b.getAttribute("aria-expanded")).toBe("false");
    open.mockRestore();
  });

  it("« Pressage » : le tiroir change la matière du disque en direct et la garde (ph17:vinyl-style)", async () => {
    const {pl, V} = await freshDeck();
    await pl.load(FOR_YOU);
    (V.querySelector(".dk-press") as HTMLButtonElement).click();
    const sh = document.getElementById("sheet")!;
    expect(sh.classList.contains("on")).toBe(true);
    expect(document.getElementById("scrim")!.classList.contains("clear")).toBe(true);         // pas de voile : on voit le disque
    const tabs = [...sh.querySelectorAll<HTMLButtonElement>(".vyp-fin button")];
    expect(tabs.map(t => t.textContent)).toEqual(["Noir", "Opaque", "Cristal", "Marbré", "Splatter"]);
    tabs[2].click();
    expect(document.documentElement.dataset.vy).toBe("crystal");
    expect(document.documentElement.style.getPropertyValue("--vy-base")).toMatch(/^rgba\(.+,0\.3\)$/);
    expect(JSON.parse(localStorage.getItem("ph17:vinyl-style")!)).toMatchObject({finish: "crystal", opacity: .3});
    expect(sh.querySelectorAll(".vyp-chip").length).toBe(4);
    tabs[1].click();
    const chips = [...sh.querySelectorAll<HTMLButtonElement>(".vyp-chip")];
    expect(chips.length).toBe(6);
    chips[2].click();                                                                          // bleu cobalt
    expect(JSON.parse(localStorage.getItem("ph17:vinyl-style")!)).toMatchObject({finish: "opaque", primaryColor: "#1D46A8", opacity: 1});
    expect(chips[2].getAttribute("aria-pressed")).toBe("true");
    expect((sh.querySelector(".vyp-op") as HTMLElement).hidden).toBe(true);                  // pas d'opacité sur un disque opaque
    (sh.querySelector(".vyp-reset") as HTMLButtonElement).click();
    expect(document.documentElement.dataset.vy).toBeUndefined();                             // noir classique : rendu d'origine
    expect(JSON.parse(localStorage.getItem("ph17:vinyl-style")!).finish).toBe("classic");
    expect(V.querySelector(".rg-disc .rg-press")).not.toBeNull();
  });
});
