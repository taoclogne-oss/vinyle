import {describe, it, expect, beforeEach, afterEach, vi} from "vitest";
import type {Engine, EngineEvents} from "../src/features/platine/engine";
import type {Album, Track} from "../src/core/types";

/* --- données factices : aucune requête réseau pendant les tests --- */
const TRACKS: Record<string, Track[]> = {};
vi.mock("../src/services/data", () => ({
  albumTracks: async (al: Album) => (TRACKS[String(al.id)] || []).map(t => ({...t})),
  refreshTrack: async () => null,
  forgetTracks: () => {},
  srcOf: (al: Album) => String(al.id || "").startsWith("dz") ? "deezer" : "apple"
}));

const mkTracks = (n: number, opts: {noSrc?: number[]; mins?: number} = {}): Track[] =>
  Array.from({length: n}, (_, i) => ({i, n: i + 1, disc: 1, t: "Piste " + (i + 1), a: "Artiste", ms: (opts.mins || 4) * 60000, src: opts.noSrc?.includes(i) ? null : "https://audio.test/" + i + ".m4a", id: "t" + i}));
const album = (id: string, t = "Disque " + id): Album => ({id, t, a: "Artiste " + id, year: 1982, y0: 1982, sc: "citypop", cc2: "JP"});

function fakeEngine() {
  let ev: EngineEvents | null = null;
  const e = {
    kind: "fake", full: false, loaded: null as Track | null, t: 0, d: 240, playing: false, loads: [] as number[],
    loadAt: [] as number[], silent: false, retries: 0,
    load(tr: Track, at = 0) { this.loaded = tr; this.loads.push(tr.i); this.loadAt.push(at); this.t = at; },
    /* comme un vrai lecteur : le son démarre juste après (sauf si on simule un son bloqué) */
    play() { this.playing = true; if (!this.silent) queueMicrotask(() => ev?.playing()); return Promise.resolve(); },
    retry() { this.retries++; return this.play(); },
    pause() { this.playing = false; },
    seek(t: number) { this.t = t; },
    isLoaded(tr: Track | null | undefined) { return !!tr && this.loaded === tr; },
    unlock() {},
    bind(x: EngineEvents) { ev = x; },
    fire(name: keyof EngineEvents) { ev?.[name](); }
  };
  return e satisfies Engine & Record<string, unknown>;
}

/* chaque test repart d'un lecteur et d'une mémoire neufs (comme une app qu'on rouvre) */
async function freshPlayer() {
  vi.resetModules();
  const pl = await import("../src/features/platine/player");
  const st = await import("../src/core/store");
  const eng = fakeEngine(); pl.setEngine(eng);
  return {pl, st, eng};
}

beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); for (const k in TRACKS) delete TRACKS[k]; });
afterEach(() => { vi.useRealTimers(); });

