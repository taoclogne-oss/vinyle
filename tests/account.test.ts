import {describe, it, expect, beforeEach, afterEach, vi} from "vitest";
import {db, resetDB} from "./fixtures/fake-supabase";

/* compte en ligne (lot 4) : un faux Supabase (mêmes règles : chacun ne touche que SA ligne).
   « Un autre appareil » = mémoire du téléphone vidée + modules rechargés ; le serveur, lui, reste. */
vi.mock("@supabase/supabase-js", () => import("./fixtures/fake-supabase"));
vi.mock("../src/features/account/config", () => ({SUPABASE_URL: "https://test.supabase.co", SUPABASE_KEY: "sb_publishable_test"}));

const SHELL = `<div id="app"><main id="views"><section class="view on" id="v-atlas"><div class="gholder"></div></section></main>
<div id="mini" hidden></div>
<nav id="tabs">${["atlas", "bac", "deck", "shop", "comm", "coll"].map(v => `<button data-v="${v}"><span>${v}</span></button>`).join("")}</nav>
<div id="scrim"></div><div id="sheet" aria-hidden="true"><div id="sheetin"></div></div><div id="toast"></div></div>`;
const MAIL = "disquaire@exemple.fr", PASS = "platine-33-tours";

async function fresh() {
  vi.resetModules();
  document.body.innerHTML = SHELL;
  const st = await import("../src/core/store");
  const acc = await import("../src/features/account/account");
  const ui = await import("../src/features/account/ui-account");
  const reloads: number[] = []; acc._setReload(() => { reloads.push(1); });
  return {st, acc, ui, reloads};
}
/** un autre téléphone : sa mémoire est vide, le serveur garde tout */
async function otherDevice() { localStorage.clear(); sessionStorage.clear(); return fresh(); }
const button = (root: ParentNode, txt: string) => [...root.querySelectorAll<HTMLButtonElement>("button")].find(b => b.textContent === txt)!;
const txt = (n: Element | null) => (n?.textContent || "").replace(/ /g, " ");
const sheetText = () => txt(document.getElementById("sheetin"));
const backup = (id = "u1") => db.backups.get(id) as {rev: number; format: string; data: string; device: string} | undefined;
const copyOf = async (acc: {unpack: (f: string, d: string) => Promise<string>}, id = "u1") => { const b = backup(id)!; return JSON.parse(await acc.unpack(b.format, b.data)) as Record<string, unknown>; };

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); resetDB(); });
afterEach(() => { vi.useRealTimers(); });

