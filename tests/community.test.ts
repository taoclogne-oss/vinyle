import {describe, it, expect, beforeEach, vi} from "vitest";
import type {Album} from "../src/core/types";

const net = vi.hoisted(() => ({resolved: null as Album | null}));
vi.mock("../src/services/data", () => ({resolveItem: async () => net.resolved, searchAlbumsAny: async () => [], loadArtist: async () => [], resolvedSync: () => false, dzRelated: async () => [], srcOf: () => "apple", itunesDown: () => false}));
/* ici : l'appli sans compte en ligne (config vide) ; la Communauté publique est testée dans public.test.ts */
vi.mock("../src/features/account/config", () => ({SUPABASE_URL: "", SUPABASE_KEY: ""}));
vi.mock("../src/features/platine/player", () => ({P: {al: null}, current: () => null}));

const SHELL = `<div id="app"><main id="views"><section class="view" id="v-comm"></section></main>
<div id="scrim"></div><div id="sheet" aria-hidden="true"><div id="sheetin"></div></div><div id="toast"></div></div>`;
async function fresh() {
  vi.resetModules();
  document.body.innerHTML = SHELL;
  const ui = await import("../src/features/community/ui-community");
  const st = await import("../src/core/store");
  const pr = await import("../src/features/collection/progress");
  const {NAV} = await import("../src/app/nav");
  const calls: {play: [Album, unknown][]; shop: Album[]; go: string[]} = {play: [], shop: [], go: []};
  NAV.view = () => "comm"; NAV.play = (al: Album, o?: unknown) => { calls.play.push([al, o]); }; NAV.shop = (al?: Album | null) => { calls.shop.push(al!); }; NAV.go = (v: string) => { calls.go.push(v); };
  const V = document.getElementById("v-comm")!;
  ui.mountCommunity(V);
  return {ui, st, pr, V, calls};
}
const sheet = () => document.getElementById("sheet")!;
const FOR_YOU: Album = {id: "a1", t: "For You", a: "Tatsuro Yamashita", year: 1982, cover: null};

beforeEach(() => { localStorage.clear(); net.resolved = null; });

describe("avis : données et lien de partage", () => {
  it("un seul avis par disque (et par morceau) ; note au demi-point entre 0 et 10 ; +25 XP", async () => {
    const {st, pr} = await fresh();
    const xp0 = pr.myProgress().xp;
    st.saveReview(FOR_YOU, null, 8.3, "  Le disque de l'été.  ");
    st.saveReview(FOR_YOU, null, 9, "Encore mieux à la réécoute");                       // remplace le précédent
    st.saveReview(FOR_YOU, "Sparkle", 12, "Le morceau d'ouverture");                     // un avis séparé pour le morceau
    expect(st.myReviews().map(r => [r.tr, r.note])).toEqual([["Sparkle", 10], [null, 9]]);
    expect(st.myReviewOf(FOR_YOU)!.text).toBe("Encore mieux à la réécoute");
    expect(st.clampNote(8.3)).toBe(8.5); expect(st.clampNote(-2)).toBe(0); expect(st.clampNote("abc")).toBe(0);
    expect(pr.myProgress().xp).toBe(xp0 + 2 * 25);
    expect(JSON.parse(localStorage.getItem("ph17:reviews")!).length).toBe(2);
  });

  it("le lien transporte note, chronique, pseudo, grade et variété ; il est relu borné et nettoyé", async () => {
    const {st} = await fresh();
    const r = st.saveReview(FOR_YOU, null, 8.5, "Le disque de l'été.");
    const url = st.reviewLink(r, {name: "Tao", grade: "Digger", gi: 4, v: 42});
    const back = st.readReviewLink(url.slice(url.indexOf("#")))!;
    expect(back).toMatchObject({id: r.id, a: "Tatsuro Yamashita", t: "For You", note: 8.5, text: "Le disque de l'été.", by: {name: "Tao", grade: "Digger", gi: 4, v: 42}});
    /* lien bricolé : valeurs ramenées dans les bornes */
    const evil = btoa(JSON.stringify({a: "A", t: "T", n: 99, x: "x".repeat(5000), b: {n: "N".repeat(80), k: 9, v: 500}})).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const e = st.readReviewLink("#avis=" + evil)!;
    expect(e.note).toBe(10); expect(e.text.length).toBe(st.REVIEW_MAX); expect(e.by).toMatchObject({gi: 6, v: 100}); expect(e.by!.name.length).toBe(30);
    expect(st.readReviewLink("#avis=@@@")).toBeNull();
    expect(st.readReviewLink("#bac=abc")).toBeNull();
  });
});