describe("lecteur : lancer un disque", () => {
  it("lancement en 3 temps : bras 1 s, diamant 1 s, PUIS la musique", async () => {
    TRACKS["1"] = mkTracks(8);
    const {pl, eng} = await freshPlayer();
    expect([pl.ARM_SWING_MS, pl.CUE_DROP_MS, pl.ARM_DROP_MS]).toEqual([1000, 1000, 2000]);
    await pl.load(album("1"));
    expect(pl.P.state).toBe("ready");
    pl.toggle();
    expect(pl.P.state).toBe("starting");
    vi.advanceTimersByTime(pl.ARM_SWING_MS);          // le bras est au-dessus du sillon…
    expect(eng.loads).toEqual([]);                    // …mais le diamant n'est pas encore posé
    vi.advanceTimersByTime(pl.CUE_DROP_MS - 50);
    expect(eng.loads).toEqual([]);
    vi.advanceTimersByTime(60);                       // fin de la seconde de pose : le son part
    expect(pl.P.state).toBe("playing");
    expect(eng.loads).toEqual([0]);
  });

  it("toucher pendant que le bras descend annule le lancement", async () => {
    TRACKS["1"] = mkTracks(8);
    const {pl, eng} = await freshPlayer();
    await pl.load(album("1"));
    pl.toggle(); pl.toggle();
    vi.advanceTimersByTime(2000);
    expect(pl.P.state).toBe("ready");
    expect(eng.loads).toEqual([]);
  });

  it("pause puis reprise sans recharger la piste", async () => {
    TRACKS["1"] = mkTracks(8);
    const {pl, eng} = await freshPlayer();
    await pl.load(album("1"), {autoplay: true});
    expect(pl.P.state).toBe("playing");
    pl.toggle(); expect(pl.P.state).toBe("paused"); expect(eng.playing).toBe(false);
    pl.toggle(); expect(pl.P.state).toBe("playing"); expect(eng.loads).toEqual([0]);
  });

  it("signale un disque sans aucun extrait au lieu de planter", async () => {
    TRACKS["1"] = mkTracks(4, {noSrc: [0, 1, 2, 3]});
    const {pl} = await freshPlayer();
    expect(await pl.load(album("1"))).toBe(false);
    expect(pl.P.msg).toMatch(/Aucun extrait/);
  });
});

describe("lecteur : faces A/B, dans l'ordre, sans aléatoire", () => {
  it("joue la face A dans l'ordre, puis propose de retourner le disque", async () => {
    TRACKS["1"] = mkTracks(6);
    const {pl, eng} = await freshPlayer();
    await pl.load(album("1"), {autoplay: true});
    eng.fire("ended"); eng.fire("ended");
    expect(eng.loads).toEqual([0, 1, 2]);
    eng.fire("ended");
    expect(pl.P.state).toBe("flip");
    expect(pl.P.msg).toBe("Fin de la face A");
    pl.toggle();   // « Retourner le disque »
    expect(pl.P.state).toBe("playing");
    expect(pl.P.side).toBe(1);
    expect(eng.loads.at(-1)).toBe(3);
  });

  it("saute les pistes sans extrait", async () => {
    TRACKS["1"] = mkTracks(6, {noSrc: [1]});
    const {pl, eng} = await freshPlayer();
    await pl.load(album("1"), {autoplay: true});
    eng.fire("ended");
    expect(eng.loads).toEqual([0, 2]);
  });

  it("fin du disque : s'arrête et oublie le point de reprise", async () => {
    TRACKS["1"] = mkTracks(2);
    const {pl, eng} = await freshPlayer();
    await pl.load(album("1"), {autoplay: true});
    expect(localStorage.getItem("ph17:resume")).not.toBeNull();
    eng.fire("ended"); eng.fire("ended");
    expect(pl.P.state).toBe("end");
    expect(localStorage.getItem("ph17:resume")).toBeNull();
  });

  it("fin du disque avec une file d'attente : enchaîne le disque suivant", async () => {
    TRACKS["1"] = mkTracks(2); TRACKS["2"] = mkTracks(3);
    const {pl, eng} = await freshPlayer();
    const advanced: Album[] = []; pl.on("advance", al => advanced.push(al));
    await pl.load(album("1"), {autoplay: true, queue: [album("2")]});
    eng.fire("ended"); eng.fire("ended");
    await vi.runAllTimersAsync();
    expect(advanced.map(a => a.id)).toEqual(["2"]);
    expect(pl.P.al?.id).toBe("2");
    expect(pl.P.state).toBe("playing");
  });

  it("choisir une face lance sa première piste", async () => {
    TRACKS["1"] = mkTracks(6);
    const {pl, eng} = await freshPlayer();
    await pl.load(album("1"));
    pl.goSide(1);
    expect(eng.loads).toEqual([3]);
    expect(pl.P.side).toBe(1);
  });
});

