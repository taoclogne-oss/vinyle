import {describe, it, expect, beforeEach, afterEach, vi} from "vitest";
import fs from "node:fs";
import path from "node:path";

/* --- Discogs et MusicBrainz simulés : on compte les appels et on contrôle les réponses --- */
const net = vi.hoisted(() => ({calls: [] as {url: string; at: number}[], master: 42 as number | null, mbFail: false}));
vi.mock("../src/services/data", () => ({
  jsonp: async (url: string) => {
    net.calls.push({url, at: Date.now()});
    if (url.includes("/masters/")) return {meta: {status: 200}, data: {versions: [
      {id: 1, released: "1982", country: "Japan", label: "Moon", catno: "MOON-28008", format: "Vinyl, LP, Album", major_formats: ["Vinyl"], title: "For You"},
      {id: 2, released: "1983", country: "US", label: "RCA", catno: "AFL1", format: "Vinyl, LP", major_formats: ["Vinyl"], title: "For You"},
      {id: 3, released: "2018", country: "Japan", label: "Warner", catno: "WPJL", format: "Vinyl, LP, Reissue, Remastered", major_formats: ["Vinyl"], title: "For You"},
      {id: 4, released: "2022", country: "Europe", label: "Warner", catno: "X", format: "Vinyl, LP, Limited Edition, Clear", major_formats: ["Vinyl"], title: "For You"},
      {id: 5, released: "1982", country: "Japan", label: "Moon", catno: "C", format: "Cassette", major_formats: ["Cassette"], title: "For You"}]}};
    if (url.includes("/releases/")) return {meta: {status: 200}, data: {title: "For You", released: "1982-01-21", country: "Japan", master_id: 42,
      labels: [{name: "Moon Records (2)", catno: "MOON-28008"}], identifiers: [{type: "Barcode", value: "4 988014 123456"}],
      formats: [{name: "Vinyl", qty: "1", descriptions: ["LP", "Album"], text: "Gatefold, 180 Gram"}], notes: "Comes with OBI strip.",
      community: {have: 812, want: 1540, rating: {average: 4.71, count: 96}}}};
    if (url.includes("/marketplace/stats/")) { const id = +/stats\/(\d+)/.exec(url)![1]; return {meta: {status: 200}, data: id === 2 ? {num_for_sale: 0, lowest_price: null} : {num_for_sale: 3, lowest_price: {value: 10 + id, currency: "EUR"}}}; }
    return {meta: {status: 404}};
  },
  searchAlbumsAny: async (q: string) => [{id: "s1", t: "For You", a: "Tatsuro Yamashita", year: 1982, q}]
}));
vi.mock("../src/services/liner", () => ({mbAlbum: async () => { if (net.mbFail) throw new Error("mb"); return net.master ? {discogsMaster: net.master} : {discogsMaster: null}; }}));
vi.mock("../src/features/platine/player", () => ({P: {al: null}}));
vi.mock("../src/shared/ui-common", () => ({albumSheet: () => {}}));

const SHELL = `<div id="app"><main id="views"><section class="view" id="v-shop"></section></main>
<div id="scrim"></div><div id="sheet" aria-hidden="true"><div id="sheetin"></div></div><div id="toast"></div></div>`;
async function freshShop() {
  vi.resetModules();
  document.body.innerHTML = SHELL;
  const shop = await import("../src/features/shop/ui-shop");
  const st = await import("../src/core/store");
  const {NAV} = await import("../src/app/nav");
  NAV.view = () => "shop";
  const V = document.getElementById("v-shop")!;
  shop.mountShop(V);
  return {shop, st, V};
}
const AL = {id: "a1", t: "For You", a: "Tatsuro Yamashita", year: 1982};
const settle = async (ms = 30000) => { for (let i = 0; i < ms / 500; i++) await vi.advanceTimersByTimeAsync(500); };

