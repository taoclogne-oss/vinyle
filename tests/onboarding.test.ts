import {describe, it, expect, beforeEach, afterEach, vi} from "vitest";
/* sans compte configuré (le compte en ligne a ses propres tests : account.test.ts) */
vi.mock("../src/features/account/config", () => ({SUPABASE_URL: "", SUPABASE_KEY: ""}));

/* l'écran d'accueil (une fois), le tuto d'installation, la visite guidée */
const SHELL = `<div id="app"><main id="views"><section class="view on" id="v-atlas"><div class="gholder"></div></section><section class="view" id="v-bac"></section></main>
<div id="mini" hidden></div>
<nav id="tabs">${["atlas", "bac", "deck", "shop", "comm", "coll"].map(v => `<button data-v="${v}"><span>${v}</span></button>`).join("")}</nav>
<div id="scrim"></div><div id="sheet" aria-hidden="true"><div id="sheetin"></div></div><div id="toast"></div></div>`;
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15";

async function fresh() {
  vi.resetModules();
  document.body.innerHTML = SHELL;
  const st = await import("../src/core/store");
  const inst = await import("../src/features/onboarding/install");
  const tour = await import("../src/features/onboarding/tour");
  const wel = await import("../src/features/onboarding/welcome");
  const {NAV} = await import("../src/app/nav");
  const go: string[] = []; let view = "atlas";
  NAV.view = () => view; NAV.go = (v: string) => { go.push(v); view = v; };
  document.querySelectorAll<HTMLButtonElement>("#tabs button").forEach(b => b.addEventListener("click", () => NAV.go(b.dataset.v!)));   // comme les onglets de l'app
  return {st, inst, tour, wel, go};
}
const onb = () => JSON.parse(localStorage.getItem("ph17:onboarding") || "null");
const button = (root: ParentNode, txt: string) => [...root.querySelectorAll<HTMLButtonElement>("button")].find(b => b.textContent === txt)!;
const txt = (n: Element | null) => (n?.textContent || "").replace(/ /g, " ");   // espaces insécables françaises → espaces
const sheetText = () => txt(document.getElementById("sheetin"));
/** se présenter comme un téléphone (agent utilisateur, écrans tactiles) */
function phone(ua: string, touch = 5) {
  Object.defineProperty(navigator, "userAgent", {value: ua, configurable: true});
  Object.defineProperty(navigator, "maxTouchPoints", {value: touch, configurable: true});
}

beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); });
afterEach(() => {
  vi.useRealTimers(); vi.unstubAllGlobals();
  delete (navigator as unknown as Record<string, unknown>).userAgent; delete (navigator as unknown as Record<string, unknown>).maxTouchPoints;
});

