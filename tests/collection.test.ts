import {describe, it, expect, beforeEach, vi} from "vitest";
/* sans compte configuré (le compte en ligne a ses propres tests : account.test.ts) */
vi.mock("../src/features/account/config", () => ({SUPABASE_URL: "", SUPABASE_KEY: ""}));
import type {Album} from "../src/core/types";

vi.mock("../src/services/data", () => ({resolveItem: async () => null, probe: async () => [], loadArtist: async () => [], resolvedSync: () => false, dzRelated: async () => [], srcOf: () => "apple", itunesDown: () => false}));
vi.mock("../src/features/platine/player", () => ({setCrackle: () => {}, P: {al: null}}));
vi.mock("../src/shared/ui-common", () => ({albumSheet: () => {}, typoSleeve: () => document.createElement("div")}));

const SHELL = `<div id="app"><main id="views"><section class="view" id="v-coll"></section></main>
<div id="scrim"></div><div id="sheet" aria-hidden="true"><div id="sheetin"></div></div><div id="toast"></div></div>`;
async function freshColl() {
  vi.resetModules();
  document.body.innerHTML = SHELL;
  const ui = await import("../src/features/collection/ui-coll");
  const st = await import("../src/core/store");
  const pr = await import("../src/features/collection/progress");
  const {NAV} = await import("../src/app/nav");
  const calls: {go: string[]; shop: Album[]} = {go: [], shop: []};
  NAV.view = () => "coll"; NAV.go = (v: string) => { calls.go.push(v); }; NAV.shop = (al?: Album | null) => { calls.shop.push(al!); };
  const V = document.getElementById("v-coll")!;
  ui.mountColl(V);
  return {ui, st, pr, V, calls};
}
const sheet = () => document.getElementById("sheet")!;
const AL = (t: string, a = "Artiste"): Album => ({id: t, t, a, year: 1980});

beforeEach(() => localStorage.clear());

describe("progression : XP, grades, variété, tampons", () => {
  it("l'XP vient de l'activité réelle, chaque chose ne compte qu'une fois", async () => {
    const {pr} = await freshColl();
    const log = [
      {k: "a|x", t: 1, a: "A", al: "X", cover: null, y: 1983, c: "JP", sc: "citypop", g: null},
      {k: "a|x", t: 2, a: "A", al: "X", cover: null, y: 1983, c: "JP", sc: "citypop", g: null},       // même disque réécouté
      {k: "b|y", t: 3, a: "B", al: "Y", cover: null, y: 1975, c: "NG", sc: "afrobeat", g: null}];
    const a = pr.activity({log, explore: {g: {gnawa: 1}, sc: {citypop: 1}, c: {MA: 1, JP: 1}, fl: 2, stops: 6}, vinyls: 1, crates: 1, reviews: 0, kept: 2, hearts: 1});
    expect(a).toMatchObject({albums: 2, countries: 3, decades: 2, genres: 3, flights: 2, vinyls: 1});
    expect(pr.xpOf(a)).toBe(2 * 10 + 3 * 25 + 2 * 15 + 3 * 20 + 15 + 2 * 20 + 10 + 2 * 3 + 3);
    expect(pr.gradeOf(0).name).toBe("Débutant");
    expect(pr.gradeOf(150).name).toBe("Initié");
    expect(pr.gradeOf(6000)).toMatchObject({name: "Audiophile Légendaire", next: null, pct: 1});
    const g = pr.gradeOf(275); expect(g.next).toBe("Amateur éclairé"); expect(g.need).toBe(125); expect(g.pct).toBeCloseTo(.5);
    expect(pr.GRADES.map(x => x[0])).toEqual(["Débutant", "Initié", "Amateur éclairé", "Confirmé", "Digger", "Expert", "Audiophile Légendaire"]);
  });

  it("variété (0 à 100) et tampons gagnés par des actions réelles", async () => {
    const {pr} = await freshColl();
    const empty = pr.activity({log: [], explore: {g: {}, sc: {}, c: {}, fl: 0, stops: 0}, vinyls: 0, crates: 0, reviews: 0, kept: 0, hearts: 0});
    expect(pr.variety(empty)).toBe(0);
    expect(pr.stamps(empty).every(s => !s.got)).toBe(true);
    const many = pr.activity({log: [], explore: {g: {}, sc: {}, c: Object.fromEntries(Array.from({length: 12}, (_, i) => ["C" + i, 1])), fl: 1, stops: 3}, vinyls: 0, crates: 3, reviews: 0, kept: 0, hearts: 0});
    const got = pr.stamps(many).filter(s => s.got).map(s => s.id);
    expect(got).toEqual(expect.arrayContaining(["pilot", "globe", "curator"]));
    expect(got).not.toContain("world");
    expect(pr.variety(many)).toBeGreaterThan(0);
  });
});

