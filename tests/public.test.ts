/* Communauté publique (lot B) : le service (requêtes REST vers Supabase, simulées ici) et l'écran.
   Les règles de la base elles-mêmes sont testées sur un vrai Postgres dans supabase-sql.test.ts. */
import {describe, it, expect, beforeEach, vi} from "vitest";
import type {Album} from "../src/core/types";

const acc = vi.hoisted(() => ({user: null as null | {id: string; email: string}}));
vi.mock("../src/features/account/account", () => ({accountReady: () => true, accountUser: () => acc.user, accessToken: async () => (acc.user ? "tok-" + acc.user.id : null)}));
vi.mock("../src/services/data", () => ({resolveItem: async () => null, searchAlbumsAny: async () => [], loadArtist: async () => [], resolvedSync: () => false, dzRelated: async () => [], srcOf: () => "apple", itunesDown: () => false}));
vi.mock("../src/features/platine/player", () => ({P: {al: null}, current: () => null}));

const ME = "11111111-1111-1111-1111-111111111111", BEA = "22222222-2222-2222-2222-222222222222";
const URL0 = "https://aodmbhveepqoltepigtr.supabase.co";
type Call = {url: string; method: string; headers: Record<string, string>; body: unknown};
let calls: Call[] = [];
let route: (c: Call) => [number, unknown] = () => [200, []];
const json = (s: number, b: unknown) => new Response(b === undefined ? "" : JSON.stringify(b), {status: s, headers: {"Content-Type": "application/json"}});
function mockFetch() {
  globalThis.fetch = vi.fn(async (u: unknown, init: RequestInit = {}) => {
    const h = (init.headers || {}) as Record<string, string>;
    let body: unknown = init.body; if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { /* */ } }
    const c: Call = {url: decodeURIComponent(String(u)), method: init.method || "GET", headers: h, body};
    calls.push(c);
    const [s, b] = route(c); return json(s, b);
  }) as unknown as typeof fetch;
}
const prof = (id: string, pseudo: string, o: Record<string, unknown> = {}) => ({id, pseudo, photo_v: null, photo_hidden: false, grade: "Curieux", grade_i: 1, variety: 12, ...o});
const rev = (id: string, uid: string, pseudo: string, o: Record<string, unknown> = {}) => ({id, user_id: uid, item_key: "tatsuroyamashita|foryou#", artist: "Tatsuro Yamashita", title: "For You", track: null, year: 1982,
  cover: null, note: 8.5, body: "Le disque de l'été", hidden: false, created_at: "2026-12-04T10:00:00Z", author: prof(uid, pseudo), ...o});

beforeEach(async () => {
  localStorage.clear(); calls = []; route = () => [200, []]; acc.user = null; mockFetch();
  vi.resetModules();
});
const svc = () => import("../src/features/community/public");

