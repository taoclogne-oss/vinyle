import {describe, it, expect, beforeEach, afterEach, vi} from "vitest";
import type {Album} from "../src/core/types";

/* --- catalogue factice : chaque disque de la Sélection est trouvé, aucun appel réseau --- */
vi.mock("../src/services/data", () => ({
  resolveItem: async (it: {a: string; t: string; y: number}) => ({id: "x" + it.t, t: it.t, a: it.a, year: it.y, src: "apple", cover: null}),
  resolvedSync: () => false, loadArtist: async () => [], dzRelated: async () => [], itunesDown: () => false,
  srcOf: () => "apple", albumTracks: async () => [], refreshTrack: async () => null, forgetTracks: () => {},
  jsonp: async () => ({}), searchAlbumsAny: async () => [], probe: async () => [], quickProbe: async () => true
}));
vi.mock("../src/services/liner", () => ({historyText: async () => null, credits: async () => null, mbAlbum: async () => null}));

const SHELL = `<div id="app"><main id="views"><section class="view" id="v-bac"></section></main>
<div id="scrim"></div><div id="sheet" aria-hidden="true"><div id="sheetin"></div></div><div id="toast"></div></div>`;

async function freshBac() {
  vi.resetModules();
  document.body.innerHTML = SHELL;
  const bac = await import("../src/features/bac/ui-bac");
  const st = await import("../src/core/store");
  const {NAV} = await import("../src/app/nav");
  const played: {al: Album; o: unknown}[] = [];
  NAV.play = (al: Album, o?: unknown) => { played.push({al, o}); };
  const V = document.getElementById("v-bac")!;
  bac.mountBac(V); bac.showBac();
  await vi.advanceTimersByTimeAsync(50);   // le flux sort ses premiers disques
  return {bac, st, V, played};
}
const text = (root: ParentNode, sel: string) => root.querySelector(sel)?.textContent || "";
const front = (V: HTMLElement) => text(V, "#cinfo h2");

beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); });
afterEach(() => vi.useRealTimers());