describe("reprise exacte après fermeture", () => {
  it("rouvre l'app sur la même piste, au timecode exact, en pause", async () => {
    TRACKS["1"] = mkTracks(8);
    let s = await freshPlayer();
    await s.pl.load(album("1"), {autoplay: true});
    s.eng.fire("ended"); s.eng.fire("ended");   // piste 3 (i = 2)
    s.eng.t = 73.64;
    vi.setSystemTime(Date.now() + 5000); s.eng.fire("time");   // sauvegarde périodique
    const saved = JSON.parse(localStorage.getItem("ph17:resume")!);
    expect(saved).toMatchObject({i: 2, t: 73.6, side: 0});

    s = await freshPlayer();   // l'app est fermée puis rouverte
    expect(await s.pl.restore()).toBe(true);
    expect(s.pl.P.state).toBe("paused");
    expect(s.pl.P.i).toBe(2);
    expect(s.pl.P.pendingSeek).toBe(73.6);
    expect(s.pl.time().t).toBe(73.6);           // l'écran affiche 1:13, pas 0:00
    s.pl.toggle();
    expect(s.eng.loads).toEqual([2]);
    s.eng.fire("meta");
    expect(s.eng.t).toBe(73.6);
  });

  it("sauvegarde toutes les 2 s pendant la lecture, et à la pause", async () => {
    TRACKS["1"] = mkTracks(8);
    const {pl, eng} = await freshPlayer();
    await pl.load(album("1"), {autoplay: true});
    eng.t = 15.2; vi.setSystemTime(Date.now() + pl.SAVE_EVERY_MS); eng.fire("time");
    expect(JSON.parse(localStorage.getItem("ph17:resume")!).t).toBe(15.2);
    eng.t = 16.1; pl.toggle();                  // pause
    expect(JSON.parse(localStorage.getItem("ph17:resume")!).t).toBe(16.1);
  });

  it("réouverture : la piste est rechargée avec sa position de départ (pas de déplacement après coup)", async () => {
    TRACKS["1"] = mkTracks(8);
    localStorage.setItem("ph17:resume", JSON.stringify({al: album("1"), i: 1, t: 15, side: 0, ctx: null, queue: [], at: Date.now()}));
    const {pl, eng} = await freshPlayer();
    await pl.restore(); pl.toggle();
    expect(eng.loads).toEqual([1]);
    expect(eng.loadAt).toEqual([15]);
    expect(pl.P.state).toBe("playing");
  });

  it("iOS ignore la position de départ : on la rejoint, puis on vérifie au vrai départ du son", async () => {
    TRACKS["1"] = mkTracks(8);
    localStorage.setItem("ph17:resume", JSON.stringify({al: album("1"), i: 1, t: 15, side: 0, ctx: null, queue: [], at: Date.now()}));
    const {pl, eng} = await freshPlayer();
    eng.load = function (tr: Track) { this.loaded = tr; this.loads.push(tr.i); this.t = 0; };   // position ignorée
    await pl.restore(); pl.toggle();
    eng.seek = function () { /* iOS : demande ignorée aussi */ };
    eng.fire("meta"); expect(eng.t).toBe(0);
    eng.seek = function (t: number) { this.t = t; };
    eng.fire("playing");
    expect(eng.t).toBe(15);
  });

  it("son bloqué : une relance automatique, puis pause honnête — la touche lecture recharge la piste", async () => {
    TRACKS["1"] = mkTracks(8);
    localStorage.setItem("ph17:resume", JSON.stringify({al: album("1"), i: 1, t: 15, side: 0, ctx: null, queue: [], at: Date.now()}));
    const {pl, eng} = await freshPlayer();
    eng.silent = true;
    const errors: string[] = []; pl.on("error", m => errors.push(m));
    await pl.restore(); pl.toggle();
    expect(pl.P.state).toBe("playing");
    vi.advanceTimersByTime(pl.STALL_MS);
    expect(eng.retries).toBe(1);                 // 1re relance automatique
    expect(pl.P.state).toBe("playing");
    vi.advanceTimersByTime(pl.STALL_MS);
    expect(pl.P.state).toBe("paused");           // plus de disque qui tourne sans son
    expect(pl.P.msg).toMatch(/ne démarre pas/);
    expect(errors.length).toBe(1);
    expect(pl.P.pendingSeek).toBe(15);           // position gardée
    expect(JSON.parse(localStorage.getItem("ph17:resume")!).t).toBe(15);
    eng.silent = false;
    pl.toggle();                                 // réessayer = recharger la piste au même endroit
    expect(eng.loads).toEqual([1, 1]);
    expect(eng.loadAt).toEqual([15, 15]);
    await Promise.resolve();
    vi.advanceTimersByTime(pl.STALL_MS * 3);
    expect(pl.P.state).toBe("playing");
  });

  it("rouvrir puis quitter sans relancer ne perd pas la position", async () => {
    TRACKS["1"] = mkTracks(8);
    localStorage.setItem("ph17:resume", JSON.stringify({al: album("1"), i: 3, t: 95, side: 1, ctx: null, queue: [], at: Date.now()}));
    for (let k = 0; k < 3; k++) {   // trois ouvertures / fermetures d'affilée : aucune dérive
      const {pl} = await freshPlayer();
      await pl.restore();
      expect(pl.P.pendingSeek).toBe(95);
      Object.defineProperty(document, "hidden", {configurable: true, get: () => true});
      document.dispatchEvent(new Event("visibilitychange"));
      Object.defineProperty(document, "hidden", {configurable: true, get: () => false});
      expect(JSON.parse(localStorage.getItem("ph17:resume")!)).toMatchObject({i: 3, t: 95});
    }
  });

  it("arrêté à la toute fin d'une piste : reprend la piste au début (pas de fin immédiate)", async () => {
    TRACKS["1"] = mkTracks(8);
    localStorage.setItem("ph17:resume", JSON.stringify({al: album("1"), i: 2, t: 30, d: 30, side: 0, ctx: null, queue: [], at: Date.now()}));
    let s = await freshPlayer();
    await s.pl.restore();
    expect(s.pl.P.i).toBe(2);
    expect(s.pl.P.pendingSeek).toBe(0);
    localStorage.setItem("ph17:resume", JSON.stringify({al: album("1"), i: 2, t: 21, d: 30, side: 0, ctx: null, queue: [], at: Date.now()}));
    s = await freshPlayer();
    await s.pl.restore();
    expect(s.pl.P.pendingSeek).toBe(21);          // en milieu de piste : position exacte
  });

  it("ignore un point de reprise de plus de 45 jours", async () => {
    TRACKS["1"] = mkTracks(8);
    localStorage.setItem("ph17:resume", JSON.stringify({al: album("1"), i: 1, t: 10, side: 0, ctx: null, queue: [], at: Date.now() - 46 * 864e5}));
    const {pl} = await freshPlayer();
    expect(await pl.restore()).toBe(false);
  });
});

describe("le disque joué compte dans la collection", () => {
  it("est marqué « déjà proposé » et entre dans le journal d'écoute", async () => {
    TRACKS["1"] = mkTracks(4);
    const {pl, st} = await freshPlayer();
    await pl.load(album("1"), {autoplay: true});
    expect(st.isSeen(album("1"))).toBe(true);
    expect(st.log()[0]).toMatchObject({a: "Artiste 1", al: "Disque 1", y: 1982, c: "JP", sc: "citypop"});
  });
});

describe("moteur interchangeable (MusicKit plus tard)", () => {
  it("setEngine remplace le moteur sans toucher au reste", async () => {
    TRACKS["1"] = mkTracks(4);
    const {pl} = await freshPlayer();
    expect(pl.engineInfo()).toEqual({kind: "fake", full: false});
    const full = {...fakeEngine(), kind: "musickit", full: true};
    pl.setEngine(full);
    await pl.load(album("1"), {autoplay: true});
    expect(pl.engineInfo()).toEqual({kind: "musickit", full: true});
    expect(full.loads).toEqual([0]);
  });
});