describe("compte : création, réglages, copie", () => {
  it("créer un compte : session hors des clés ph17:, réglages envoyés, copie de la collection envoyée", async () => {
    const {st, acc} = await fresh();
    st.newCrate("Jazz dimanche matin"); st.saveOnb({seen: true, at: 1});
    localStorage.setItem("ph17:lang", JSON.stringify("fr")); localStorage.setItem("ph17:resume", JSON.stringify({i: 0, t: 12}));
    localStorage.setItem("ph17:vinyl-style", JSON.stringify({finish: "opaque", primaryColor: "#6B1626", secondaryColor: "#F4F4F5", opacity: 1}));
    const r = await acc.signUp(MAIL, PASS);
    expect(r).toEqual({ok: true, fresh: true, tutorialSeen: false});
    expect(localStorage.getItem("ph17auth:session")).toBeTruthy();
    expect(Object.keys(st.exportData().data).filter(k => /auth|sync/.test(k))).toEqual([]);     // jamais dans un fichier exporté
    expect(db.profiles.get("u1")).toMatchObject({lang: "fr", tutorial_seen: false, is_first_login: true, vinyl_style: {finish: "opaque", primaryColor: "#6B1626"}});
    expect(await acc.settle("auto")).toBe("done");
    expect(backup()!.rev).toBe(1);
    const copy = await copyOf(acc);
    expect(copy["ph17:crates"]).toHaveLength(1);
    ["ph17:lang", "ph17:onboarding", "ph17:vinyl-style", "ph17:resume"].forEach(k => expect(copy[k]).toBeUndefined());
    expect(acc.accountState().status).toBe("ok");
  });

  it("la compression aller-retour rend le même texte (ou du texte brut si le navigateur ne compresse pas)", async () => {
    const {acc} = await fresh();
    const json = JSON.stringify({"ph17:log": Array.from({length: 200}, (_, i) => ({k: "disque " + i, t: i}))});
    const p = await acc.pack(json);
    expect(["gzip", "json"]).toContain(p.format);
    expect(await acc.unpack(p.format, p.data)).toBe(json);
  });

  it("un changement de collection part une fois, ~15 s après le dernier geste ; la mémoire du Bac ne déclenche rien seule", async () => {
    const {st, acc} = await fresh();
    st.newCrate("Premier bac");
    await acc.signUp(MAIL, PASS); await acc.settle("auto");
    expect(backup()!.rev).toBe(1);
    vi.useFakeTimers();
    st.markSeen({a: "Tatsuro Yamashita", t: "For You"});
    expect(acc.accountState().status).toBe("ok");
    st.newCrate("City pop"); await vi.advanceTimersByTimeAsync(5000); st.newCrate("Soul");
    expect(acc.accountState().status).toBe("wait");
    await vi.advanceTimersByTimeAsync(14000);
    expect(backup()!.rev).toBe(1);                               // 15 s après le DERNIER changement : pas encore
    await vi.advanceTimersByTimeAsync(2000);
    await vi.waitFor(() => expect(backup()!.rev).toBe(2));       // (la compression travaille hors minuteries)
    vi.useRealTimers();
    const copy = await copyOf(acc);
    expect(copy["ph17:crates"]).toHaveLength(3);
    expect(copy["ph17:seen"]).toBeTruthy();                      // la mémoire du Bac voyage avec le reste
    expect(acc.accountState().status).toBe("ok");
  });

  it("langue, pressage et visite guidée partent aussitôt dans les réglages du compte", async () => {
    const {st, acc} = await fresh();
    await acc.signUp(MAIL, PASS);
    const {setLang} = await import("../src/i18n/i18n");
    await setLang("it");
    await vi.waitFor(() => expect(db.profiles.get("u1")!.lang).toBe("it"));
    const {saveVinyl, VINYL_DEFAULT} = await import("../src/features/platine/vinyl-style");
    saveVinyl({...VINYL_DEFAULT, finish: "opaque", primaryColor: "#6B1626"});
    await vi.waitFor(() => expect(db.profiles.get("u1")!.vinyl_style).toMatchObject({finish: "opaque", primaryColor: "#6B1626"}));
    st.saveOnb({tour: "done"});
    await vi.waitFor(() => expect(db.profiles.get("u1")).toMatchObject({tutorial_seen: true, is_first_login: false}));
    await setLang("fr");
  });
});