/* par défaut, la requête directe échoue → on passe par le secours JSONP simulé ci-dessus (un test vérifie la requête directe) */
beforeEach(() => { localStorage.clear(); net.calls = []; net.master = 42; net.mbFail = false; vi.useFakeTimers(); vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("réseau"); })); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("moteur Discogs", () => {
  it("range les éditions : originaux (2 ans), rééditions, collector, live ; repère les pressages japonais", async () => {
    vi.resetModules();
    const {classify} = await import("../src/services/discogs");
    const base = {c: "", label: "", catno: "", t: "X"};
    const out = classify([
      {...base, id: 1, y: 1982, c: "Japan", fmt: "Vinyl, LP"}, {...base, id: 2, y: 1984, fmt: "Vinyl, LP"}, {...base, id: 3, y: 1990, fmt: "Vinyl, LP"},
      {...base, id: 4, y: 2018, fmt: "Vinyl, LP, Reissue"}, {...base, id: 5, y: 2022, fmt: "Vinyl, Limited Edition, Coloured"}, {...base, id: 6, y: 1983, fmt: "Vinyl, LP, Live"}]);
    expect(out.map(v => v.cat)).toEqual(["orig", "orig", "reis", "reis", "coll", "live"]);
    expect(out[0].jp).toBe(true); expect(out[1].jp).toBe(false);
  });

  it("file d'attente : jamais deux requêtes à moins de 2,6 s (25 / minute sans compte)", async () => {
    vi.resetModules();
    const d = await import("../src/services/discogs");
    const ps = [d.dGet("a"), d.dGet("b"), d.dGet("c")];
    await settle(10000); await Promise.allSettled(ps);
    const at = net.calls.map(c => c.at);
    expect(at.length).toBe(3);
    expect(at[1] - at[0]).toBeGreaterThanOrEqual(d.DISCOGS_GAP_MS); expect(at[2] - at[1]).toBeGreaterThanOrEqual(d.DISCOGS_GAP_MS);
  });

  it("prix : gardé 6 h au plus (conditions Discogs), puis redemandé ; éditions gardées 7 jours", async () => {
    vi.resetModules();
    const d = await import("../src/services/discogs");
    let p = d.price(7); await settle(5000); expect((await p).low).toBe(17);
    p = d.price(7); await settle(1000); await p;
    expect(net.calls.filter(c => c.url.includes("stats/7")).length).toBe(1);        // en cache
    vi.setSystemTime(Date.now() + 6 * 3600e3 + 1000);
    p = d.price(7); await settle(5000); await p;
    expect(net.calls.filter(c => c.url.includes("stats/7")).length).toBe(2);        // > 6 h : redemandé
    expect(localStorage.getItem("ph17dp:7")).not.toBeNull();
    const v = d.versions(42); await settle(5000);
    expect((await v).length).toBe(4);                                               // la cassette est écartée
    expect(localStorage.getItem("ph17dv:42")).not.toBeNull();
  });

  it("étiquettes de pressage : seulement ce que Discogs écrit (180 g, Gatefold, OBI, Japon, couleur…)", async () => {
    vi.resetModules();
    const {pressTags} = await import("../src/services/discogs");
    expect(pressTags({country: "Japan", notes: "With OBI.", formats: [{name: "Vinyl", descriptions: ["LP", "Album", "Reissue", "Remastered"], text: "Gatefold, 180 Gram"}]}))
      .toEqual(["180 g", "Gatefold", "Japon", "OBI", "Remasterisé"]);
    expect(pressTags({country: "UK", formats: [{name: "Vinyl", descriptions: ["LP", "Limited Edition", "Numbered"], text: "Red Translucent"}]}))
      .toEqual(["Couleur", "Édition limitée", "Numérotée"]);
    expect(pressTags({country: "US", formats: [{name: "Vinyl", descriptions: ["LP", "Album"]}]})).toEqual([]);   // rien d'inventé
  });

  it("fiche d'une édition : catalogue et communauté gardés 7 jours, JAMAIS le prix (6 h, à part)", async () => {
    vi.resetModules();
    const d = await import("../src/services/discogs");
    const p = d.release(1); await settle(5000); const r = await p;
    expect(r).toMatchObject({y: 1982, country: "Japan", labels: ["Moon Records"], catnos: ["MOON-28008"], have: 812, want: 1540, rating: 4.71, votes: 96, barcodes: ["4988014123456"], master: 42});
    expect(r.tags).toEqual(["180 g", "Gatefold", "Japon", "OBI"]);
    expect(localStorage.getItem("ph17dr:1")).not.toMatch(/lowest|price/);
  });

  it("requête directe d'abord (la fiche d'une édition n'existe pas en JSONP), secours seulement si elle échoue", async () => {
    vi.resetModules();
    vi.stubGlobal("fetch", vi.fn(async (url: string) => { net.calls.push({url: "fetch:" + url, at: Date.now()}); return new Response(JSON.stringify({title: "X", year: 1990, country: "UK", community: {have: 5, want: 9}}), {status: 200}); }));
    const d = await import("../src/services/discogs");
    const p = d.release(9); await settle(5000); const r = await p;
    expect(r).toMatchObject({y: 1990, country: "UK", have: 5, want: 9, rating: null});
    expect(net.calls.map(c => c.url)).toEqual(["fetch:https://api.discogs.com/releases/9"]);   // pas de JSONP
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", {status: 429})));
    const p2 = d.price(3).then(() => "ok", (e: Error) => e.message); await settle(5000);
    expect(await p2).toMatch(/429/);                                                          // limite atteinte : on le dit, sans insister
  });

  it("enseignes : recherche directe chez elles (aucun prix inventé)", async () => {
    vi.resetModules();
    const {SHOPS} = await import("../src/services/discogs");
    expect(SHOPS.map(s => s[0])).toEqual(["Discogs", "Fnac", "Cultura", "E.Leclerc", "leboncoin", "Vinted", "iMusic", "Disquaires proches"]);
    expect(SHOPS[1][1]("Anri Timely!!")).toContain(encodeURIComponent("Anri Timely!! vinyle"));
    expect(SHOPS[0][1]("x")).toContain("format_exact=Vinyl");
  });
});