describe("onglet Communauté", () => {
  it("vide : explique comment ça marche, sans faux profil", async () => {
    const {ui, V} = await fresh();
    ui.showCommunity();
    expect(V.querySelector("h1")!.textContent).toBe("Communauté");
    /* explication discrète : une ligne, le texte complet se déplie d'un appui */
    const note = V.querySelector(".note")!, more = note.querySelector<HTMLElement>(".note-more")!;
    expect(note.querySelector(".note-b")!.textContent).toMatch(/Sans compte/);
    expect(more.hidden).toBe(true); expect(more.textContent).toMatch(/Pas de serveur ni de compte/);
    (note.querySelector(".note-b") as HTMLButtonElement).click();
    expect(more.hidden).toBe(false); expect(note.querySelector(".note-b")!.getAttribute("aria-expanded")).toBe("true");
    expect(V.querySelector(".cm-empty.es")).not.toBeNull();
    expect(V.querySelectorAll(".cm-card").length).toBe(0);                               // aucun avis inventé
  });

  it("écrire un avis : note 8,5/10 + chronique → publié dans le fil avec mon grade, partage proposé", async () => {
    const {ui, st, V} = await fresh();
    st.saveProfile({name: "Tao"});
    ui.showCommunity();
    ui.reviewEditor(FOR_YOU, null);
    const rg = sheet().querySelector<HTMLInputElement>(".cm-range")!; rg.value = "8.5"; rg.dispatchEvent(new Event("input"));
    expect(sheet().querySelector(".cm-big b")!.textContent).toBe("8,5");
    const ta = sheet().querySelector<HTMLTextAreaElement>(".cm-ta")!; ta.value = "Le disque de l'été."; ta.dispatchEvent(new Event("input"));
    [...sheet().querySelectorAll<HTMLButtonElement>(".big")].find(b => b.textContent === "Publier (+25 XP)")!.click();
    const card = V.querySelector(".cm-card")!;
    expect(card.querySelector(".cm-note")!.textContent).toBe("8,5/10");
    expect(card.querySelector(".cm-who > b")!.textContent).toBe("Tao (toi)");
    expect(card.querySelector(".gbadge")!.textContent).toBe("Débutant");
    expect(card.querySelector(".cm-text")!.textContent).toBe("Le disque de l'été.");
    await new Promise(r => setTimeout(r, 350));
    expect(sheet().textContent).toMatch(/Le partager \?/);
  });

  it("avis reçu par lien : ajouté à mon fil, grade de l'auteur affiché (et signalé comme calculé chez lui) ; écouter / Shop", async () => {
    const {ui, st, V, calls} = await fresh();
    const r = st.saveReview({...FOR_YOU, t: "Ride on Time"}, null, 9, "Énorme.");
    const link = st.reviewLink(r, {name: "Léa", grade: "Expert", gi: 5, v: 77});
    localStorage.clear();                                                                // on se met à la place du proche
    const env = await fresh();
    const got = env.st.readReviewLink(link.slice(link.indexOf("#")))!;
    env.ui.importReview(got);
    [...sheet().querySelectorAll<HTMLButtonElement>(".big")].find(b => b.textContent === "Ajouter à mon fil")!.click();
    expect(env.st.receivedReviews().length).toBe(1);
    expect(env.calls.go).toEqual(["comm"]);
    env.ui.showCommunity();
    const card = env.V.querySelector(".cm-card")!;
    expect(card.querySelector(".cm-who > b")!.textContent).toBe("Léa");
    expect(card.querySelector(".gbadge")!.textContent).toBe("Expert");
    expect(card.querySelector(".cm-var")!.textContent).toBe("variété 77/100");
    expect(card.textContent).toMatch(/calculés sur le téléphone de Léa/);
    net.resolved = {id: "z", t: "Ride on Time", a: "Tatsuro Yamashita"};
    (card.querySelector(".hb.play") as HTMLButtonElement).click(); await new Promise(r2 => setTimeout(r2, 0)); await new Promise(r2 => setTimeout(r2, 0));
    expect(env.calls.play[0][0].t).toBe("Ride on Time");
    (card.querySelector('.hb[aria-label="Fiche vinyle (Shop)"]') as HTMLButtonElement).click();
    expect(env.calls.shop[0].t).toBe("Ride on Time");
    expect(env.st.addReceived(got)).toBe(false);                                         // pas de doublon
    void ui; void V; void calls;
  });

  it("fiche d'un disque : les avis (miens + reçus) et « Donner / Modifier mon avis »", async () => {
    const {ui, st} = await fresh();
    let b = ui.reviewsBlock(FOR_YOU);
    expect(b.querySelector(".pill")!.textContent).toBe("Donner mon avis");
    st.saveReview(FOR_YOU, null, 7, "Bien.");
    b = ui.reviewsBlock(FOR_YOU);
    expect(b.querySelector(".kick")!.textContent).toBe("Avis · 1");
    expect(b.querySelector(".pill")!.textContent).toBe("Modifier mon avis");
  });
});

describe("styles : un avis à toi garde la typographie des autres cartes", () => {
  it("aucun style global « .mine » d'un autre écran ne s'applique aux cartes d'avis", async () => {
    const fs = await import("node:fs"), path = await import("node:path");
    for (const f of ["src/features/shop/shop.css", "src/features/collection/coll.css", "src/design/style.css"]) {
      const css = fs.readFileSync(path.resolve(f), "utf8");
      expect(/(^|[\s,}])\.mine[{:]/m.test(css)).toBe(false);                             // toujours limité (p.mine, .ed-row.mine…)
    }
  });
});