describe("compte : un autre appareil", () => {
  it("connexion sur un téléphone neuf : la langue et le pressage du compte s'appliquent, la collection revient (l'app se recharge)", async () => {
    let d = await fresh();
    d.st.newCrate("Bossa nova"); d.st.newCrate("Rai");
    await d.acc.signUp(MAIL, PASS); await d.acc.settle("auto");
    Object.assign(db.profiles.get("u1")!, {lang: "es", vinyl_style: {finish: "crystal", primaryColor: "#BFE3E6", secondaryColor: "#F4F4F5", opacity: 0.6}, tutorial_seen: true});
    d = await otherDevice();
    const r = await d.acc.signIn(MAIL, PASS);
    expect(r).toEqual({ok: true, fresh: false, tutorialSeen: true});
    expect(JSON.parse(localStorage.getItem("ph17:lang")!)).toBe("es");                       // ph17:lang mis à jour
    expect(JSON.parse(localStorage.getItem("ph17:vinyl-style")!)).toMatchObject({finish: "crystal"});
    expect(JSON.parse(localStorage.getItem("ph17:onboarding")!)).toMatchObject({tour: "done"});
    expect(await d.acc.settle("auto")).toBe("reload");
    expect(d.reloads).toHaveLength(1);
    expect(JSON.parse(localStorage.getItem("ph17:crates")!)).toHaveLength(2);
    expect(sessionStorage.getItem("ph17auth:restored")).toBe("1");
    const {setLang} = await import("../src/i18n/i18n"); await setLang("fr");
  });

  it("ce téléphone a déjà ses propres disques : on te demande ; « celle de ce téléphone » remplace la copie du compte", async () => {
    let d = await fresh();
    d.st.newCrate("Copie du compte"); await d.acc.signUp(MAIL, PASS); await d.acc.settle("auto");
    d = await otherDevice();
    d.st.newCrate("Ici 1"); d.st.newCrate("Ici 2");
    await d.acc.signIn(MAIL, PASS);
    const done = d.acc.settle("auto");
    await vi.waitFor(() => expect(sheetText()).toContain("Quelle collection garder ?"));
    expect(sheetText()).toContain("1 bac"); expect(sheetText()).toContain("2 bacs");
    [...document.querySelectorAll<HTMLButtonElement>(".acc-opt")].find(b => txt(b).startsWith("Celle de ce téléphone"))!.click();
    expect(await done).toBe("done");
    expect(backup()!.rev).toBe(2);
    expect(((await copyOf(d.acc))["ph17:crates"] as {name: string}[]).map(c => c.name)).toEqual(["Ici 2", "Ici 1"]);
    expect(d.reloads).toHaveLength(0);
  });

  it("« celle du compte » remplace les données de ce téléphone (réglages gardés) puis recharge", async () => {
    let d = await fresh();
    d.st.newCrate("Du compte"); await d.acc.signUp(MAIL, PASS); await d.acc.settle("auto");
    d = await otherDevice();
    d.st.newCrate("Ici"); d.st.saveOnb({seen: true, at: 1});
    await d.acc.signIn(MAIL, PASS);
    const done = d.acc.settle("auto");
    await vi.waitFor(() => expect(document.querySelectorAll(".acc-opt")).toHaveLength(2));
    [...document.querySelectorAll<HTMLButtonElement>(".acc-opt")].find(b => txt(b).startsWith("Celle du compte"))!.click();
    expect(await done).toBe("reload");
    expect((JSON.parse(localStorage.getItem("ph17:crates")!) as {name: string}[]).map(c => c.name)).toEqual(["Du compte"]);
    expect(JSON.parse(localStorage.getItem("ph17:onboarding")!)).toMatchObject({seen: true});       // propre à l'appareil : gardé
  });

  it("deux appareils connectés en même temps : un envoi refusé ne remplace rien, la question attend ta réponse", async () => {
    const d = await fresh();
    d.st.newCrate("A"); await d.acc.signUp(MAIL, PASS); await d.acc.settle("auto");
    Object.assign(backup()!, {rev: 2, format: "json", data: JSON.stringify({"ph17:crates": [{id: "x", name: "B", by: "", items: []}]})});   // l'autre appareil est passé
    vi.useFakeTimers();
    d.st.newCrate("A2");
    await vi.advanceTimersByTimeAsync(16000);
    vi.useRealTimers();
    await vi.waitFor(() => expect(sheetText()).toContain("Quelle collection garder ?"));
    button(document.getElementById("sheetin")!, "Plus tard").click();
    await vi.waitFor(() => expect(d.acc.accountState().status).toBe("conflict"));
    expect(backup()!.rev).toBe(2);                                                                   // rien n'a été écrasé
    expect(JSON.parse(backup()!.data)["ph17:crates"][0].name).toBe("B");
  });

  it("au démarrage : la copie plus récente d'un autre appareil revient sans rien demander si rien n'a changé ici", async () => {
    let d = await fresh();
    d.st.newCrate("Vieux"); await d.acc.signUp(MAIL, PASS); await d.acc.settle("auto");
    Object.assign(backup()!, {rev: 2, format: "json", data: JSON.stringify({"ph17:crates": [{id: "n", name: "Nouveau", by: "", items: []}]})});
    d = await fresh();                                                                               // même téléphone, l'app redémarre
    await d.acc.initAccount();
    expect(d.reloads).toHaveLength(1);
    expect((JSON.parse(localStorage.getItem("ph17:crates")!) as {name: string}[])[0].name).toBe("Nouveau");
  });

  it("un lien reçu à l'ouverture n'est jamais recouvert : la mise à jour attend", async () => {
    let d = await fresh();
    d.st.newCrate("Vieux"); await d.acc.signUp(MAIL, PASS); await d.acc.settle("auto");
    Object.assign(backup()!, {rev: 2, format: "json", data: JSON.stringify({"ph17:crates": []})});
    d = await fresh();
    await d.acc.initAccount({quiet: true});
    expect(d.reloads).toHaveLength(0);
    expect(d.acc.accountState().status).toBe("behind");
    expect(sheetText()).toBe("");
  });
});

