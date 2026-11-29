import {describe, it, expect, beforeEach, vi} from "vitest";
import type {Album} from "../src/core/types";

const SHELL = `<div id="app"><main id="views"><section class="view" id="v-heart"></section></main><div id="toast"></div></div>`;
async function freshHearts() {
  vi.resetModules();
  document.body.innerHTML = SHELL;
  const ui = await import("../src/features/hearts/ui-hearts");
  const st = await import("../src/core/store");
  const {NAV} = await import("../src/app/nav");
  const calls: {play: [Album, unknown][]; shop: Album[]; go: string[]} = {play: [], shop: [], go: []};
  NAV.play = (al: Album, o?: unknown) => { calls.play.push([al, o]); };
  NAV.shop = (al?: Album | null) => { calls.shop.push(al!); };
  NAV.go = (v: string) => { calls.go.push(v); };
  NAV.view = () => "heart";
  const V = document.getElementById("v-heart")!;
  ui.mountHearts(V);
  return {ui, st, V, calls};
}
const FOR_YOU: Album = {id: "1", t: "For You", a: "Tatsuro Yamashita", year: 1982, cover: null};

beforeEach(() => localStorage.clear());

describe("onglet Coups de cœur", () => {
  it("vide : explique qu'il suffit de toucher le cœur de la platine", async () => {
    const {ui, V, calls} = await freshHearts();
    ui.showHearts();
    expect(V.querySelector("h1")!.textContent).toBe("Coups de cœur");
    expect(V.querySelector(".hempty")!.textContent).toMatch(/touche le cœur à gauche de « Précédent » sur la platine/);
    (V.querySelector(".hempty .big") as HTMLButtonElement).click();
    expect(calls.go).toEqual(["deck"]);
  });

  it("chaque coup de cœur : relancer sur la platine AU BON MORCEAU, fiche vinyle, retirer ; gardé après réouverture", async () => {
    let {ui, st, V, calls} = await freshHearts();
    st.toggleHeart(FOR_YOU, {i: 3, t: "Love Talkin'"});
    ({ui, st, V, calls} = await freshHearts());                                       // app rouverte : relu depuis ph17:heart
    ui.showHearts();
    expect(V.querySelector(".kick")!.textContent).toBe("1 morceau aimé");
    expect(V.querySelector(".hmain > div > b")!.textContent).toBe("Love Talkin'");
    expect(V.querySelector(".hmain > div > span")!.textContent).toBe("For You · Tatsuro Yamashita");
    (V.querySelector(".hb.play") as HTMLButtonElement).click();
    expect(calls.play[0][0].t).toBe("For You");
    expect(calls.play[0][1]).toMatchObject({at: {i: 3}, ctx: {kind: "heart"}});
    (V.querySelector('.hb[aria-label="Fiche vinyle (Shop)"]') as HTMLButtonElement).click();
    expect(calls.shop[0].t).toBe("For You");
    (V.querySelector('.hb[aria-label="Retirer des coups de cœur"]') as HTMLButtonElement).click();
    expect(st.hearts().length).toBe(0);
    expect(V.querySelector(".hempty")).not.toBeNull();                                 // l'écran se met à jour tout seul
  });

  it("un même album peut avoir plusieurs morceaux aimés, sans doublon pour un même morceau", async () => {
    const {st} = await freshHearts();
    expect(st.toggleHeart(FOR_YOU, {i: 0, t: "Sparkle"})).toBe(true);
    expect(st.toggleHeart(FOR_YOU, {i: 3, t: "Love Talkin'"})).toBe(true);
    expect(st.isHeart(FOR_YOU, {i: 0, t: "Sparkle"})).toBe(true);
    expect(st.toggleHeart({...FOR_YOU, t: "For You (2020 Remaster)"}, {i: 0, t: "Sparkle"})).toBe(false);   // même disque, même morceau
    expect(st.hearts().map(h => h.tr!.t)).toEqual(["Love Talkin'"]);
  });
});
