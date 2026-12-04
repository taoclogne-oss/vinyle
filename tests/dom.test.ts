import {describe, it, expect, beforeEach, vi, afterEach} from "vitest";
import {openSheet, closeSheet, sheetIsOpen, sheetDrag, sheetDismiss, infoNote, emptyState, el, ICON} from "../src/core/dom";

const SHELL = `<div id="scrim"></div><div id="sheet" aria-hidden="true"><div id="sheetin"></div></div>`;
beforeEach(() => { document.body.innerHTML = SHELL; vi.useFakeTimers({toFake: ["setTimeout", "clearTimeout", "Date", "performance"]}); });
afterEach(() => vi.useRealTimers());

describe("fiches qui montent du bas : elles suivent le doigt", () => {
  it("vers le bas 1:1 ; vers le haut, élastique (de plus en plus dur, jamais plus de quelques pixels)", () => {
    expect(sheetDrag(120, 500)).toBe(120);
    const up = sheetDrag(-200, 500); expect(up).toBeLessThan(0); expect(up).toBeGreaterThan(-40);
    expect(Math.abs(sheetDrag(-400, 500))).toBeGreaterThan(Math.abs(up));                  // continue de résister
  });
  it("se ferme si on la descend assez, ou d'un coup rapide ; un petit glissement lent la laisse en place", () => {
    expect(sheetDismiss(170, 900, 600)).toBe(true);                                       // descendue de plus de 160 px
    expect(sheetDismiss(60, 90, 600)).toBe(true);                                         // coup rapide (0,67 px/ms)
    expect(sheetDismiss(60, 900, 600)).toBe(false);                                       // lent et court
    expect(sheetDismiss(15, 10, 600)).toBe(false);                                        // simple frôlement
  });
  it("pendant le geste : pas d'animation qui traîne, la fiche et le voile suivent ; au lâcher rapide elle se ferme", async () => {
    openSheet(el("p", "", "Contenu"));
    const s = document.getElementById("sheet")!, scrim = document.getElementById("scrim")!, grab = s.querySelector<HTMLElement>(".grab")!;
    const ev = (t: string, y: number, id = 1) => grab.dispatchEvent(new PointerEvent(t, {bubbles: true, clientY: y, pointerId: id}));
    ev("pointerdown", 100);
    expect(s.classList.contains("drag")).toBe(true); expect(scrim.classList.contains("drag")).toBe(true);
    await vi.advanceTimersByTimeAsync(40); ev("pointermove", 160);
    expect(s.style.transform).toMatch(/^translate(Y\(|\(-50%,)60px\)$/);                // collée au doigt (grand écran : centrée)
    ev("pointerdown", 400, 2);                                                            // 2e doigt : ignoré
    ev("pointerup", 160);
    expect(s.classList.contains("drag")).toBe(false); expect(s.style.transform).toBe("");
    expect(sheetIsOpen()).toBe(false);                                                    // 60 px en 40 ms : fermée
  });
  it("un petit glissement lent la laisse ouverte (elle revient en place)", async () => {
    openSheet(el("p", "", "Contenu"));
    const grab = document.querySelector<HTMLElement>("#sheet .grab")!;
    const ev = (t: string, y: number) => grab.dispatchEvent(new PointerEvent(t, {bubbles: true, clientY: y, pointerId: 1}));
    ev("pointerdown", 100); await vi.advanceTimersByTimeAsync(700); ev("pointermove", 140); ev("pointerup", 140);
    expect(sheetIsOpen()).toBe(true);
    closeSheet();
  });
});

describe("briques communes", () => {
  it("explication discrète : une ligne, et le texte complet d'un appui", () => {
    const n = infoNote("Court.", "Le texte complet."); document.body.appendChild(n);
    const more = n.querySelector<HTMLElement>(".note-more")!, b = n.querySelector<HTMLButtonElement>(".note-b")!;
    expect(b.textContent).toContain("Court."); expect(more.hidden).toBe(true);
    b.click(); expect(more.hidden).toBe(false); expect(n.classList.contains("open")).toBe(true);
    b.click(); expect(more.hidden).toBe(true);
  });
  it("état vide : icône, titre, phrase et bouton au même endroit partout", () => {
    const e = emptyState({icon: ICON.heart, title: "Titre", text: "Phrase", action: el("button", "big", "Action"), cls: "x"});
    expect(e.className).toBe("es x");
    expect(e.querySelector("svg")).not.toBeNull(); expect(e.querySelector("b")!.textContent).toBe("Titre");
    expect(e.querySelector("p")!.textContent).toBe("Phrase"); expect(e.querySelector(".big")!.textContent).toBe("Action");
  });
});

describe("sécurité des liens (audit 04/12/2026)", () => {
  it("un lien n'accepte que https/http : jamais javascript: ni data:", async () => {
    const {link, safeHref} = await import("../src/core/dom");
    expect(link("", "ok", "https://fr.wikipedia.org/wiki/Jazz").getAttribute("href")).toBe("https://fr.wikipedia.org/wiki/Jazz");
    for (const bad of ["javascript:alert(1)", " JavaScript:alert(1)", "data:text/html,<b>x</b>", "vbscript:x", "//evil.example", ""]) {
      expect(link("", "x", bad).hasAttribute("href"), bad).toBe(false);
      expect(safeHref(bad)).toBeNull();
    }
    expect(link("", "x", "https://a.b/c").rel).toContain("noopener");
  });
});