describe("compte : erreurs, déconnexion, suppression", () => {
  it("messages lisibles : e-mail déjà pris, mauvais mot de passe, serveur injoignable (l'app continue)", async () => {
    const {acc} = await fresh();
    await acc.signUp(MAIL, PASS); await acc.signOut();
    expect(await acc.signUp(MAIL, PASS)).toEqual({ok: false, why: "Un compte existe déjà avec cet e-mail : connecte-toi."});
    expect(await acc.signIn(MAIL, "pas-le-bon")).toEqual({ok: false, why: "E-mail ou mot de passe incorrect."});
    db.down = true;
    const r = await acc.signIn(MAIL, PASS);
    expect(r.ok).toBe(false); expect(!r.ok && r.why).toMatch(/ne répond pas/);
    expect(acc.accountUser()).toBeNull();
  });

  it("confirmation par e-mail restée active dans Supabase : on le dit au lieu de faire semblant", async () => {
    const {acc} = await fresh();
    db.confirm = true;
    expect(await acc.signUp(MAIL, PASS)).toEqual({ok: false, why: "Confirme ton compte avec l'e-mail reçu, puis connecte-toi."});
  });

  it("se déconnecter garde tout sur le téléphone ; supprimer le compte efface le compte, ses réglages et sa copie", async () => {
    const {st, acc} = await fresh();
    st.newCrate("À garder"); await acc.signUp(MAIL, PASS); await acc.settle("auto");
    await acc.signOut();
    expect(localStorage.getItem("ph17auth:session")).toBeNull();
    expect(acc.accountUser()).toBeNull();
    expect(JSON.parse(localStorage.getItem("ph17:crates")!)).toHaveLength(1);
    await acc.signIn(MAIL, PASS); await acc.settle("auto");
    expect(await acc.deleteAccount()).toEqual({ok: true});
    expect(db.users.size).toBe(0); expect(db.profiles.size).toBe(0); expect(db.backups.size).toBe(0);
    expect(localStorage.getItem("ph17auth:session")).toBeNull(); expect(localStorage.getItem("ph17auth:sync")).toBeNull();
    expect(JSON.parse(localStorage.getItem("ph17:crates")!)).toHaveLength(1);
  });

  it("sans compte ouvert au démarrage : la bibliothèque Supabase n'est même pas chargée", async () => {
    const {acc} = await fresh();
    await acc.initAccount();
    expect(db.created).toBe(0);
  });
});