describe("Communauté publique : le service", () => {
  it("lire le fil sans compte : clé publique seulement, avis masqués exclus, aucune bibliothèque chargée", async () => {
    const S = await svc();
    route = () => [200, [rev("r1", BEA, "Bea")]];
    const L = await S.feed();
    expect(L[0].author!.pseudo).toBe("Bea");
    const c = calls[0];
    expect(c.url.startsWith(URL0 + "/rest/v1/pub_reviews?")).toBe(true);
    expect(c.url).toContain("hidden=eq.false"); expect(c.url).toContain("order=created_at.desc");
    expect(c.headers.apikey).toMatch(/^sb_publishable_/); expect(c.headers.Authorization).toBeUndefined();
    await S.feed("2026-12-04T10:00:00Z");
    expect(calls[1].url).toContain("created_at=lt.2026-12-04T10:00:00Z");
  });

  it("connecté : jeton de session, et mes avis masqués restent visibles pour moi", async () => {
    acc.user = {id: ME, email: ""};
    const S = await svc();
    await S.feed();
    expect(calls[0].headers.Authorization).toBe("Bearer tok-" + ME);
    expect(calls[0].url).toContain("or=(hidden.eq.false,user_id.eq." + ME + ")");
  });

  it("publier : nouvel avis → POST (clé du disque, pochette Apple/Deezer seulement, note au demi-point) ; déjà publié → PATCH", async () => {
    acc.user = {id: ME, email: ""};
    const S = await svc(), st = await import("../src/core/store");
    const al: Album = {id: "a1", t: "For You", a: "Tatsuro Yamashita", year: 1982, cover: "https://evil.example/x.jpg"};
    const r = st.saveReview(al, null, 8.3, "  Le disque de l'été ");
    route = c => c.method === "GET" ? [200, []] : [201, [rev("r9", ME, "Tao")]];
    await S.publish(r);
    const post = calls.find(c => c.method === "POST")!;
    expect(post.url).toContain("/rest/v1/pub_reviews?select=");
    expect(post.body).toEqual({artist: "Tatsuro Yamashita", title: "For You", track: null, year: 1982, cover: null, note: 8.5, body: "Le disque de l'été", user_id: ME, item_key: "tatsuroyamashita|foryou#"});
    expect(post.headers.Prefer).toBe("return=representation");
    calls = []; route = c => c.method === "GET" ? [200, [{id: "r9"}]] : [200, [rev("r9", ME, "Tao")]];
    await S.publish(r);
    const patch = calls.find(c => c.method === "PATCH")!;
    expect(patch.url).toContain("pub_reviews?id=eq.r9");
    expect(patch.body).not.toHaveProperty("item_key"); expect(patch.body).not.toHaveProperty("user_id");
    expect(S.okCover("https://is3-ssl.mzstatic.com/image/thumb/x/400x400bb.jpg")).toBeTruthy();
    expect(S.okCover("javascript:alert(1)")).toBeNull();
  });

  it("sans compte : publier, signaler, bloquer sont refusés avant tout envoi", async () => {
    const S = await svc(), st = await import("../src/core/store");
    const r = st.saveReview({id: "x", t: "T", a: "A"} as Album, null, 5, "");
    await expect(S.publish(r)).rejects.toThrow(/Connecte-toi/);
    await expect(S.report({review: "r1"}, "spam")).rejects.toThrow(/Connecte-toi/);
    await expect(S.block(BEA)).rejects.toThrow(/Connecte-toi/);
    expect(calls.length).toBe(0);
  });

  it("messages lisibles : pseudo pris, limite de 20 avis, hors ligne ; un double signalement n'est pas une erreur", async () => {
    acc.user = {id: ME, email: ""};
    const S = await svc();
    route = c => c.method === "GET" ? [200, []] : [409, {code: "23505", message: "duplicate key value violates unique constraint \"pub_profiles_pseudo_unique\""}];
    await expect(S.saveMyProfile({pseudo: "Bea"})).rejects.toThrow("Ce pseudo est déjà pris.");
    expect(S.pubWhy("P0001", 400, "limite atteinte : 20 avis par jour")).toBe("Limite atteinte : 20 avis publiés par jour.");
    globalThis.fetch = (async () => { throw new TypeError("Load failed"); }) as unknown as typeof fetch;
    await expect(S.feed()).rejects.toThrow(/ne répond pas/);
    mockFetch(); calls = []; route = () => [409, {code: "23505", message: "duplicate"}];
    await expect(S.report({review: "r1"}, "spam")).resolves.toBeUndefined();
    expect(calls[0].body).toEqual({review_id: "r1", reason: "spam"});
  });

  it("profil public : créé (POST avec mon id) puis modifié (PATCH) ; photo envoyée dans avatars/<mon id>.jpg", async () => {
    acc.user = {id: ME, email: ""};
    const S = await svc();
    route = c => c.method === "GET" ? [200, []] : [201, [prof(ME, "Tao")]];
    await S.saveMyProfile({pseudo: " Tao ", grade: "Curieux", grade_i: 1, variety: 12});
    expect(calls.find(c => c.method === "POST")!.body).toEqual({id: ME, pseudo: "Tao", grade: "Curieux", grade_i: 1, variety: 12});
    calls = []; route = c => c.url.includes("/storage/") ? [200, {Key: "avatars/" + ME + ".jpg"}] : [200, [prof(ME, "Tao", {photo_v: 1})]];
    const p = await S.setMyPhoto("data:image/jpeg;base64,/9j/4AAQ");
    const up = calls[0];
    expect(up.url).toBe(URL0 + "/storage/v1/object/avatars/" + ME + ".jpg");
    expect(up.headers["x-upsert"]).toBe("true"); expect(up.headers["Content-Type"]).toBe("image/jpeg");
    expect(calls[1].method).toBe("PATCH"); expect(calls[1].body).toEqual({photo_v: 1});
    expect(S.avatarUrl(p)).toBe(URL0 + "/storage/v1/object/public/avatars/" + ME + ".jpg?v=1");
    expect(S.avatarUrl({...p, photo_hidden: true})).toBeNull();
    expect(S.pseudoError("ab")).toMatch(/3/); expect(S.pseudoError("<b>Tao</b>")).toMatch(/interdit/); expect(S.pseudoError("Tao")).toBe("");
  });

  it("modération : RPC réservées (la base vérifie), admin lu une fois", async () => {
    acc.user = {id: ME, email: ""};
    const S = await svc();
    route = c => c.url.includes("pub_admins") ? [200, [{user_id: ME}]] : [200, []];
    expect(await S.isAdmin()).toBe(true); expect(await S.isAdmin()).toBe(true);
    expect(calls.filter(c => c.url.includes("pub_admins")).length).toBe(1);
    await S.modSetHidden("review", "r1", false); await S.modDelete("r1");
    expect(calls.slice(-2).map(c => [c.url.replace(URL0, ""), c.body])).toEqual([["/rest/v1/rpc/mod_set_hidden", {kind: "review", target: "r1", hide: false}], ["/rest/v1/rpc/mod_delete_review", {target: "r1"}]]);
  });
});