describe("écran Bac", () => {
  it("s'ouvre sur une scène avec des disques jamais proposés, et dit pourquoi chacun est là", async () => {
    const {V, bac} = await freshBac();
    expect(text(V, ".bac-head h1")).toBe("City Pop");
    expect(text(V, ".bac-head .kick")).toBe("Bac · toutes époques · entre-deux");
    expect(V.querySelectorAll("#bin .rec").length).toBe(6);
    expect(V.querySelectorAll("#bin .rec.skel").length).toBe(0);
    expect(front(V)).toBe(bac.bacState.pool[0].t);
    expect(text(V, "#cinfo .why")).toBe("Sélection City Pop");
  });

  it("le disque du jour est un bandeau AU-DESSUS du bac : il ne le recouvre pas", async () => {
    const {V} = await freshBac();
    const kids = [...V.children].map(c => c.className.split(" ")[0]);
    expect(kids.indexOf("daycard")).toBeLessThan(kids.indexOf("binbox"));
    expect(V.querySelector(".daycard.strip")).not.toBeNull();
    // toucher le bandeau ouvre la fiche complète, avec le bouton « Fermer »
    (V.querySelector(".daycard.strip") as HTMLElement).click();
    const sheet = document.getElementById("sheet")!;
    expect(sheet.classList.contains("on")).toBe(true);
    expect(sheet.querySelector(".daycard.full")).not.toBeNull();
    sheet.querySelector<HTMLButtonElement>(".sheet-x")!.click();
    expect(sheet.classList.contains("on")).toBe(false);
  });

  it("toucher « Sortir le disque » : la pochette glisse, puis le disque part sur la platine", async () => {
    const {V, bac, played, st} = await freshBac();
    const al = bac.bacState.pool[0];
    (V.querySelector(".crow .big") as HTMLButtonElement).click();
    expect(V.querySelector('#bin .rec[data-i="0"]')!.classList.contains("out")).toBe(true);
    expect(played.length).toBe(0);
    await vi.advanceTimersByTimeAsync(420);
    expect(played[0].al.t).toBe(al.t);
    expect(played[0].o).toEqual({ctx: {kind: "bac", label: "Bac City Pop"}});
    expect(st.isSeen(al)).toBe(true);
  });

  it("toucher la pochette du devant la sort aussi", async () => {
    const {V, played} = await freshBac();
    const r = V.querySelector<HTMLElement>('#bin .rec[data-i="0"]')!;
    r.dispatchEvent(new PointerEvent("pointerdown", {bubbles: true, clientX: 200, clientY: 300, pointerType: "touch"}));
    r.dispatchEvent(new PointerEvent("pointerup", {bubbles: true, clientX: 200, clientY: 300, pointerType: "touch"}));
    await vi.advanceTimersByTimeAsync(420);
    expect(played.length).toBe(1);
  });

  it("glisser à gauche écarte le disque : il est mémorisé et ne reviendra plus", async () => {
    const {V, bac, st} = await freshBac();
    const al = bac.bacState.pool[0], next = bac.bacState.pool[1];
    const r = V.querySelector<HTMLElement>('#bin .rec[data-i="0"]')!;
    const ev = (type: string, x: number) => r.dispatchEvent(new PointerEvent(type, {bubbles: true, clientX: x, clientY: 300, pointerType: "touch"}));
    ev("pointerdown", 300); ev("pointermove", 260); ev("pointermove", 300 - bac.DISMISS_PX - 30); ev("pointerup", 300 - bac.DISMISS_PX - 30);
    expect(st.isSeen(al)).toBe(true);
    await vi.advanceTimersByTimeAsync(400);
    expect(bac.bacState.pool[0]).toBe(next);
    expect(front(V)).toBe(next.t);
  });

  it("un petit glissement à gauche ne fait rien (le disque revient en place)", async () => {
    const {V, bac} = await freshBac();
    const al = bac.bacState.pool[0];
    const r = V.querySelector<HTMLElement>('#bin .rec[data-i="0"]')!;
    const ev = (type: string, x: number) => r.dispatchEvent(new PointerEvent(type, {bubbles: true, clientX: x, clientY: 300, pointerType: "touch"}));
    ev("pointerdown", 300); ev("pointermove", 280); ev("pointermove", 250); ev("pointerup", 250);
    await vi.advanceTimersByTimeAsync(400);
    expect(bac.bacState.pool[0]).toBe(al);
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
    const al = bac.bacState.pool[0];
    expect(st.isSeen(al)).toBe(false);
    await vi.advanceTimersByTimeAsync(bac.SEEN_AFTER_MS + 10);
    expect(st.isSeen(al)).toBe(true);
  });

  it("« Changer » : choisir une scène et une époque remplit le bac avec elles", async () => {
    const {V, bac} = await freshBac();
    V.querySelector<HTMLButtonElement>(".bac-head .pill")!.click();
    const sheet = document.getElementById("sheet")!;
    expect(sheet.querySelector(".sheet-x")).not.toBeNull();
    [...sheet.querySelectorAll<HTMLButtonElement>(".scbtn")].find(b => b.querySelector("b")!.textContent === "Afrobeat & Highlife" || b.querySelector("b")!.textContent!.startsWith("Afrobeat"))!.click();
    const dec = [...sheet.querySelectorAll<HTMLButtonElement>(".dchip")].find(b => b.textContent === "70s")!;
    dec.click();
    [...sheet.querySelectorAll<HTMLButtonElement>(".big")].find(b => b.textContent === "Remplir le bac")!.click();
    await vi.advanceTimersByTimeAsync(50);
    expect(text(V, ".bac-head h1")).toMatch(/^Afrobeat/);
    expect(text(V, ".bac-head .kick")).toBe("Bac · 70s · entre-deux");
    expect(bac.bacState.pool.length).toBeGreaterThan(0);
    bac.bacState.pool.forEach(al => expect(Math.floor(Number(al.year) / 10) * 10).toBe(1970));
    expect(JSON.parse(localStorage.getItem("ph17:set")!).lastSc).toBe("afrobeat");
  });

  it("toucher le titre ouvre la fiche album, avec le bouton « Fermer »", async () => {
    const {V} = await freshBac();
    V.querySelector<HTMLButtonElement>("#cinfo .ci-t")!.click();
    const sheet = document.getElementById("sheet")!;
    expect(sheet.querySelector(".albsheet")).not.toBeNull();
    expect(sheet.querySelector(".sheet-x")).not.toBeNull();
    expect(sheet.textContent).toContain("Pourquoi ce disque : Sélection City Pop");
  });
});

describe("feuilletage 3D", () => {
  it("pochette au centre : devant tout, nette ; trop loin : masquée (jamais de fondu)", async () => {
    const {bac} = await freshBac();
    const c = bac.recPose(0)!;
    expect(c.z).toBe(500); expect(c.filter).toBe("");
    expect(bac.recPose(-2)!.filter).toMatch(/brightness/);
    expect(bac.recPose(-7.5)).toBeNull();
    expect(bac.recPose(2)).toBeNull();
    expect(bac.advLabel(0)).toBe("familier"); expect(bac.advLabel(.9)).toBe("aventure");
  });
});
