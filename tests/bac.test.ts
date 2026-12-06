import {describe, it, expect, beforeEach, afterEach, vi} from "vitest";
import type {Album} from "../src/core/types";

/* --- catalogue factice : chaque disque de la Sélection est trouvé ; « Ailleurs » aussi. Aucun appel réseau --- */
vi.mock("../src/services/data", () => ({
  resolveItem: async (it: {a: string; t: string; y: number}) => ({id: "x" + it.t, t: it.t, a: it.a, year: it.y, src: "apple", cover: null}),
  resolvedSync: () => false, loadArtist: async () => [], dzRelated: async () => [], itunesDown: () => false,
  srcOf: () => "apple", albumTracks: async () => [], refreshTrack: async () => null, forgetTracks: () => {},
  jsonp: async () => ({}), searchAlbumsAny: async () => [], probe: async () => [], quickProbe: async () => true
}));
vi.mock("../src/services/liner", () => ({historyText: async () => null, credits: async () => null, mbAlbum: async () => null}));

const SHELL = `<div id="app"><main id="views"><section class="view" id="v-bac"></section></main>
<div id="scrim"></div><div id="sheet" aria-hidden="true"><div id="sheetin"></div></div><div id="toast"></div></div>`;

/* le bac du test précédent est arrêté : ses chargements encore en route ne touchent plus la page du test suivant */
let lastBac: {bacState: {tok: number}} | null = null;
async function freshBac() {
  vi.resetModules();
  document.body.innerHTML = SHELL;
  const bac = await import("../src/features/bac/ui-bac");
  lastBac = bac;
  const crate = await import("../src/features/bac/crate3d");
  const st = await import("../src/core/store");
  const {NAV} = await import("../src/app/nav");
  const played: {al: Album; o: unknown}[] = [];
  NAV.play = (al: Album, o?: unknown) => { played.push({al, o}); };
  const V = document.getElementById("v-bac")!;
  bac.mountBac(V); bac.showBac();
  await vi.advanceTimersByTimeAsync(50);   // le flux sort ses premiers disques
  /* disque par disque : on attend que les premiers soient là (la machine de test peut être lente) */
  /* vi.waitFor attend aussi en temps réel (chargements de modules) tout en avançant l'horloge factice */
  await vi.waitFor(() => { if (bac.bacState.pool.length < 6 && !bac.bacState.done) throw new Error("bac pas prêt"); }, {timeout: 4000, interval: 20}).catch(() => {});
  await vi.advanceTimersByTimeAsync(50);
  return {bac, crate, st, V, played};
}
/** avance l'horloge factice, puis laisse finir en temps réel un chargement en cours (machine de test lente) */
const REAL_ST = globalThis.setTimeout;
async function step(bac: {bacState: {loading: boolean}}, ms: number) {
  await vi.advanceTimersByTimeAsync(ms);
  for (let k = 0; k < 100 && bac.bacState.loading; k++) { await new Promise(r => REAL_ST(r, 10)); await vi.advanceTimersByTimeAsync(20); }
}
const text = (root: ParentNode, sel: string) => root.querySelector(sel)?.textContent || "";
const active = (V: HTMLElement) => V.querySelector<HTMLElement>("#bin .rec.on")!;
const activeTitle = (V: HTMLElement) => text(V, "#bin .rec.on .rec-top b");
/** geste au doigt sur un élément du bac */
function gesture(target: Element, from: [number, number], to: [number, number], steps = 6, msPerStep = 16) {
  const at = (t: string, x: number, y: number, ts: number) => target.dispatchEvent(new PointerEvent(t, {bubbles: true, clientX: x, clientY: y, pointerType: "touch", pointerId: 1, timeStamp: ts} as PointerEventInit));
  let ts = 1000; at("pointerdown", from[0], from[1], ts);
  for (let k = 1; k <= steps; k++) { ts += msPerStep; at("pointermove", from[0] + (to[0] - from[0]) * k / steps, from[1] + (to[1] - from[1]) * k / steps, ts); }
  at("pointerup", to[0], to[1], ts);
}
/** même geste, mais l'horloge avance entre deux mouvements (la vitesse du doigt est alors mesurable) */
async function gestureTimed(target: Element, from: [number, number], to: [number, number], steps: number, msPerStep: number) {
  const at = (t: string, x: number, y: number) => target.dispatchEvent(new PointerEvent(t, {bubbles: true, clientX: x, clientY: y, pointerType: "touch", pointerId: 1}));
  at("pointerdown", from[0], from[1]);
  for (let k = 1; k <= steps; k++) { await vi.advanceTimersByTimeAsync(msPerStep); at("pointermove", from[0] + (to[0] - from[0]) * k / steps, from[1] + (to[1] - from[1]) * k / steps); }
  at("pointerup", to[0], to[1]);
}