describe("installation sur l'écran d'accueil", () => {
  it("reconnaît iPhone, iPad (il se présente comme un Mac tactile), Android et ordinateur", async () => {
    const {inst} = await fresh();
    expect(inst.platformOf(IPHONE)).toBe("ios");
    expect(inst.platformOf(MAC, 5)).toBe("ios");
    expect(inst.platformOf(MAC, 0)).toBe("other");
    expect(inst.platformOf(ANDROID)).toBe("android");
    expect(inst.platformOf("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36")).toBe("other");
  });

  it("les étapes suivent les libellés du téléphone (Safari : Partager › Sur l'écran d'accueil › Ajouter ; Chrome : ⋮ › Installer)", async () => {
    const {inst} = await fresh();
    const ios = inst.installSteps("ios").map(s => s.text), and = inst.installSteps("android").map(s => s.text);
    expect(ios).toHaveLength(3); expect(and).toHaveLength(3);
    expect(ios[0]).toMatch(/Partager/); expect(ios[0]).toMatch(/•••/);
    expect(ios[1]).toMatch(/« Sur l'écran d'accueil »/); expect(ios[2]).toMatch(/« Ajouter »/);
    expect(and[0]).toMatch(/⋮/); expect(and[1]).toMatch(/« Installer l'application »/);
  });

  it("app déjà ouverte depuis l'écran d'accueil : rien à proposer, le tuto le dit", async () => {
    const {inst} = await fresh();
    phone(IPHONE);
    expect(inst.canOfferInstall()).toBe(true);
    vi.stubGlobal("matchMedia", (q: string) => ({matches: q.includes("standalone"), media: q, addEventListener() {}, removeEventListener() {}}));
    expect(inst.isStandalone()).toBe(true);
    expect(inst.canOfferInstall()).toBe(false);
    expect(inst.installView().querySelector(".inst-ok")!.textContent).toMatch(/C'est fait/);
  });

  it("le tuto : onglets iPhone / Android, 3 étapes ; sur iPhone avec des données, il prévient de la mémoire séparée", async () => {
    localStorage.setItem("ph17:heart", JSON.stringify([{id: "x", t: "Timely!!", a: "Anri", tr: null, at: 1}]));
    const {inst} = await fresh();
    phone(IPHONE);
    inst.openInstall();
    const sh = document.getElementById("sheetin")!;
    expect(sheetText()).toContain("Installer Tuneaway");
    expect(sh.querySelector(".inst-seg button.on")!.textContent).toBe("iPhone");
    expect(sh.querySelectorAll(".inst-steps li")).toHaveLength(3);
    expect(sh.querySelector(".inst-more .note")!.textContent).toMatch(/sa propre mémoire/);
    button(sh, "Android").click();
    expect(sh.querySelector(".inst-seg button.on")!.textContent).toBe("Android");
    expect(sh.querySelector(".inst-steps")!.textContent).toMatch(/Chrome/);
    expect(sh.querySelector(".inst-more .note")).toBeNull();
  });
});

describe("typographie française", () => {
  it("pas de retour à la ligne juste après « ni avant » : ; ? ! (espace insécable)", async () => {
    vi.resetModules();
    const {nb} = await import("../src/i18n/i18n");
    expect(nb("Touche « Ajouter » : Tuneaway ? Oui !")).toBe("Touche « Ajouter » : Tuneaway ? Oui !");
    expect(nb("Tap “Add”: Tuneaway")).toBe("Tap “Add”: Tuneaway");                  // l'anglais ne change pas
  });
});

describe("écran d'accueil (premier lancement)", () => {
  it("s'affiche une fois : la langue tout en haut, « Commencer » enregistre le choix, puis la visite est proposée (passer = « skipped »)", async () => {
    const {wel} = await fresh();
    expect(wel.needsWelcome()).toBe(true);
    let closed = 0;
    wel.showWelcome({onClose: () => closed++});
    const w = document.querySelector<HTMLElement>(".welcome")!;
    expect(w.parentElement!.id).toBe("app");                                  // sous le toast (un « hors ligne » reste visible)
    expect(w.getAttribute("role")).toBe("dialog");
    expect(w.querySelector(".vhead + .w-lab + .langs")).not.toBeNull();       // le sélecteur de langue en haut
    expect(w.querySelectorAll(".lang")).toHaveLength(6);
    expect(w.querySelectorAll(".w-list li")).toHaveLength(3);
    expect(txt(w)).toContain("10 scènes signées");
    expect(document.getElementById("tabs")!.inert).toBe(true);               // l'app dessous est hors d'atteinte
    expect(txt(w)).not.toMatch(/Créer un compte|Se connecter/);        // le compte arrive au lot 4
    button(w, "Commencer").click();                                           // ordinateur : pas de proposition d'installation
    await vi.advanceTimersByTimeAsync(300);
    expect(onb()).toMatchObject({seen: true});
    expect(localStorage.getItem("ph17:lang")).toBe('"fr"');
    expect(closed).toBe(1);
    expect(document.querySelector(".welcome")).toBeNull();
    expect(document.getElementById("tabs")!.inert).toBe(false);
    expect(sheetText()).toContain("On fait le tour ?");
    const sh = document.getElementById("sheetin")!;
    expect(button(sh, "Faire la visite guidée")).toBeTruthy();
    button(sh, "Passer et explorer librement").click();
    expect(onb()).toMatchObject({seen: true, tour: "skipped"});
    expect(document.querySelector(".tour")).toBeNull();
  });

  it("changer de langue traduit tout l'écran d'accueil aussitôt, et ce choix est gardé", async () => {
    vi.useRealTimers();                                                       // le dictionnaire se charge pour de vrai
    const {wel} = await fresh();
    wel.showWelcome();
    const w = document.querySelector<HTMLElement>(".welcome")!;
    [...w.querySelectorAll<HTMLButtonElement>(".lang")].find(b => b.lang === "en")!.click();
    await vi.waitFor(() => expect(txt(w)).toContain("Get started"), {timeout: 5000});
    expect(txt(w)).toContain("Welcome");
    expect(w.querySelector(".lang.on")!.getAttribute("lang")).toBe("en");
    expect(localStorage.getItem("ph17:lang")).toBe('"en"');
    button(w, "Get started").click();
    await vi.waitFor(() => expect(document.querySelector(".welcome")).toBeNull(), {timeout: 2000});
    expect(onb()).toMatchObject({seen: true});
    expect(localStorage.getItem("ph17:lang")).toBe('"en"');
  });

  it("déjà passé : il ne revient pas", async () => {
    localStorage.setItem("ph17:onboarding", JSON.stringify({seen: true, at: 1, install: null, tour: "skipped"}));
    const {wel} = await fresh();
    expect(wel.needsWelcome()).toBe(false);
  });

  it("sur iPhone : « Installer Tuneaway ? » → tuto pas à pas, ou « Plus tard »", async () => {
    const {wel} = await fresh();
    phone(IPHONE);
    wel.showWelcome();
    let w = document.querySelector<HTMLElement>(".welcome")!;
    button(w, "Commencer").click();
    expect(txt(w)).toContain("Tu veux installer Tuneaway sur ton écran d'accueil comme une vraie application ?");
    button(w, "Voir le tuto d'installation").click();
    expect(onb()).toMatchObject({seen: true, install: "tuto"});
    expect(w.querySelectorAll(".inst-steps li")).toHaveLength(3);
    expect(w.querySelector(".inst-seg button.on")!.textContent).toBe("iPhone");
    button(w, "C'est fait").click();
    await vi.advanceTimersByTimeAsync(300);
    expect(document.querySelector(".welcome")).toBeNull();
    expect(sheetText()).toContain("On fait le tour ?");

    /* autre lancement : « Plus tard » */
    localStorage.clear();
    const f2 = await fresh(); phone(IPHONE);
    f2.wel.showWelcome();
    w = document.querySelector<HTMLElement>(".welcome")!;
    button(w, "Commencer").click();
    button(w, "Plus tard").click();
    expect(onb()).toMatchObject({seen: true, install: "later"});
  });
});

describe("visite guidée", () => {
  it("tant que l'élément n'est pas touché, lui seul répond ; touché, une bulle explique ; « Quitter le tuto » arrête", async () => {
    const {tour, go} = await fresh();
    tour.startTour();
    const card = () => document.querySelector<HTMLElement>(".tour-card")!;
    expect(tour.tourOn()).toBe(true);
    expect(txt(card())).toContain("Visite guidée · 1/5");
    expect(txt(card())).toContain("Touche le globe");
    expect(card().classList.contains("top")).toBe(true);                      // le globe occupe l'écran : la bulle en haut
    document.querySelector<HTMLButtonElement>('#tabs button[data-v="shop"]')!.click();   // ailleurs : rien ne se passe
    expect(go).not.toContain("shop");
    document.querySelector<HTMLElement>(".gholder")!.click();                 // le globe touché pour de vrai
    expect(txt(card())).toContain("La carte des genres");
    expect(txt(card())).toContain("Avion");
    expect(txt(card())).not.toMatch(/taxi/i);
    button(card(), "Suivant").click();
    expect(txt(card())).toContain("Touche « Bac »");
    document.querySelector<HTMLButtonElement>('#tabs button[data-v="coll"]')!.click();   // pas le bon onglet : bloqué
    expect(go).not.toContain("coll");
    document.querySelector<HTMLButtonElement>('#tabs button[data-v="bac"]')!.click();    // le bon : l'écran s'ouvre vraiment
    expect(go).toContain("bac");
    expect(txt(card())).toContain("Le bac à vinyles");
    button(card(), "Quitter le tuto").click();
    expect(document.querySelector(".tour")).toBeNull();
    expect(tour.tourOn()).toBe(false);
    expect(onb()).toMatchObject({tour: "left"});
    expect(document.getElementById("toast")!.textContent).toMatch(/Collection › Réglages/);
    document.querySelector<HTMLButtonElement>('#tabs button[data-v="shop"]')!.click();   // tout répond de nouveau
    expect(go).toContain("shop");
  });

  it("parcours complet : globe, bac, platine, shop, collection → « Terminer » ; Échap quitte", async () => {
    const {tour} = await fresh();
    tour.startTour();
    const card = () => document.querySelector<HTMLElement>(".tour-card")!;
    document.querySelector<HTMLElement>(".gholder")!.click();
    for (const v of ["bac", "deck", "shop", "coll"]) {
      button(card(), "Suivant").click();
      document.querySelector<HTMLButtonElement>(`#tabs button[data-v="${v}"]`)!.click();
    }
    expect(txt(card())).toContain("Visite guidée · 5/5");
    expect(txt(card())).toContain("Tes coups de cœur");
    button(card(), "Terminer").click();
    expect(onb()).toMatchObject({tour: "done"});
    expect(document.querySelector(".tour")).toBeNull();

    tour.startTour();
    document.dispatchEvent(new KeyboardEvent("keydown", {key: "Escape"}));
    expect(document.querySelector(".tour")).toBeNull();
    expect(onb()).toMatchObject({tour: "left"});
  });

  it("élément absent : la bulle explique directement (jamais bloqué)", async () => {
    const {tour} = await fresh();
    document.querySelector(".gholder")!.remove();
    tour.startTour();
    expect(document.querySelector(".tour-card")!.textContent).toContain("La carte des genres");
    tour.stopTour();
    expect(document.querySelector(".tour")).toBeNull();
  });
});