describe("compte : les écrans", () => {
  it("accueil : Créer un compte / Se connecter / Continuer sans compte ; le formulaire vérifie avant d'envoyer, puis la visite est proposée", async () => {
    const {st} = await fresh();
    const wel = await import("../src/features/onboarding/welcome");
    wel.showWelcome();
    const w = document.querySelector<HTMLElement>(".welcome")!;
    ["Créer un compte", "Se connecter", "Continuer sans compte"].forEach(b => expect(button(w, b)).toBeTruthy());
    button(w, "Créer un compte").click();
    const form = w.querySelector<HTMLFormElement>("form.acc-form")!;
    const [em, pw] = [...form.querySelectorAll("input")];
    expect(em.type).toBe("email"); expect(pw.autocomplete).toBe("new-password");
    em.value = "pas-un-email"; pw.value = PASS; form.requestSubmit();
    expect(txt(form.querySelector(".acc-err"))).toBe("Cet e-mail ne semble pas valide.");
    em.value = MAIL; pw.value = "court"; form.requestSubmit();
    expect(txt(form.querySelector(".acc-err"))).toBe("Mot de passe trop court : au moins 8 caractères.");
    expect(db.users.size).toBe(0);                                                                  // rien n'est parti
    pw.value = PASS; form.requestSubmit();
    expect(txt(form.querySelector(".acc-err"))).toBe("Coche la case pour créer ton compte.");         // 15 ans + conditions : case obligatoire
    expect(db.users.size).toBe(0);
    const chk = form.querySelector<HTMLButtonElement>(".acc-check")!;
    expect(chk.getAttribute("role")).toBe("checkbox"); expect(chk.getAttribute("aria-checked")).toBe("false");
    chk.click(); expect(chk.getAttribute("aria-checked")).toBe("true");
    form.requestSubmit();
    await vi.waitFor(() => expect(document.querySelector(".welcome")).toBeNull());
    expect(db.users.size).toBe(1);
    expect(st.ONB.seen).toBe(true);
    await vi.waitFor(() => expect(sheetText()).toContain("On fait le tour ?"));
  });

  it("Réglages › Compte : se connecter (fiche), puis e-mail, état de la copie, déconnexion et suppression confirmée", async () => {
    const {acc, ui} = await fresh();
    await acc.signUp(MAIL, PASS); await acc.signOut();
    let box = document.createElement("div"); ui.drawAccount(box);
    expect(txt(box)).toContain("Retrouve tes réglages et ta collection sur tous tes appareils.");
    button(box, "Se connecter").click();
    const form = document.querySelector<HTMLFormElement>("#sheetin form.acc-form")!;
    const [em, pw] = [...form.querySelectorAll("input")];
    expect(pw.autocomplete).toBe("current-password");
    em.value = MAIL; pw.value = PASS; form.requestSubmit();
    await vi.waitFor(() => expect(txt(document.getElementById("toast"))).toBe("Connecté"));
    expect(acc.accountUser()?.email).toBe(MAIL);
    box = document.createElement("div"); ui.drawAccount(box);
    expect(txt(box)).toContain(MAIL); expect(txt(box)).toContain("Copie de tes données");
    button(box, "Supprimer").click();
    expect(sheetText()).toContain("Supprimer ton compte ?");
    button(document.getElementById("sheetin")!, "Supprimer définitivement").click();
    await vi.waitFor(() => expect(acc.accountUser()).toBeNull());
    expect(db.users.size).toBe(0);
    expect(txt(document.getElementById("toast"))).toBe("Compte supprimé · tes données restent sur ce téléphone");
  });
});

describe("compte non configuré", () => {
  it("sans adresse de projet : aucun bouton de compte, aucune connexion à Supabase, l'accueil garde « Commencer »", async () => {
    vi.doMock("../src/features/account/config", () => ({SUPABASE_URL: "", SUPABASE_KEY: ""}));
    try {
      localStorage.setItem("ph17auth:session", "{}");
      const {acc, ui} = await fresh();
      expect(acc.accountReady()).toBe(false);
      await acc.initAccount();
      expect(db.created).toBe(0);
      const box = document.createElement("div"); ui.drawAccount(box);
      expect(box.childElementCount).toBe(0);
      const wel = await import("../src/features/onboarding/welcome");
      wel.showWelcome();
      expect(button(document.querySelector(".welcome")!, "Commencer")).toBeTruthy();
      expect(button(document.querySelector(".welcome")!, "Créer un compte")).toBeUndefined();
    } finally { vi.doMock("../src/features/account/config", () => ({SUPABASE_URL: "https://test.supabase.co", SUPABASE_KEY: "sb_publishable_test"})); }
  });
});