describe("écran Shop", () => {
  it("accueil en sous-onglets : Comparer (recherche) · Wishlist (prix visé mémorisé) · Collection ; l'onglet est mémorisé", async () => {
    let {shop, st, V} = await freshShop();
    st.toggleWanted(AL); st.toggleOwned({id: "b", t: "Timely!!", a: "Anri", year: 1983});
    shop.showShop(null);
    expect(V.querySelector("h1")!.textContent).toBe("Shop");
    expect([...V.querySelectorAll(".shtab")].map(b => b.textContent)).toEqual(["Comparer", "Wishlist1", "Collection1"]);
    const inp = V.querySelector<HTMLInputElement>(".search input")!;
    inp.value = "yamashita"; inp.dispatchEvent(new Event("input"));
    await vi.advanceTimersByTimeAsync(shop.SEARCH_DEBOUNCE_MS + 20);
    expect(V.querySelector(".shopres .lrow b")!.textContent).toBe("For You");
    const tab = (name: string) => [...V.querySelectorAll<HTMLButtonElement>(".shtab")].find(b => b.textContent!.startsWith(name))!;
    tab("Wishlist").click();
    expect(V.querySelectorAll(".wrow").length).toBe(1);
    const ti = V.querySelector<HTMLInputElement>(".wrow .tgt")!;
    ti.value = "25"; ti.dispatchEvent(new Event("change"));
    expect(JSON.parse(localStorage.getItem("ph17:want")!)[0].target).toBe(25);
    tab("Collection").click();
    expect(V.querySelectorAll(".olist .lrow").length).toBe(1);
    expect(V.querySelector(".olist")!.textContent).toMatch(/Timely!!.*édition non précisée/);
    expect(JSON.parse(localStorage.getItem("ph17:set")!).shopTab).toBe("coll");
    ({shop, V} = await freshShop()); shop.showShop(null);
    expect(V.querySelector(".shtab.on")!.textContent).toMatch(/^Collection/);          // mémorisé après réouverture
  });

  it("édition précise : toucher un pressage → sa fiche (étiquettes, communauté, note) → « Je l'ai — cette édition »", async () => {
    const {shop, st, V} = await freshShop();
    st.toggleWanted(AL);
    shop.showShop(AL);
    await settle(40000);
    (V.querySelector(".ed-sec button.ed-row") as HTMLButtonElement).click();
    await settle(8000);
    const s = document.getElementById("sheet") || document.body;
    expect([...s.querySelectorAll(".edtag")].map(t => t.textContent)).toEqual(["180 g", "Gatefold", "Japon", "OBI"]);
    expect(s.textContent).toMatch(/812 l'ont · 1\s?540 la veulent/);
    expect(s.textContent).toMatch(/4,71 \/ 5 · 96 votes/);
    expect(s.textContent).toMatch(/Data provided by Discogs/);
    [...s.querySelectorAll<HTMLButtonElement>(".edacts .big")].find(b => b.textContent === "Je l'ai — cette édition")!.click();
    const own = JSON.parse(localStorage.getItem("ph17:own")!)[0];
    expect(own.ed).toMatchObject({id: 1, y: 1982, c: "Japan", label: "Moon", catno: "MOON-28008", tags: ["180 g", "Gatefold", "Japon", "OBI"]});
    expect(st.isWanted(AL)).toBe(false);                                                // sorti de la wishlist
    expect(V.querySelector(".mine")!.textContent).toBe("Ton édition : 1982 · Japan · Moon · MOON-28008");
    expect(V.querySelector(".ed-row.mine")!.getAttribute("aria-label")).toBe("Édition 1982 · Japan · Moon · MOON-28008");   // surlignée tout de suite
  });

  it("enseignes filtrables Neuf / Occasion / Disquaire", async () => {
    const {shop, V} = await freshShop();
    shop.showShop(AL);
    const chip = (n: string) => [...V.querySelectorAll<HTMLButtonElement>(".rt-kinds .dchip")].find(b => b.textContent === n)!;
    chip("Neuf").click();
    expect([...V.querySelectorAll(".retail .rt b")].map(b => b.textContent)).toEqual(["Fnac", "Cultura", "E.Leclerc", "iMusic"]);
    chip("Occasion").click();
    expect([...V.querySelectorAll(".retail .rt b")].map(b => b.textContent)).toEqual(["Discogs", "leboncoin", "Vinted"]);
    chip("Disquaire").click();
    expect([...V.querySelectorAll(".retail .rt b")].map(b => b.textContent)).toEqual(["Disquaires proches"]);
  });

  it("fiche vinyle : éditions Discogs par catégorie, prix « dès … », meilleur prix en haut (port en plus), « Data provided by Discogs »", async () => {
    const {shop, V} = await freshShop();
    shop.showShop(AL);
    await settle(40000);
    expect([...V.querySelectorAll(".ed-h b")].map(b => b.textContent)).toEqual(["Originaux", "Rééditions", "Collector & couleur"]);
    const prices = [...V.querySelectorAll(".ed-row .pc")].map(p => p.textContent);
    expect(prices).toContain("dès 11,00 € · 3 en vente");
    expect(prices).toContain("aucune en vente");
    expect(V.querySelector(".pref")!.classList.contains("on")).toBe(true);
    expect(V.querySelector(".pref b")!.textContent).toBe("dès 11,00 €");                  // le moins cher
    expect(V.querySelector(".pref .kick")!.textContent).toBe("Meilleur prix Discogs");
    expect(V.querySelector(".pref")!.textContent).toMatch(/frais de port selon le vendeur/);
    expect(V.querySelector(".pref")!.textContent).toMatch(/Parmi \d+ éditions vérifiées/);
    expect(V.querySelector(".pref")!.textContent).toMatch(/Data provided by Discogs/);
    expect(V.querySelector(".attr")!.textContent).toMatch(/^Data provided by Discogs/);
    expect(V.querySelector(".pref")!.textContent).not.toMatch(/conseill/);                // jamais de « prix conseillé »
    expect(V.querySelectorAll(".retail .rt").length).toBe(8);
  });

  it("disque sans lien Discogs, ou MusicBrainz muet : on le dit et on propose la recherche Discogs", async () => {
    net.master = null;
    let {shop, V} = await freshShop();
    shop.showShop(AL); await settle(2000);
    expect(V.querySelector(".eds")!.textContent).toMatch(/Pas de fiche Discogs reliée/);
    expect(V.querySelector(".eds .srcbtn")).not.toBeNull();
    net.mbFail = true;
    ({shop, V} = await freshShop());
    shop.showShop(AL); await settle(2000);
    expect(V.querySelector(".eds")!.textContent).toMatch(/MusicBrainz ne répond pas/);
  });

  it("« Je l'ai en vinyle » retire le disque de la wishlist ; retour à l'accueil", async () => {
    const {shop, st, V} = await freshShop();
    st.toggleWanted(AL);
    shop.showShop(AL);
    const own = [...V.querySelectorAll<HTMLButtonElement>(".togs .tog")][0];
    own.click();
    expect(st.isOwned(AL)).toBe(true); expect(st.isWanted(AL)).toBe(false);
    expect(own.textContent).toBe("✓ Je l'ai en vinyle");
    (V.querySelector(".vhead .ib") as HTMLButtonElement).click();
    expect(V.querySelector("h1")!.textContent).toBe("Shop");
  });

  it("iPhone : les champs où l'on tape font au moins 16 px (sinon la page zoome)", () => {
    const shopCss = fs.readFileSync(path.resolve("src/features/shop/shop.css"), "utf8");
    const baseCss = fs.readFileSync(path.resolve("src/design/style.css"), "utf8");
    expect(/\.tgt\{[^}]*font-size:16px/.test(shopCss)).toBe(true);
    expect(/\.search input\{[^}]*font-size:16px/.test(baseCss)).toBe(true);
  });
});
