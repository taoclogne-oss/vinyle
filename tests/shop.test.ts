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
    /* recherche par artiste + titre (secours quand MusicBrainz n'a pas de lien) : seul « Booba — Ouest Side » existe ici */
    if (url.includes("/database/search") && /type=master/.test(url)) return {meta: {status: 200}, data: {results: /Booba/.test(decodeURIComponent(url)) ? [
      {id: 9, title: "Booba - Panthéon"}, {id: 97137, title: "Booba (2) - Ouest Side"}] : []}};
    if (url.includes("/database/search") && /format=Vinyl/.test(url)) return {meta: {status: 200}, data: {results: []}};
    if (url.includes("/database/search")) return {meta: {status: 200}, data: {results: /barcode=4006381333931/.test(url) ? [
      {id: 11, title: "Tatsuro Yamashita - For You", year: "1982", country: "Japan", format: ["CD", "Album"], label: ["Moon"], catno: "CD-1", master_id: 42, cover_image: "https://i.discogs.com/c.jpg"},
      {id: 1, title: "Tatsuro Yamashita (2) - For You", year: "1982", country: "Japan", format: ["Vinyl", "LP", "Album"], label: ["Moon", "Moon"], catno: "MOON-28008", master_id: 42, cover_image: "https://i.discogs.com/v.jpg"}] : []}};
    if (url.includes("/releases/")) return {meta: {status: 200}, data: {title: "For You", released: "1982-01-21", country: "Japan", master_id: 42,
      labels: [{name: "Moon Records (2)", catno: "MOON-28008"}], identifiers: [{type: "Barcode", value: "4 988014 123456"}],
      formats: [{name: "Vinyl", qty: "1", descriptions: ["LP", "Album"], text: "Gatefold, 180 Gram"}], notes: "Comes with OBI strip.",
      community: {have: 812, want: 1540, rating: {average: 4.71, count: 96}}}};
    if (url.includes("/marketplace/stats/")) { const id = +/stats\/(\d+)/.exec(url)![1]; return {meta: {status: 200}, data: id === 2 ? {num_for_sale: 0, lowest_price: null} : {num_for_sale: 3, lowest_price: {value: 10 + id, currency: "EUR"}}}; }
    return {meta: {status: 404}};
  },
  searchAlbumsAny: async (q: string) => [{id: "s1", t: "For You", a: "Tatsuro Yamashita", year: 1982, q}]
}));
vi.mock("../src/features/account/config", () => ({SUPABASE_URL: "", SUPABASE_KEY: ""}));   // sans relais : Discogs en direct (le relais a ses propres tests)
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

  it("prix et éditions : gardés 5 h 30 au plus (6 h avec le relais, conditions Discogs), puis redemandés", async () => {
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
    const nv = () => net.calls.filter(c => c.url.includes("masters/42/versions")).length;
    const v1 = nv(); await d.versions(42); expect(nv()).toBe(v1);                    // en cache
    vi.setSystemTime(Date.now() + 5.5 * 3600e3 + 1000);
    const v2 = d.versions(42); await settle(5000); await v2;
    expect(nv()).toBe(v1 + 1);                                                      // > 5 h 30 : redemandé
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

  it("fiche d'une édition : catalogue et communauté gardés à part, JAMAIS le prix (cache séparé)", async () => {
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

describe("Wishlist : alertes prix et remise en vente", () => {
  const ED = {id: 1, y: 1982, c: "Japan", label: "Moon", catno: "MOON-28008", fmt: "LP", tags: []};

  it("règle des alertes : une seule fois sous le prix visé ; « remis en vente » seulement après une rupture", async () => {
    vi.resetModules();
    const {evaluate} = await import("../src/features/shop/alerts");
    const sale = (low: number, n = 3) => ({low, n}), none = {low: null, n: 0};
    let r = evaluate({target: 20, last: null}, sale(18));
    expect(r.hit?.kind).toBe("price"); expect(r.last.under).toBe(true);
    r = evaluate({target: 20, last: r.last}, sale(17));
    expect(r.hit).toBeNull();                                                     // toujours sous le prix : pas de nouvelle alerte
    r = evaluate({target: 20, last: r.last}, sale(25)); expect(r.hit).toBeNull();
    r = evaluate({target: 20, last: r.last}, sale(19)); expect(r.hit?.kind).toBe("price");   // repassé dessous : nouvelle alerte
    expect(evaluate({target: null, restock: true, last: null}, sale(30)).hit).toBeNull();     // 1re observation : pas de « remis en vente »
    const out = evaluate({target: null, restock: true, last: null}, none);
    expect(evaluate({target: null, restock: true, last: out.last}, sale(30)).hit?.kind).toBe("restock");
    expect(evaluate({target: null, restock: false, last: out.last}, sale(30)).hit).toBeNull();
  });

  it("vérification : prix de l'édition choisie, alerte gardée dans ph17:want, pastille sur l'onglet Shop, pas plus d'une fois par 6 h", async () => {
    const {shop, st} = await freshShop();
    document.body.insertAdjacentHTML("beforeend", '<nav id="tabs"><button data-v="shop"><span>Shop</span></button></nav>');
    st.setWantedEdition(AL, ED); st.setTarget(AL, 12);
    st.setWantedEdition({t: "Timely!!", a: "Anri"} as never, {...ED, id: 2});           // l'édition 2 n'est pas en vente
    st.toggleWanted({t: "Sans édition", a: "X"} as never);                              // pas d'édition : ignoré
    let p = shop.runChecks(false); await settle(10000); const hits = await p;
    expect(hits.map(h => h.kind)).toEqual(["price"]);
    const saved = JSON.parse(localStorage.getItem("ph17:want")!);
    expect(saved.find((x: {t: string}) => x.t === "For You").hit).toMatchObject({kind: "price", low: 11, seen: false});
    expect(saved.find((x: {t: string}) => x.t === "Timely!!").last).toMatchObject({low: null, n: 0});
    expect(document.querySelector("#tabs .tabdot")!.textContent).toBe("1");
    expect(document.getElementById("toast")!.textContent).toBe("Alerte : For You dès 11,00 € (prix visé 12,00 €)");
    const before = net.calls.length;
    p = shop.runChecks(false); await settle(5000); await p;
    expect(net.calls.length).toBe(before);                                             // moins de 6 h : rien redemandé
  });

  it("onglet Wishlist : alerte « nouveau », dernier prix vu, « Prévenir si remis en vente », choix d'édition ; puis l'alerte est vue", async () => {
    const {shop, st, V} = await freshShop();
    document.body.insertAdjacentHTML("beforeend", '<nav id="tabs"><button data-v="shop"><span>Shop</span></button></nav>');
    st.setWantedEdition(AL, ED); st.setTarget(AL, 12);
    st.toggleWanted({t: "Sans édition", a: "X"} as never);
    const p = shop.runChecks(false); await settle(10000); await p;
    shop.showShop(null);
    [...V.querySelectorAll<HTMLButtonElement>(".shtab")].find(b => b.textContent!.startsWith("Wishlist"))!.click();
    const chips = [...V.querySelectorAll(".wchip")].map(c => c.textContent);
    expect(chips).toEqual(["Sous ton prix visé · nouveau"]);
    expect(V.querySelector(".wprice")!.textContent).toMatch(/^dès 11,00 € · 3 en vente$/);   // prix de moins de 5 h 30 seulement (conditions Discogs)
    expect(V.textContent).toMatch(/Choisis l'édition pour activer les alertes/);
    expect(V.textContent).toMatch(/Pas de notification quand l'app est fermée/);
    expect(document.querySelector("#tabs .tabdot")).toBeNull();                         // vue : la pastille disparaît
    const rs = V.querySelector<HTMLButtonElement>(".wrs")!; rs.click();
    expect(JSON.parse(localStorage.getItem("ph17:want")!).find((x: {t: string}) => x.t === "For You").restock).toBe(true);
    expect(rs.textContent).toBe("✓ Prévenir si remis en vente");
  });
});

describe("Scanner : code-barres", () => {
  it("contrôle du code : EAN-13, EAN-8, UPC-A valides ; une erreur de chiffre est repérée", async () => {
    vi.resetModules();
    const {eanOk} = await import("../src/features/shop/scanner");
    expect(eanOk("4006381333931")).toBe(true); expect(eanOk("4006381333932")).toBe(false);
    expect(eanOk("96385074")).toBe(true); expect(eanOk("036000291452")).toBe(true);
    expect(eanOk("4 006381 333931")).toBe(true);                                   // espaces tolérés
    expect(eanOk("12345")).toBe(false); expect(eanOk("")).toBe(false);
  });

  it("titre Discogs → artiste + album, sans « (2) » ni « * » ; vinyles d'abord", async () => {
    vi.resetModules();
    const d = await import("../src/services/discogs");
    expect(d.splitTitle("Daft Punk - Discovery")).toEqual({a: "Daft Punk", t: "Discovery"});
    expect(d.splitTitle("Anri (2) - Timely!!")).toEqual({a: "Anri", t: "Timely!!"});
    expect(d.splitTitle("Prince And The Revolution* - Purple Rain")).toEqual({a: "Prince And The Revolution", t: "Purple Rain"});
    const p = d.byBarcode("4006381333931"); await settle(5000); const hits = await p;
    expect(hits.map(h => h.id)).toEqual([1, 11]);                                  // le vinyle avant le CD
    expect(hits[0]).toMatchObject({a: "Tatsuro Yamashita", t: "For You", y: 1982, c: "Japan", labels: ["Moon"], vinyl: true});
    expect(localStorage.getItem("ph17db:4006381333931")).not.toBeNull();
  });

  it("saisie d'un code : l'édition exacte, « pas encore à toi », prix Discogs, écart avec le prix en rayon, puis « Je l'ai »", async () => {
    const {shop, st, V} = await freshShop();
    shop.showShop(null);
    [...V.querySelectorAll<HTMLButtonElement>(".shtab")].find(b => b.textContent === "Scanner")!.click();
    const inp = V.querySelector<HTMLInputElement>(".scan-in")!;
    inp.value = "4006381333932"; V.querySelector("form")!.dispatchEvent(new Event("submit", {cancelable: true}));
    expect(V.querySelector(".scanres")!.textContent).toMatch(/ne semble pas valide/);
    inp.value = "4006381333931"; V.querySelector("form")!.dispatchEvent(new Event("submit", {cancelable: true}));
    await settle(8000);
    const card = V.querySelector(".scancard")!;
    expect(card.querySelector("h2")!.textContent).toBe("For You");
    expect(card.querySelector(".edl")!.textContent).toBe("1982 · Japan · Moon · MOON-28008");
    expect(card.querySelector(".scanst")!.textContent).toBe("Pas encore dans tes vinyles");
    expect(card.querySelector(".edprice b")!.textContent).toBe("dès 11,00 €");
    expect(card.querySelector(".edprice")!.textContent).toMatch(/frais de port selon le vendeur · Data provided by Discogs/);
    const ri = card.querySelector<HTMLInputElement>(".rayon input")!;
    ri.value = "25"; ri.dispatchEvent(new Event("input"));
    expect(card.querySelector(".rayv")!.textContent).toBe("14,00 € de plus que le moins cher sur Discogs (hors port).");
    ri.value = "9"; ri.dispatchEvent(new Event("input"));
    expect(card.querySelector(".rayv")!.textContent).toBe("2,00 € de moins que le moins cher sur Discogs (hors port).");
    expect(V.querySelectorAll(".scanothers .lrow").length).toBe(2);               // 2 éditions portent ce code
    [...card.querySelectorAll<HTMLButtonElement>(".edacts .big")].find(b => b.textContent === "Je l'ai — cette édition")!.click();
    expect(card.querySelector(".scanst")!.textContent).toBe("✓ Tu l'as déjà — cette édition exacte");
    expect(st.ownedEntry({t: "For You", a: "Tatsuro Yamashita"})!.ed).toMatchObject({id: 1, catno: "MOON-28008"});
  });

  it("caméra indisponible : on le dit clairement et la saisie reste possible", async () => {
    const {shop, V} = await freshShop();
    Object.defineProperty(navigator, "mediaDevices", {value: undefined, configurable: true});
    shop.showShop(null);
    [...V.querySelectorAll<HTMLButtonElement>(".shtab")].find(b => b.textContent === "Scanner")!.click();
    (V.querySelector(".scan-cam") as HTMLButtonElement).click();
    await vi.advanceTimersByTimeAsync(50);
    expect(document.querySelector("#sheet .camst")!.textContent).toMatch(/caméra n'est pas disponible.*Tape le code-barres/);
    expect(V.querySelector(".scan-in")).not.toBeNull();
  });
});

describe("écran Shop", () => {
  it("accueil en sous-onglets : Comparer (recherche) · Wishlist (prix visé mémorisé) · Collection ; l'onglet est mémorisé", async () => {
    let {shop, st, V} = await freshShop();
    st.toggleWanted(AL); st.toggleOwned({id: "b", t: "Timely!!", a: "Anri", year: 1983});
    shop.showShop(null);
    expect(V.querySelector("h1")!.textContent).toBe("Shop");
    expect([...V.querySelectorAll(".shtab")].map(b => b.textContent)).toEqual(["Comparer", "Scanner", "Wishlist1", "Collection1"]);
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
    (V.querySelector(".ed-sec button.ed-row") as HTMLButtonElement).click();           // la choisir…
    (V.querySelector(".selp .pill") as HTMLButtonElement).click();                    // …puis ouvrir sa fiche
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
    expect(V.querySelector(".ed-row.mine")!.getAttribute("aria-label")).toBe("Choisir l'édition 1982 · Japan · Moon · MOON-28008");   // surlignée tout de suite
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
    expect(prices).toContain("dès 11,00 € · 3 en vente sur Discogs");                    // l'enseigne est toujours dite
    expect(prices).toContain("aucune en vente sur Discogs");
    expect(V.querySelector(".pref")!.classList.contains("on")).toBe(true);
    expect(V.querySelector(".pref b")!.textContent).toBe("dès 11,00 €");                  // le moins cher
    expect(V.querySelector(".pref .kick")!.textContent).toBe("Meilleur prix · sur Discogs");
    expect(V.querySelector(".pref")!.textContent).toMatch(/frais de port selon le vendeur/);
    expect(V.querySelector(".pref")!.textContent).toMatch(/Parmi \d+ éditions vérifiées/);
    expect(V.querySelector(".pref")!.textContent).toMatch(/Data provided by Discogs/);
    expect(V.querySelector(".attr")!.textContent).toMatch(/^Data provided by Discogs/);
    expect(V.querySelector(".pref")!.textContent).not.toMatch(/conseill/);                // jamais de « prix conseillé »
    expect(V.querySelectorAll(".retail .rt").length).toBe(8);
  });

  it("pas de lien MusicBrainz (ou MusicBrainz muet) : recherche Discogs directe ; si rien ne correspond, on le dit sans inventer", async () => {
    net.master = null;
    let {shop, V} = await freshShop();
    shop.showShop({id: "b1", t: "Ouest Side", a: "Booba", year: 2006}); await settle(40000);
    expect([...V.querySelectorAll(".ed-h b")].map(b => b.textContent)).toEqual(["Originaux", "Rééditions", "Collector & couleur"]);
    expect(net.calls.some(c => c.url.includes("/masters/97137/versions"))).toBe(true);   // le bon master (pas « Panthéon »)
    net.mbFail = true;
    ({shop, V} = await freshShop());
    shop.showShop(AL); await settle(10000);
    expect(V.querySelector(".eds")!.textContent).toMatch(/Aucune édition vinyle connue pour ce disque/);
    expect(V.querySelector(".eds .srcbtn")).not.toBeNull();
    expect(V.querySelectorAll(".ed-row").length).toBe(0);                               // rien d'inventé
  });

  it("une édition est choisie d'office ; les enseignes se calent dessus (Discogs : « Dispo ici », lien vers ses annonces)", async () => {
    const {shop, V} = await freshShop();
    shop.showShop(AL); await settle(40000);
    expect(V.querySelector(".ed-row.sel")!.getAttribute("aria-label")).toBe("Choisir l'édition 1982 · Japan · Moon · MOON-28008");   // la moins chère
    expect(V.querySelector(".ed-row.sel .cheapb")!.textContent).toBe("Moins cher trouvé");
    expect(V.querySelector(".selp .kick")!.textContent).toBe("Édition choisie · automatiquement");
    const dg = V.querySelector<HTMLAnchorElement>(".retail .rt")!;
    expect(dg.classList.contains("here")).toBe(true);
    expect(dg.querySelector(".rtbadge")!.textContent).toBe("Dispo ici");
    expect(dg.querySelector("span")!.textContent).toBe("3 exemplaires dès 11,00 € (+ port) · édition 1982 · Japan · Moon · MOON-28008 · Data provided by Discogs");
    expect(dg.href).toBe("https://www.discogs.com/sell/release/1");
    const fnac = [...V.querySelectorAll(".retail .rt")].find(r => r.querySelector("b")!.textContent === "Fnac")!;
    expect(fnac.querySelector("span")!.textContent).toBe("prix et stock non communiqués · recherche chez eux");   // jamais « sans stock »
    /* l'édition 2 (pas en vente) : Discogs le dit */
    [...V.querySelectorAll<HTMLButtonElement>(".ed-row")].find(r => /AFL1/.test(r.getAttribute("aria-label")!))!.click();
    await settle(3000);
    expect(V.querySelector(".selp .kick")!.textContent).toBe("Édition choisie");
    const dg2 = V.querySelector(".retail .rt")!;
    expect(dg2.classList.contains("none")).toBe(true);
    expect(dg2.querySelector("span")!.textContent).toMatch(/^Aucun exemplaire en vente pour l'édition 1983 · US · RCA · AFL1/);
  });

  it("même disque ? artiste et titre comparés sans accents, ponctuation, « The » ni mention de réédition", async () => {
    vi.resetModules();
    const {sameAlbum} = await import("../src/services/discogs");
    expect(sameAlbum("Notorious B.I.G.", "Ready to Die", "The Notorious B.I.G. - Ready To Die (The Remaster)")).toBe(true);
    expect(sameAlbum("Booba", "Ouest Side", "Booba (2) - Ouest Side")).toBe(true);
    expect(sameAlbum("Booba", "Ouest Side", "Booba (2) - Panthéon")).toBe(false);
    expect(sameAlbum("Anri", "Timely!!", "Anri (2) - Timely !!")).toBe(true);
    expect(sameAlbum("Anri", "Timely!!", "Various - Timely!!")).toBe(false);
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
    const tokens = fs.readFileSync(path.resolve("src/design/tokens.css"), "utf8");
    expect(/--fs-input:\s*(1[6-9]|[2-9]\d)px/.test(tokens)).toBe(true);                 // le jeton des champs vaut au moins 16 px
    const big = "font-size:(var\\(--fs-input\\)|1[6-9]px)";
    expect(new RegExp("\\.tgt\\{[^}]*" + big).test(shopCss)).toBe(true);
    expect(new RegExp("\\.scan-in\\{[^}]*" + big).test(shopCss)).toBe(true);
    expect(new RegExp("\\.search input\\{[^}]*" + big).test(baseCss)).toBe(true);
    expect(new RegExp("\\.inrow input\\{[^}]*" + big).test(baseCss)).toBe(true);   // « Nouveau bac »
  });
});

describe("Ma collection : coût de rachat et top 3", () => {
  const ED = (id: number, catno: string) => ({id, y: 1982, c: "Japan", label: "Moon", catno, fmt: "LP"});
  it("somme des plus bas prix des éditions possédées (pas une cote) ; à vérifier / pas en vente / sans édition comptés à part", async () => {
    const {st} = await freshShop();
    vi.resetModules();
    const store = await import("../src/core/store");
    store.setOwnedEdition({t: "A", a: "X"} as never, ED(1, "C1"));
    store.setOwnedEdition({t: "B", a: "X"} as never, ED(2, "C2"));                       // pas en vente
    store.setOwnedEdition({t: "C", a: "X"} as never, ED(3, "C3"));
    store.toggleOwned({t: "D", a: "X"} as never);                                         // sans édition
    const sh = await import("../src/features/shop/shelf");
    let v = sh.shelfValue(sh.shelfItems());
    expect(v).toMatchObject({count: 4, onSale: 0, unknown: 3, noEdition: 1, total: 0});   // rien demandé tant qu'on n'a pas mis à jour
    const p = sh.refreshShelf(() => {}); await settle(40000); expect(await p).toBe(3);
    v = sh.shelfValue(sh.shelfItems());
    expect(v).toMatchObject({onSale: 2, notOnSale: 1, unknown: 0, noEdition: 1, total: 24});
    expect(v.topPrice.map(x => x.al.t)).toEqual(["C", "A"]);
    expect(v.topWanted.length).toBe(3);
    void st;
  });

  it("onglet Collection : encart « au minimum », bouton de mise à jour, puis total et top 3 ; partage de la wishlist", async () => {
    const {shop, st, V} = await freshShop();
    st.setOwnedEdition({t: "A", a: "X"} as never, ED(1, "C1"));
    st.setOwnedEdition({t: "C", a: "X"} as never, ED(3, "C3"));
    shop.showShop(null);
    [...V.querySelectorAll<HTMLButtonElement>(".shtab")].find(b => b.textContent!.startsWith("Collection"))!.click();
    expect(V.querySelector(".valcard b")!.textContent).toBe("—");
    expect(V.querySelector(".valcard .fine")!.textContent).toMatch(/Ce n'est pas une cote/);
    (V.querySelector(".valcard .pill") as HTMLButtonElement).click();
    await settle(40000);
    expect(V.querySelector(".valcard b")!.textContent).toBe("24,00 €");
    expect([...V.querySelectorAll(".toprow")].length).toBeGreaterThanOrEqual(2);
    expect(V.querySelector(".valcard .pill")).toBeNull();                                // tout est à jour
    st.toggleWanted(AL);
    [...V.querySelectorAll<HTMLButtonElement>(".shtab")].find(b => b.textContent!.startsWith("Wishlist"))!.click();
    (V.querySelector(".wshare") as HTMLButtonElement).click();
    expect([...document.querySelectorAll<HTMLButtonElement>("#sheet .big")].map(b => b.textContent)).toEqual(["Partager l'image", "Partager le lien"]);
    expect(document.querySelector("#sheet .fine")!.textContent).toMatch(/Ni ton historique ni tes prix visés/);
  });
});
