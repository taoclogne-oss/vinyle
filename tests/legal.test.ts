import {describe, it, expect, vi} from "vitest";

/* Réglages › Légal : mentions légales, confidentialité, conditions (fiche à 3 onglets) */
const SHELL = `<div id="app"><div id="scrim"></div><div id="sheet" aria-hidden="true"><div id="sheetin"></div></div><div id="toast"></div></div>`;
async function fresh() {
  vi.resetModules();
  document.body.innerHTML = SHELL;
  return await import("../src/features/legal/legal");
}
const txt = (n: Element | null) => (n?.textContent || "").replace(/ /g, " ");
const sheet = () => document.getElementById("sheetin")!;
const button = (root: ParentNode, label: string) => [...root.querySelectorAll<HTMLButtonElement>("button")].find(b => b.textContent === label)!;

describe("pages légales", () => {
  it("Réglages : 3 lignes, chacune ouvre son texte", async () => {
    const lg = await fresh();
    const box = document.createElement("div"), rows: string[] = [];
    lg.drawLegal((title, _sub, control) => { rows.push(title); box.appendChild(control); });
    expect(rows).toEqual(["Mentions légales", "Confidentialité", "Conditions d'utilisation"]);
    (box.querySelectorAll("button")[1] as HTMLButtonElement).click();
    expect(txt(sheet())).toContain("Pas de publicité, pas de pistage");
    expect(sheet().querySelector(".seg .on")?.textContent).toBe("Confidentialité");
  });

  it("mentions : éditeur anonyme (LCEN), hébergeur GitHub, données Supabase dans l'UE ; jamais d'adresse personnelle", async () => {
    const lg = await fresh();
    lg.openLegal("mentions");
    const s = txt(sheet());
    expect(s).toContain("l'éditeur garde l'anonymat");
    expect(s).toContain("GitHub, Inc.");
    expect(s).toContain("Union européenne");
    expect(s).not.toMatch(/@gmail|taoclogne/i);
    expect(lg.CONTACT).not.toMatch(/taoclogne/i);
  });

  it("conditions : 15 ans minimum, masqué après 3 signalements, recours ; contact en attente annoncé honnêtement", async () => {
    const lg = await fresh();
    lg.openLegal("mentions");
    button(sheet(), "Conditions").click();
    const s = txt(sheet());
    expect(s).toContain("15 ans ou plus");
    expect(s).toContain("Après 3 signalements de personnes différentes");
    expect(s).toContain("Contester une décision");
    if (!lg.CONTACT) expect(s).toContain("L'adresse de contact du projet arrive bientôt.");
  });

  it("lien « Contester » sous un contenu masqué : ouvre les conditions sans déclencher la carte", async () => {
    const lg = await fresh();
    const card = document.createElement("div"); let opened = 0; card.addEventListener("click", () => opened++);
    const a = lg.appealLink(); card.appendChild(a); document.body.appendChild(card);
    a.click();
    expect(opened).toBe(0);
    expect(sheet().querySelector(".seg .on")?.textContent).toBe("Conditions");
  });
});
