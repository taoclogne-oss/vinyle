import {describe, it, expect} from "vitest";
import {captchaKey, mountCaptcha, TURNSTILE_KEY} from "../src/features/account/captcha";

describe("vérification anti-robot (Turnstile)", () => {
  it("vraie clé sur le site publié, clé de test ailleurs", () => {
    expect(captchaKey("taoclogne-oss.github.io")).toBe(TURNSTILE_KEY);
    expect(captchaKey("localhost")).toBe("1x00000000000000000000AA");
    expect(TURNSTILE_KEY).toMatch(/^0x4A/);
  });
  it("dans les tests : rien n'est chargé, pas de jeton, le formulaire continue", async () => {
    const box = document.createElement("div"), c = mountCaptcha(box);
    expect(await c.token()).toBeNull();
    expect(document.querySelector("script[src*='turnstile']")).toBeNull();
  });
});