describe("écran Collection", () => {
  it("profil : pseudo, statut, bio enregistrés (le pseudo signe aussi les bacs) ; grade et XP affichés", async () => {
    const {ui, st, V} = await freshColl();
    ui.showColl();
    expect(V.querySelector(".pcard .gbadge")!.textContent).toBe("Débutant");
    (V.querySelector(".pcard .pill") as HTMLButtonElement).click();
    const [nm, stt] = [...sheet().querySelectorAll<HTMLInputElement>(".pfield input")];
    const bio = sheet().querySelector<HTMLTextAreaElement>(".pfield textarea")!;
    nm.value = "Tao"; stt.value = "En train de digger la City Pop"; bio.value = "Vinyles et voyages";
    [...sheet().querySelectorAll<HTMLButtonElement>(".big")].find(b => b.textContent === "Enregistrer")!.click();
    expect(st.SET.name).toBe("Tao");
    expect(JSON.parse(localStorage.getItem("ph17:profile")!)).toMatchObject({status: "En train de digger la City Pop", bio: "Vinyles et voyages"});
    expect(V.querySelector(".pwho b")!.textContent).toBe("Tao");
    expect(V.querySelector(".pbio")!.textContent).toBe("Vinyles et voyages");
  });

  it("photo de profil : l'aperçu du réglage la montre en entier dans sa case (aucune bande vide sur les côtés)", async () => {
    const fs = await import("node:fs"), path = await import("node:path");
    const css = fs.readFileSync(path.resolve("src/features/collection/coll.css"), "utf8");
    const img = css.match(/\.avatar img\{([^}]*)\}/)![1];
    /* l'image est posée sur toute la case, quelle que soit la taille de la case (56 px dans le profil, grande dans le réglage) */
    expect(img).toMatch(/position:absolute/); expect(img).toMatch(/inset:0/); expect(img).toMatch(/object-fit:cover/);
    expect(css.match(/\.avatar\{([^}]*)\}/)![1]).toMatch(/position:relative/);
  });

  it("bibliothèque : coups de cœur, mis de côté, mes vinyles (édition) ; l'onglet est mémorisé", async () => {
    let {ui, st, V, calls} = await freshColl();
    st.toggleHeart(AL("For You", "Tatsuro Yamashita"), {i: 0, t: "Sparkle"});
    st.toggleSide(AL("Timely!!", "Anri"));
    st.setOwnedEdition(AL("Discovery", "Daft Punk"), {id: 5, y: 2014, c: "Europe", label: "Parlophone", catno: "V2940", fmt: "LP"});
    ui.showColl("bib");
    /* trois sections l'une sous l'autre (plus de 3e niveau de puces), chacune avec son compteur */
    const secs = [...V.querySelectorAll<HTMLElement>(".bibsec")].map(s => s.querySelector("h2")!.textContent + " " + s.querySelector("span")!.textContent);
    expect(secs).toEqual(["Coups de cœur 1", "Mis de côté 1", "Mes vinyles 1"]);
    expect(V.querySelector(".bibchips")).toBeNull();
    expect(V.querySelector(".hlist .hmain > div > b")!.textContent).toBe("Sparkle");
    expect(V.querySelector(".grid3 .am b")!.textContent).toBe("Timely!!");
    expect(V.querySelector(".lrow > div > span")!.textContent).toBe("Daft Punk · 2014 · Europe · Parlophone");
    (V.querySelector(".lrow") as HTMLButtonElement).click(); expect(calls.shop[0].t).toBe("Discovery");
    [...V.querySelectorAll<HTMLButtonElement>(".seg.coll button")].find(b => b.textContent!.startsWith("Passeport"))!.click();
    ({ui, V} = await freshColl()); ui.showColl();
    expect(V.querySelector(".seg.coll button.on")!.textContent).toMatch(/^Passeport/);   // mémorisé (ph17:set)
  });

  it("bibliothèque : une longue section montre ses premiers disques, « Tout voir » la déplie sur place", async () => {
    const {ui, st, V} = await freshColl();
    for (let k = 0; k < 9; k++) st.toggleSide(AL("Disque " + k, "Artiste " + k));
    ui.showColl("bib");
    expect(V.querySelectorAll(".grid3 .acard").length).toBe(6);
    const more = [...V.querySelectorAll<HTMLButtonElement>(".bibsec .lnk")].find(b => b.textContent === "Tout voir")!;
    more.click();
    expect(V.querySelectorAll(".grid3 .acard").length).toBe(9);
    expect([...V.querySelectorAll<HTMLButtonElement>(".bibsec .lnk")].some(b => b.textContent === "Réduire")).toBe(true);
  });

  it("bibliothèque vide : un seul état vide qui explique comment la remplir", async () => {
    const {ui, V} = await freshColl();
    ui.showColl("bib");
    expect(V.querySelectorAll(".cbody .es").length).toBe(1);
    expect(V.querySelector(".cbody .es b")!.textContent).toBe("Ta bibliothèque est vide");
  });

  it("passeport : pays visités et genres découverts dans l'Atlas, tampons (obtenus / à gagner)", async () => {
    const {ui, st, V} = await freshColl();
    st.markExplore({sc: "citypop", c: "JP"}); st.markExplore({g: "gnawa", c: "MA"}); st.markFlight(3);
    ui.showColl("pass");
    expect([...V.querySelectorAll(".stamps.pad .stamp")].map(s => s.textContent)).toEqual(["Japon", "Maroc"]);
    expect([...V.querySelectorAll(".gdisc .gchip")].map(s => s.textContent)).toEqual(["Gnawa", "City Pop"]);
    expect(V.querySelector(".tampon.got b")!.textContent).toBe("Pilote");
    expect(V.querySelectorAll(".tampon:not(.got)").length).toBeGreaterThan(5);
    expect(JSON.parse(localStorage.getItem("ph17:explore")!)).toMatchObject({fl: 1, stops: 3});
  });

  it("réglages : finition de la platine (dont « Bois ») mémorisée", async () => {
    const {ui, st, V} = await freshColl();
    document.body.insertAdjacentHTML("beforeend", '<div class="rega" data-theme="graphite"></div>');   // la platine déjà affichée
    ui.showColl("set");
    expect([...V.querySelectorAll(".ttth span")].map(s => s.textContent)).toEqual(["Graphite", "Bois", "Noir", "Blanc", "Rouge"]);
    [...V.querySelectorAll<HTMLButtonElement>(".ttth")].find(b => b.textContent === "Bois")!.click();
    expect(st.SET.ttTheme).toBe("bois");
    expect(V.querySelector(".ttth.on span")!.textContent).toBe("Bois");
    expect(document.querySelector<HTMLElement>(".rega")!.dataset.theme).toBe("bois");   // appliqué tout de suite
  });

  it("réglages : « Prise en main » juste après la langue (tuto d'installation, relancer la visite guidée)", async () => {
    const {ui, V, calls} = await freshColl();
    ui.showColl("set");
    expect([...V.querySelectorAll(".sec h2")].slice(0, 3).map(h => h.textContent)).toEqual(["Langue", "Prise en main", "Platine"]);
    const rows = [...V.querySelectorAll(".srow")];
    const inst = rows.find(r => r.querySelector("b")!.textContent === "Installer l'app sur l'écran d'accueil")!;
    inst.querySelector<HTMLButtonElement>("button")!.click();
    expect(document.getElementById("sheetin")!.textContent).toContain("Installer Tuneaway");
    expect(document.querySelectorAll("#sheetin .inst-steps li")).toHaveLength(3);
    const tour = await import("../src/features/onboarding/tour");
    rows.find(r => r.querySelector("b")!.textContent === "Relancer la visite guidée")!.querySelector<HTMLButtonElement>("button")!.click();
    expect(tour.tourOn()).toBe(true);
    expect(calls.go).toContain("atlas");                                    // la visite commence sur l'Atlas
    tour.stopTour();
    expect(document.querySelector(".tour")).toBeNull();
  });
});

describe("sauvegarde : exporter / importer", () => {
  it("exporte toutes les clés ph17: (et seulement elles) ; réimporte à l'identique", async () => {
    const {st} = await freshColl();
    st.toggleSide(AL("Timely!!", "Anri")); st.saveProfile({name: "Tao", bio: "Bio"});
    localStorage.setItem("ph17ad2:cache", "[]");                                        // un cache : pas exporté
    const b = st.exportData();
    expect(b.kind).toBe("phono-sauvegarde");
    expect(Object.keys(b.data)).toEqual(expect.arrayContaining(["ph17:side", "ph17:set", "ph17:profile"]));
    expect(Object.keys(b.data).some(k => !k.startsWith("ph17:"))).toBe(false);
    localStorage.clear();
    expect(st.importData(JSON.parse(JSON.stringify(b)))).toBe(Object.keys(b.data).length);
    expect(JSON.parse(localStorage.getItem("ph17:side")!)[0].t).toBe("Timely!!");
    expect(st.checkBackup({kind: "autre"})).toMatchObject({ok: false});
    expect(() => st.importData({hello: 1})).toThrow(/pas une sauvegarde Tuneaway/);
  });
});