/* ---------- l'écran ---------- */
const SHELL = `<div id="app"><main id="views"><section class="view" id="v-comm"></section></main>
<div id="scrim"></div><div id="sheet" aria-hidden="true"><div id="sheetin"></div></div><div id="toast"></div></div>`;
async function screen() {
  document.body.innerHTML = SHELL;
  const ui = await import("../src/features/community/ui-community");
  const st = await import("../src/core/store");
  const {NAV} = await import("../src/app/nav");
  NAV.view = () => "comm";
  const V = document.getElementById("v-comm")!;
  ui.mountCommunity(V); ui.showCommunity();
  return {ui, st, V};
}
const tick = () => new Promise(r => setTimeout(r, 0));
const sheet = () => document.getElementById("sheetin")!;
const button = (root: Element, txt: string | RegExp) => [...root.querySelectorAll("button")].find(b => (typeof txt === "string" ? b.textContent === txt || b.getAttribute("aria-label") === txt : txt.test(b.textContent || ""))) as HTMLButtonElement;

describe("Communauté publique : l'écran", () => {
  it("« Tout le monde » par défaut : le fil se lit sans compte, avec pseudo et grade ; « Se connecter pour publier »", async () => {
    route = c => c.url.includes("pub_reviews") ? [200, [rev("r1", BEA, "Bea", {body: "<img src=x onerror=alert(1)>"})]] : [200, []];
    const {V} = await screen();
    expect(V.querySelector(".dchip.on")!.textContent).toBe("Tout le monde");
    await tick(); await tick();
    const card = V.querySelector(".cm-card")!;
    expect(card.querySelector(".cm-name")!.textContent).toBe("Bea");
    expect(card.querySelector(".cm-text")!.textContent).toBe("<img src=x onerror=alert(1)>");      // texte brut, jamais du HTML
    expect(card.querySelector("img[src='x']")).toBeNull();
    expect(button(V, "Se connecter pour publier")).toBeTruthy();
    button(card, "Plus d'options").click();
    button(sheet(), "Signaler l'avis").click();
    expect(sheet().textContent).toContain("Un compte Tuneaway est nécessaire");              // signaler = compte
  });

  it("fil vide ou hors ligne : un message clair, jamais de faux avis", async () => {
    route = () => [200, []];
    const {V} = await screen(); await tick(); await tick();
    expect(V.textContent).toContain("Personne n'a encore publié");
    expect(V.querySelectorAll(".cm-card").length).toBe(0);
  });

  it("écrire un avis connecté, sans profil public : on choisit d'abord son pseudo (règles affichées), puis l'avis part", async () => {
    acc.user = {id: ME, email: ""};
    let profiles: unknown[] = [];
    route = c => {
      if (c.url.includes("pub_profiles") && c.method === "GET") return [200, profiles];
      if (c.url.includes("pub_profiles")) { profiles = [prof(ME, "Tao")]; return [201, profiles]; }
      if (c.url.includes("pub_reviews") && c.method === "POST") return [201, [rev("r9", ME, "Tao")]];
      return [200, []];
    };
    const {ui, st} = await screen(); await tick();
    ui.reviewEditor({id: "a1", t: "For You", a: "Tatsuro Yamashita", year: 1982, cover: null}, null);
    const sw = sheet().querySelector(".cm-pubrow .sw")!;
    expect(sw.classList.contains("on")).toBe(true);                                          // connecté : publier est proposé
    button(sheet(), /Publier \(\+25 XP\)/).click();
    await tick(); await tick(); await tick();
    expect(sheet().textContent).toContain("Règles de la Communauté");
    const inp = sheet().querySelector<HTMLInputElement>(".pfield input")!; inp.value = "Tao";
    button(sheet(), "Accepter les règles et continuer").click();
    await new Promise(r => setTimeout(r, 400)); await tick(); await tick();
    expect(calls.some(c => c.method === "POST" && c.url.includes("pub_reviews"))).toBe(true);
    expect(st.myReviews()[0].pub).toBe(true);
  });

  it("modérateur : bouton « Modération » et file des signalements", async () => {
    acc.user = {id: ME, email: ""};
    route = c => {
      if (c.url.includes("pub_admins")) return [200, [{user_id: ME}]];
      if (c.url.includes("pub_profiles")) return [200, [prof(ME, "Tao")]];
      if (c.url.includes("mod_queue")) return [200, [{kind: "review", target: "r1", author: BEA, pseudo: "Bea", artist: "A", title: "T", track: null, body: "spam spam", hidden: true, reports: 3, reasons: ["spam"], last_at: "2026-12-04T10:00:00Z"}]];
      return [200, []];
    };
    const {V} = await screen(); await tick(); await tick(); await tick();
    button(V, "Modération").click(); await tick(); await tick();
    expect(sheet().textContent).toContain("3 signalements · Spam ou pub · masqué");
    button(sheet(), "Rétablir").click(); await tick(); await tick();
    expect(calls.some(c => c.url.endsWith("/rpc/mod_set_hidden"))).toBe(true);
  });
});