/* horloge entièrement simulée, animations comprises (sinon elles tournent en temps réel et les tests deviennent aléatoires) */
beforeEach(() => { localStorage.clear(); vi.useFakeTimers({toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "setImmediate", "clearImmediate", "Date", "requestAnimationFrame", "cancelAnimationFrame", "performance"]}); });
afterEach(() => { if (lastBac) lastBac.bacState.tok++; lastBac = null; vi.useRealTimers(); });

describe("Bac plein écran", () => {
  it("le bac prend toute la place : plus de bandeau, le disque du jour est une pastille en haut à droite", async () => {
    const {V} = await freshBac();
    expect(V.querySelector(".daycard")).toBeNull();                       // plus de gros bloc
    const head = V.querySelector(".bac-head")!;
    expect(head.querySelector(".daybadge")).not.toBeNull();               // pastille dans l'en-tête
    const kids = [...V.children].map(c => c.className.split(" ")[0]);
    expect(kids).toEqual(["vhead", "binbox", "bwhy", "bend", "crow"]);     // en-tête · bac · pourquoi · barre fine
    (head.querySelector(".daybadge") as HTMLButtonElement).click();
    const sheet = document.getElementById("sheet")!;
    expect(sheet.querySelector(".daycard.full")).not.toBeNull();
    sheet.querySelector<HTMLButtonElement>(".sheet-x")!.click();
    expect(sheet.classList.contains("on")).toBe(false);
  });

  it("chaque disque a une tranche : titre en gras + artiste, couleur tirée de la pochette, texte lisible", async () => {
    const {V, bac} = await freshBac();
    const recs = V.querySelectorAll<HTMLElement>("#bin .rec");
    expect(recs.length).toBe(Math.min(bac.bacState.pool.length, bac.WINDOW_AHEAD + 1));   // fenêtre : le devant et 6 derrière
    const al = bac.bacState.pool[0], r = recs[0];
    expect(r.querySelector(".rec-top b")!.textContent).toBe(al.t);
    expect(r.querySelector(".rec-top span")!.textContent).toBe(al.a + " · " + al.year);
    expect(r.style.getPropertyValue("--tint")).toMatch(/^#[0-9a-f]{6}$/);
    expect(["#17140f", "#f6f0e6"]).toContain(r.style.getPropertyValue("--tint-ink"));
    expect(text(V, "#bwhy")).toBe("Pourquoi ce disque : Sélection City Pop");
  });

  it("le disque de devant est entier et droit ; ceux de derrière montent, reculent et s'inclinent", async () => {
    const {V} = await freshBac();
    const recs = [...V.querySelectorAll<HTMLElement>("#bin .rec")];
    expect(recs[0].classList.contains("on")).toBe(true);
    expect(recs[0].style.transform).toContain("rotateX(0.00deg)");
    expect(recs[1].style.transform).toMatch(/rotateX\(16\.00deg\)/);         // penché vers le fond du bac
    expect(+recs[0].style.zIndex).toBeGreaterThan(+recs[1].style.zIndex);  // le devant passe devant
    expect(recs[3].style.visibility).toBe("");                               // 3 disques lisibles derrière
    expect(recs[4].style.visibility).toBe("hidden");                         // au-delà : caché derrière les autres, jamais de fondu
  });
});

describe("feuilleter", () => {
  it("tirer vers le bas : le disque de devant bascule vers l'avant et révèle le suivant", async () => {
    const {V, bac, crate} = await freshBac();
    const second = bac.bacState.pool[1].t;
    gesture(V.querySelector("#bin")!, [200, 300], [200, 300 + crate.DRAG_PX_PER_RECORD], 8, 40);   // geste lent
    await vi.advanceTimersByTimeAsync(800);
    expect(activeTitle(V)).toBe(second);
    const first = V.querySelector<HTMLElement>('#bin .rec[data-i="0"]')!;
    expect(first.style.visibility).toBe("hidden");                           // basculé à plat vers toi : il a disparu
  });

  it("pousser vers le haut : on revient au disque d'avant", async () => {
    const {V, bac, crate} = await freshBac();
    const firstT = bac.bacState.pool[0].t, bin = V.querySelector("#bin")!;
    gesture(bin, [200, 300], [200, 300 + crate.DRAG_PX_PER_RECORD], 8, 40); await vi.advanceTimersByTimeAsync(800);
    gesture(bin, [200, 400], [200, 400 - crate.DRAG_PX_PER_RECORD], 8, 40); await vi.advanceTimersByTimeAsync(800);
    expect(activeTitle(V)).toBe(firstT);
  });

  it("avant le premier disque, le bac résiste puis revient (pas de vide)", async () => {
    const {V, bac} = await freshBac();
    gesture(V.querySelector("#bin")!, [200, 400], [200, 100], 8, 40);
    await vi.advanceTimersByTimeAsync(800);
    expect(bac.bacState.pos).toBe(0);
    expect(activeTitle(V)).toBe(bac.bacState.pool[0].t);
  });

  it("toucher un disque derrière le fait venir devant", async () => {
    const {V, bac} = await freshBac();
    const r2 = V.querySelector('#bin .rec[data-i="2"] .cov')!;
    gesture(r2, [200, 150], [200, 150], 0);
    await vi.advanceTimersByTimeAsync(800);
    expect(activeTitle(V)).toBe(bac.bacState.pool[2].t);
  });

  it("infini vers le bas : le bac se recharge tout seul avant d'arriver au bout", async () => {
    const {V, bac} = await freshBac();
    const before = bac.bacState.pool.length;
    bac.goTo(before - 2); await vi.advanceTimersByTimeAsync(1000);
    expect(bac.bacState.pool.length).toBeGreaterThan(before);
    /* fenêtre : seules les pochettes proches du devant sont dans la page, quelle que soit la longueur du bac */
    const shown = [...V.querySelectorAll<HTMLElement>("#bin .rec")].map(r => +r.dataset.i!).sort((a, b) => a - b);
    expect(shown.length).toBeLessThanOrEqual(bac.WINDOW_BEHIND + bac.WINDOW_AHEAD + 2);
    expect(shown).toContain(bac.bacState.i);
    expect(Math.min(...shown)).toBeGreaterThanOrEqual(bac.bacState.i - bac.WINDOW_BEHIND - 1);
  });

  it("une recherche vide ne met pas fin au bac : seul le flux dit quand c'est fini", async () => {
    const {bac} = await freshBac();
    const B = bac.bacState, n0 = B.pool.length; let calls = 0;
    B.st = {...B.st!, done: false, next: async () => { calls++; return calls <= 3 ? [] : [{id: "z" + calls, t: "Disque " + calls, a: "Artiste " + calls, year: 1982, src: "apple", cover: null} as unknown as Album]; }};
    B.done = false; B.loading = false;
    bac.goTo(B.pool.length - 1); await step(bac, 1200);
    expect(B.pool.length).toBeGreaterThan(n0);   // 3 recherches vides, puis des disques : le bac continue
    expect(B.done).toBe(false);
  });

  it("long bac : la page ne garde qu'une poignée de pochettes, et un geste ne recalcule qu'une fois par image", async () => {
    const {V, bac} = await freshBac();
    for (let k = 0; k < 14 && bac.bacState.pool.length < 80; k++) { bac.goTo(bac.bacState.pool.length - 1); await step(bac, 1200); }
    expect(bac.bacState.pool.length).toBeGreaterThan(bac.WINDOW_BEHIND + bac.WINDOW_AHEAD + 4);   // plus de disques que la fenêtre
    expect(V.querySelectorAll("#bin .rec").length).toBeLessThanOrEqual(bac.WINDOW_BEHIND + bac.WINDOW_AHEAD + 2);
    let raf = 0; const orig = window.requestAnimationFrame; window.requestAnimationFrame = ((cb: FrameRequestCallback) => { raf++; return orig(cb); }) as typeof window.requestAnimationFrame;
    const bin = V.querySelector("#bin")!;
    bin.dispatchEvent(new PointerEvent("pointerdown", {bubbles: true, clientX: 200, clientY: 300, pointerId: 1}));
    for (let k = 1; k <= 30; k++) bin.dispatchEvent(new PointerEvent("pointermove", {bubbles: true, clientX: 200, clientY: 300 - k * 3, pointerId: 1}));
    expect(raf).toBeLessThanOrEqual(2);                                                 // 30 mouvements du doigt → 1 calcul à la prochaine image
    window.requestAnimationFrame = orig;
    bin.dispatchEvent(new PointerEvent("pointerup", {bubbles: true, clientX: 200, clientY: 210, pointerId: 1}));
  });

  it("genre strict : en City Pop, 100 % City Pop jusqu'au bout — jamais d'autre style, même en mode aventure", async () => {
    localStorage.setItem("ph17:set", JSON.stringify({adv: 1}));          // curseur à fond sur « aventure »
    const {bac, V} = await freshBac();
    for (let k = 0; k < 15; k++) { bac.goTo(bac.bacState.pool.length - 1); await step(bac, 1200); }
    const pool = bac.bacState.pool;
    expect(pool.length).toBeGreaterThan(10);
    pool.forEach(al => { expect(al.sc).toBe("citypop"); expect(String(al.why)).not.toMatch(/Ailleurs|Voisin/); });
    const keys = pool.map(al => al.a + "|" + al.t);
    expect(new Set(keys).size).toBe(keys.length);                                 // jamais deux fois le même
    /* au bout du genre : on le dit et on propose « Tous les genres » (choix explicite) */
    expect(bac.bacState.done).toBe(true);
    expect(text(V, "#bwhy")).toBe("Tout le City Pop disponible t'a été proposé.");
    const choices = [...V.querySelectorAll<HTMLButtonElement>("#bend .lnk")].map(b => b.textContent);
    expect(choices).toEqual(["Tous les genres", "Changer de scène", "Revoir les déjà proposés"]);
  });

  it("époque choisie épuisée : le bac continue sur les autres époques du MÊME genre", async () => {
    const {bac, V} = await freshBac();
    V.querySelector<HTMLButtonElement>(".bac-title")!.click();
    const sheet = document.getElementById("sheet")!;
    [...sheet.querySelectorAll<HTMLButtonElement>(".dchip")].find(b => b.textContent === "70s")!.click();
    [...sheet.querySelectorAll<HTMLButtonElement>(".big")].find(b => b.textContent === "Remplir le bac")!.click();
    for (let k = 0; k < 12; k++) { bac.goTo(bac.bacState.pool.length - 1); await step(bac, 1200); }
    const decs = new Set(bac.bacState.pool.map(al => Math.floor(Number(al.year) / 10) * 10));
    expect(decs.has(1970)).toBe(true); expect(decs.has(1980)).toBe(true);        // 70s d'abord, puis le reste
    bac.bacState.pool.forEach(al => expect(al.sc).toBe("citypop"));
    expect(text(V, ".bac-head .kick")).toMatch(/^Toutes époques/);
  });

  it("« Tous les genres » est un choix explicite : il mélange alors les scènes", async () => {
    const {bac, V} = await freshBac();
    V.querySelector<HTMLButtonElement>(".bac-title")!.click();
    const sheet = document.getElementById("sheet")!;
    const all = [...sheet.querySelectorAll<HTMLButtonElement>(".scbtn")].find(b => b.querySelector("b")!.textContent === "Tous les genres")!;
    expect(all).toBeTruthy();
    all.click();
    [...sheet.querySelectorAll<HTMLButtonElement>(".big")].find(b => b.textContent === "Remplir le bac")!.click();
    await vi.advanceTimersByTimeAsync(100);
    for (let k = 0; k < 3; k++) { bac.goTo(bac.bacState.pool.length - 1); await step(bac, 1200); }
    expect(text(V, ".bac-title h1")).toBe("Tous les genres");
    expect(new Set(bac.bacState.pool.map(al => al.sc)).size).toBeGreaterThan(3);
    expect(JSON.parse(localStorage.getItem("ph17:set")!).lastSc).toBe("all");
  });
});

describe("gestes et commandes", () => {
  it("toucher la pochette du devant : elle monte hors du bac, puis part sur la platine", async () => {
    const {V, bac, played, st} = await freshBac();
    const al = bac.bacState.pool[0];
    gesture(active(V).querySelector(".cov")!, [200, 400], [200, 400], 0);
    expect(active(V).classList.contains("out")).toBe(true);
    await vi.advanceTimersByTimeAsync(420);
    expect(played[0].al.t).toBe(al.t);
    expect(played[0].o).toEqual({ctx: {kind: "bac", label: "Bac City Pop", lk: "Bac {0}", lv: {0: "City Pop"}}});   // lk/lv : pour retraduire l'étiquette si la langue change
    expect(st.isSeen(al)).toBe(true);
  });

  it("toucher la tranche du devant ouvre la fiche album (avec « Fermer »)", async () => {
    const {V} = await freshBac();
    gesture(active(V).querySelector(".rec-top")!, [200, 200], [200, 200], 0);
    const sheet = document.getElementById("sheet")!;
    expect(sheet.querySelector(".albsheet")).not.toBeNull();
    expect(sheet.querySelector(".sheet-x")).not.toBeNull();
  });

  it("« Sortir le disque » dans la barre du bas", async () => {
    const {V, played} = await freshBac();
    (V.querySelector(".crow .big") as HTMLButtonElement).click();
    await vi.advanceTimersByTimeAsync(420);
    expect(played.length).toBe(1);
  });

  it("glisser à gauche écarte le disque : mémorisé, il ne reviendra plus", async () => {
    const {V, bac, st} = await freshBac();
    const al = bac.bacState.pool[0], next = bac.bacState.pool[1];
    const card = active(V);
    gesture(card.querySelector(".cov")!, [300, 400], [300 - bac.DISMISS_PX - 40, 405]);
    /* au relâché, sans attendre : la pochette part (la position du doigt ne la retient plus) et le suivant prend la place */
    expect(card.classList.contains("gone")).toBe(true);
    expect(card.style.translate).toBe("");
    expect(bac.bacState.pool[0]).toBe(next);
    expect(activeTitle(V)).toBe(next.t);
    expect(V.querySelector("#bin")!.classList.contains("shift")).toBe(true);
    /* la sauvegarde attend la fin de l'animation */
    expect(st.isSeen(al)).toBe(false);
    await vi.advanceTimersByTimeAsync(bac.EXIT_MS + 100);
    expect(st.isSeen(al)).toBe(true);
    expect(card.isConnected).toBe(false);
    expect(V.querySelector("#bin")!.classList.contains("shift")).toBe(false);
  });

  it("les pochettes du bac se chargent d'avance (pas de chargement paresseux)", async () => {
    const {V, bac} = await freshBac();
    /* un disque hors de la fenêtre reçoit une pochette ; il est créé quand on s'en approche */
    const far = bac.WINDOW_AHEAD + 3;
    for (let k = 0; k < 10 && bac.bacState.pool.length <= far; k++) { bac.goTo(bac.bacState.pool.length - 1); await step(bac, 1200); }
    bac.goTo(0); await vi.advanceTimersByTimeAsync(1000);
    bac.bacState.pool[far].cover = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";
    bac.goTo(far - bac.WINDOW_AHEAD); await vi.advanceTimersByTimeAsync(1000);
    const imgs = [...V.querySelectorAll<HTMLImageElement>("#bin .rec img")];
    expect(imgs.length).toBeGreaterThan(0);
    for (const im of imgs) { expect(im.loading).toBe("eager"); expect(im.decoding).toBe("async"); }
  });

  it("un petit glissement lent à gauche ne fait rien", async () => {
    const {V, bac} = await freshBac();
    const al = bac.bacState.pool[0];
    await gestureTimed(active(V).querySelector(".cov")!, [300, 400], [250, 402], 8, 80);   // 50 px en 0,64 s
    await vi.advanceTimersByTimeAsync(400);
    expect(bac.bacState.pool[0]).toBe(al);
  });

  it("un coup rapide à gauche suffit pour écarter le disque", async () => {
    const {V, bac} = await freshBac();
    const al = bac.bacState.pool[0], next = bac.bacState.pool[1];
    await gestureTimed(active(V).querySelector(".cov")!, [300, 400], [255, 403], 6, 16);    // 45 px en 0,1 s
    expect(bac.bacState.pool[0]).toBe(next);
    await vi.advanceTimersByTimeAsync(bac.EXIT_MS + 100);
    expect(bac.bacState.pool.includes(al)).toBe(false);
  });

  it("un 2e doigt posé pendant le feuilletage est ignoré (le disque ne saute pas)", async () => {
    const {V, bac, crate} = await freshBac();
    const bin = V.querySelector("#bin")!;
    const ev = (t: string, id: number, y: number) => bin.dispatchEvent(new PointerEvent(t, {bubbles: true, clientX: 200, clientY: y, pointerType: "touch", pointerId: id}));
    ev("pointerdown", 1, 300); ev("pointermove", 1, 320); ev("pointermove", 1, 340);
    const pos = bac.bacState.pos;
    ev("pointerdown", 2, 100); ev("pointermove", 2, 500); ev("pointerup", 2, 500);       // 2e doigt : sans effet
    expect(bac.bacState.pos).toBe(pos);
    ev("pointermove", 1, 300 + crate.DRAG_PX_PER_RECORD); ev("pointerup", 1, 300 + crate.DRAG_PX_PER_RECORD);
    await vi.advanceTimersByTimeAsync(800);
    expect(bac.bacState.pos).toBe(1);                                                    // le 1er doigt garde la main
  });

  it("le bouton ✕ écarte aussi le disque du devant", async () => {
    const {V, bac, st} = await freshBac();
    const al = bac.bacState.pool[0];
    V.querySelector<HTMLButtonElement>('.crow [aria-label="Écarter ce disque"]')!.click();
    await vi.advanceTimersByTimeAsync(400);
    expect(st.isSeen(al)).toBe(true);
    expect(bac.bacState.pool.includes(al)).toBe(false);
  });

  it("un disque resté devant 1,5 s compte comme proposé (anti-boucle)", async () => {
    const {bac, st} = await freshBac();
    /* on part d'un disque qui vient de passer devant (l'attente du démarrage ne compte pas) */
    const al = bac.bacState.pool[1]; st.clearSeen(); bac.goTo(1);
    await vi.advanceTimersByTimeAsync(50);
    expect(st.isSeen(al)).toBe(false);
    await vi.advanceTimersByTimeAsync(bac.SEEN_AFTER_MS + 400);
    expect(st.isSeen(al)).toBe(true);
  });

  it("toucher le nom de la scène = changer de scène et d'époque", async () => {
    const {V, bac} = await freshBac();
    V.querySelector<HTMLButtonElement>(".bac-title")!.click();
    const sheet = document.getElementById("sheet")!;
    expect(sheet.querySelector(".sheet-x")).not.toBeNull();
    [...sheet.querySelectorAll<HTMLButtonElement>(".scbtn")].find(b => b.querySelector("b")!.textContent!.startsWith("Afrobeat"))!.click();
    [...sheet.querySelectorAll<HTMLButtonElement>(".dchip")].find(b => b.textContent === "70s")!.click();
    [...sheet.querySelectorAll<HTMLButtonElement>(".big")].find(b => b.textContent === "Remplir le bac")!.click();
    await vi.advanceTimersByTimeAsync(50);
    expect(text(V, ".bac-title h1")).toMatch(/^Afrobeat/);
    expect(text(V, ".bac-head .kick")).toBe("70s");
    bac.bacState.pool.forEach(al => expect(Math.floor(Number(al.year) / 10) * 10).toBe(1970));
    expect(JSON.parse(localStorage.getItem("ph17:set")!).lastSc).toBe("afrobeat");
  });
});

describe("géométrie du bac (crate3d)", () => {
  it("taille et pas s'adaptent à l'écran (iPhone 15 Pro)", async () => {
    const {metrics} = await import("../src/features/bac/crate3d");
    const m = metrics(393, 553);
    expect(m.w).toBeGreaterThan(250); expect(m.w).toBeLessThanOrEqual(340);
    expect(m.step).toBeGreaterThanOrEqual(36);
  });
  it("élan : un lancer très rapide ne fait pas sauter plus de 3 disques", async () => {
    const {settle} = await import("../src/features/bac/crate3d");
    expect(settle(2, 0, 20)).toBe(2);
    expect(settle(2.4, 0, 20)).toBe(2);
    expect(settle(2, 4, 20)).toBe(3);
    expect(settle(2, 999, 20)).toBe(5);
    expect(settle(0.3, -999, 20)).toBe(0);
    expect(settle(18, 999, 20)).toBe(20);
  });
});

describe("couleur de tranche", () => {
  it("prend la teinte dominante (vive) de la pochette et choisit un texte lisible", async () => {
    const {dominant, textOn} = await import("../src/features/bac/tint");
    const px: number[] = [];
    for (let k = 0; k < 60; k++) px.push(20, 20, 20, 255);       // beaucoup de noir…
    for (let k = 0; k < 40; k++) px.push(220, 40, 40, 255);      // …et du rouge vif
    const c = dominant(px), v = parseInt(c.slice(1), 16), [r, g, b] = [(v >> 16) & 255, (v >> 8) & 255, v & 255];
    expect(r).toBeGreaterThan(g * 2); expect(r).toBeGreaterThan(b * 2);   // c'est le rouge qui l'emporte
    expect(textOn("#f2e6a0")).toBe("#17140f");                              // fond clair → texte sombre
    expect(textOn("#2a1d14")).toBe("#f6f0e6");                              // fond sombre → texte clair
  });
  it("couleur de secours stable quand la pochette ne peut pas être lue", async () => {
    const {fallbackTint} = await import("../src/features/bac/tint");
    expect(fallbackTint({a: "Fela Kuti", t: "Zombie"})).toBe(fallbackTint({a: "Fela Kuti", t: "Zombie"}));
  });
});

describe("Remplir le bac : tous les genres du monde (06/12)", () => {
  it("liste les genres de l'Atlas qui ont des disques vérifiés, cherche par nom, ville ou artiste, filtre par famille", async () => {
    document.body.innerHTML = SHELL;
    const {bacGenres} = await import("../src/features/bac/ui-bac");
    const {WORLD_ARTISTS} = await import("../src/data/mondial-artistes");
    const all = bacGenres("", null);
    expect(all.length).toBeGreaterThan(800);
    expect(all.every(g => (WORLD_ARTISTS.get(g.id) || []).length > 0)).toBe(true);
    expect(bacGenres("chicago blues", null)[0].id).toBe("chicagoblues");
    expect(bacGenres("", "jazz").every(g => g.fam === "jazz")).toBe(true);
    expect(bacGenres("zzzqqq", null)).toEqual([]);
  });
  it("le sélecteur montre la liste ; toucher un genre puis « Remplir le bac » le met dans le bac", async () => {
    const {bac} = await freshBac();
    (document.querySelector(".bac-title") as HTMLElement).click();
    const rows = document.querySelectorAll<HTMLElement>(".bac-pick .gs-row");
    expect(rows.length).toBeGreaterThan(800);
    const row = [...rows].find(r => r.dataset.id === "chicagoblues")!;
    row.click();
    expect(row.classList.contains("on")).toBe(true);
    (document.querySelector(".bac-pick-go") as HTMLElement).click();
    expect(bac.bacState.sc?.id).toBe("chicagoblues");
    expect(bac.bacState.all).toBe(false);
  });
});
