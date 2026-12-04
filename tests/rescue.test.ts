import {describe, it, expect, beforeEach, vi} from "vitest";
import {appEmpty, reloadOnce, guardBoot} from "../src/app/rescue";

beforeEach(() => { sessionStorage.clear(); document.body.innerHTML = ""; delete (window as {__phonoOK?: boolean}).__phonoOK; });

describe("filet de sécurité : jamais d'écran vide", () => {
  it("repère une interface vide ou absente", () => {
    expect(appEmpty()).toBe(true);
    document.body.innerHTML = `<section id="v-atlas"></section><nav id="tabs"></nav>`;
    expect(appEmpty()).toBe(true);
    document.getElementById("v-atlas")!.append(document.createElement("div"));
    expect(appEmpty()).toBe(false);
  });
  it("relance au plus une fois par minute (jamais de boucle)", () => {
    const reload = vi.fn();
    expect(reloadOnce(1_000_000, reload)).toBe(true);
    expect(reloadOnce(1_030_000, reload)).toBe(false);
    expect(reloadOnce(1_070_000, reload)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });
  it("démarrage réussi : l'app est marquée prête et le message « Relancer » disparaît", async () => {
    const r = document.createElement("div"); r.id = "rescue"; document.body.append(r);
    await guardBoot(() => Promise.resolve());
    expect((window as {__phonoOK?: boolean}).__phonoOK).toBe(true);
    expect(document.getElementById("rescue")).toBeNull();
  });
  it("démarrage raté : le message « Relancer » s'affiche tout de suite", async () => {
    const show = vi.fn(); (window as {__phonoRescue?: () => void}).__phonoRescue = show;
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    await guardBoot(() => { throw new Error("boum"); });
    expect(show).toHaveBeenCalledTimes(1);
    expect((window as {__phonoOK?: boolean}).__phonoOK).toBeUndefined();
    err.mockRestore();
  });
});
