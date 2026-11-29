import {describe, it, expect, beforeEach, afterEach, vi} from "vitest";
import {readFileSync} from "node:fs";
import {join} from "node:path";
import type {Album, Track} from "../src/core/types";

/* Faux élément <audio> : on pilote ses événements comme le ferait Safari sur iPhone. */
class FakeAudio extends EventTarget {
  static last: FakeAudio;
  src = ""; currentTime = 0; duration = NaN; ended = false; preload = ""; playsInline = false;
  constructor() { super(); FakeAudio.last = this; }
  setAttribute() {}
  load() {}
  play() { return Promise.resolve(); }
  pause() {}
  fire(type: string) { this.dispatchEvent(new Event(type)); }
}

const TRACKS: Track[] = Array.from({length: 6}, (_, i) => ({i, n: i + 1, disc: 1, t: "Piste " + (i + 1), ms: 240000, src: "https://audio.test/" + i + ".m4a", id: "t" + i}));
vi.mock("../src/services/data", () => ({
  albumTracks: async () => TRACKS.map(t => ({...t})), refreshTrack: async () => null, forgetTracks: () => {}, srcOf: () => "apple"
}));
const AL: Album = {id: "1", t: "For You", a: "Tatsuro Yamashita"};

beforeEach(() => { localStorage.clear(); vi.stubGlobal("Audio", FakeAudio); });
afterEach(() => vi.unstubAllGlobals());

describe("moteur « extrait 30 s » et reprise sur iPhone", () => {
  it("le son muet de déverrouillage ne consomme plus la position de reprise", async () => {
    localStorage.setItem("ph17:resume", JSON.stringify({al: AL, i: 1, t: 15, side: 0, ctx: null, queue: [], at: Date.now()}));
    vi.resetModules();
    const pl = await import("../src/features/platine/player");
    const au = FakeAudio.last;
    await pl.restore();
    expect(pl.P.pendingSeek).toBe(15);

    document.dispatchEvent(new Event("pointerdown"));   // 1er toucher : iOS joue un son muet
    expect(au.src.startsWith("data:audio/wav")).toBe(true);
    au.fire("loadedmetadata"); au.fire("playing"); au.fire("timeupdate");
    expect(pl.P.pendingSeek).toBe(15);                    // la position est toujours là
    expect(JSON.parse(localStorage.getItem("ph17:resume")!).t).toBe(15);

    pl.toggle();                                          // lecture
    expect(au.src).toBe("https://audio.test/1.m4a#t=15.0");   // la source est rechargée, position comprise
    au.fire("loadedmetadata");                            // (ce faux lecteur ignore #t=) → on rejoint 0:15
    expect(au.currentTime).toBe(15);
  });

  it("la piste chargée est reconnue malgré la position ajoutée à l'adresse", async () => {
    vi.resetModules();
    const {createPreviewEngine} = await import("../src/features/platine/engine");
    const e = createPreviewEngine();
    e.load(TRACKS[2], 42.37);
    expect(FakeAudio.last.src).toBe("https://audio.test/2.m4a#t=42.4");
    expect(e.isLoaded(TRACKS[2])).toBe(true);
    expect(e.isLoaded(TRACKS[3])).toBe(false);
  });
});

describe("platine : réglages visuels alignés sur le lecteur", () => {
  const tokens = readFileSync(join(process.cwd(), "src/design/tokens.css"), "utf8");
  const css = readFileSync(join(process.cwd(), "src/features/platine/platine.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");   // sans les commentaires
  const sec = (name: string) => { const m = new RegExp(`--${name}:([\\d.]+)(m?s)`).exec(tokens); if (!m) throw new Error(name); return m[2] === "s" ? +m[1] * 1000 : +m[1]; };

  it("durées du bras dans tokens.css = durées du lecteur", async () => {
    const pl = await import("../src/features/platine/player");
    expect(sec("arm-swing")).toBe(pl.ARM_SWING_MS);
    expect(sec("cue-drop")).toBe(pl.CUE_DROP_MS);
  });

  it("rien d'autre que la rotation ne s'applique au disque (le retournement est sur une autre couche)", () => {
    const discRules = css.match(/[^}]*\.rg-disc[^{]*\{[^}]*\}/g) || [];
    discRules.forEach(r => { expect(r).not.toMatch(/rgflip/); expect(r).not.toMatch(/translate/); });
    expect(css).toMatch(/\.rg-flip\.flipping\{animation:rgflip/);
    expect(css).toMatch(/@keyframes rgspin\{from\{transform:rotate\(0\)\}to\{transform:rotate\(360deg\)\}\}/);
  });

  it("pas de filtre sur le conteneur de la platine (figeait le disque sur iPhone)", () => {
    expect(css).not.toMatch(/\.rega\{[^}]*filter/);
  });

  it("« Réduire les animations » n'arrête pas le disque ni le bras", () => {
    expect(css).toMatch(/prefers-reduced-motion:reduce\)\{\.rg-disc\{animation-duration:var\(--spin-33\)!important\}/);
  });
});
