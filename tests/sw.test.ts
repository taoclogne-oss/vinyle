import {describe, it, expect} from "vitest";
import {readFileSync} from "node:fs";
import {join} from "node:path";

/* On exécute le vrai sw.js dans un faux navigateur (caches + événements simulés). Vérifie :
   · une version de l'app ne supprime JAMAIS les caches d'une autre ;
   · le son ne passe JAMAIS par le cache (sinon Safari reste muet après réouverture). */
const TPL = readFileSync(join(process.cwd(), "src", "sw.js"), "utf8");   // les tests tournent depuis la racine du projet

type Ev = {waitUntil: (p: Promise<unknown>) => void};
type FetchEv = {request: {method: string; url: string; destination: string; headers: Headers}; respondWith: (r: unknown) => void};
async function runSW(scope: string, existing: string[], seed: Record<string, string[]> = {}, build = "20261129120000") {
  const store = new Map<string, Map<string, unknown>>(existing.map(k => [k, new Map((seed[k] || []).map(u => [u, 1]))]));
  const caches = {
    keys: async () => [...store.keys()],
    open: async (k: string) => {
      if (!store.has(k)) store.set(k, new Map()); const m = store.get(k)!;
      return {addAll: async (l: string[]) => l.forEach(u => m.set(u, 1)), put: async (u: string, r: unknown) => { m.set(u, r); }, match: async () => undefined,
        keys: async () => [...m.keys()].map(url => ({url})), delete: async (req: {url: string} | string) => m.delete(typeof req === "string" ? req : req.url)};
    },
    delete: async (k: string) => store.delete(k)
  };
  const handlers: Record<string, (e: never) => void> = {};
  const self = {registration: {scope}, addEventListener: (t: string, f: (e: never) => void) => { handlers[t] = f; }, skipWaiting: async () => {}, clients: {claim: async () => {}}};
  const code = TPL.replace("= __SHELL__, BUILD = __BUILD__;", `= ["./", "index.html"], BUILD = "${build}";`);
  const fakeFetch = async () => new Response("", {status: 200});   // réseau simulé
  new Function("self", "caches", "location", "fetch", code)(self, caches, new URL(scope), fakeFetch);
  for (const t of ["install", "activate"]) { let p: Promise<unknown> = Promise.resolve(); (handlers[t] as (e: Ev) => void)({waitUntil: x => { p = x; }}); await p; }
  /** le service worker prend-il cette requête en charge ? */
  const handles = (url: string, destination = "", range = false) => {
    let took = false;
    const headers = new Headers(range ? {Range: "bytes=0-"} : {});
    (handlers.fetch as (e: FetchEv) => void)({request: {method: "GET", url, destination, headers}, respondWith: () => { took = true; }});
    return took;
  };
  return {left: [...store.keys()].sort(), entries: (k: string) => [...(store.get(k)?.keys() || [])], handles};
}

const NEXT = "https://taoclogne-oss.github.io/vinyle/next/", ROOT = "https://taoclogne-oss.github.io/vinyle/";
const DZ_AUDIO = "https://cdnt-preview.dzcdn.net/api/1/1/a/b/c/0/abc.mp3?hdnea=exp=1~acl=*~hmac=x";
const DZ_COVER = "https://e-cdns-images.dzcdn.net/images/cover/abc/500x500-000000-80-0-0.jpg";
const APPLE_AUDIO = "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview/x.p.m4a";

describe("service worker : caches partagés sans casse", () => {
  it("la version de test (/next/) ne touche ni au cache de la v18 ni aux pochettes", async () => {
    const {left} = await runSW(NEXT, ["phono-v18", "ph-img-1", "phono-b|" + NEXT + "|20261101000000"]);
    expect(left).toContain("phono-v18");
    expect(left).toContain("ph-img-1");
    expect(left).toContain("phono-b|" + NEXT + "|20261129120000");
    expect(left).not.toContain("phono-b|" + NEXT + "|20261101000000");   // sa propre ancienne version, oui
  });

  it("à la racine, après la bascule : remplace phono-v18 mais garde les pochettes", async () => {
    const {left} = await runSW(ROOT, ["phono-v17", "phono-v18", "ph-img-1", "phono-b|" + NEXT + "|20261101000000"]);
    expect(left).toEqual(["ph-img-1", "phono-b|" + NEXT + "|20261101000000", "phono-b|" + ROOT + "|20261129120000"].sort());
  });

  it("le fichier contient bien les marqueurs remplis à la construction", () => {
    expect(TPL).toContain("= __SHELL__, BUILD = __BUILD__;");
  });
});

describe("service worker : le son ne passe jamais par le cache", () => {
  it("extraits Deezer et Apple : réseau direct, même sur dzcdn.net comme les pochettes", async () => {
    const {handles} = await runSW(NEXT, []);
    expect(handles(DZ_AUDIO, "audio")).toBe(false);
    expect(handles(DZ_AUDIO, "", false)).toBe(false);        // reconnu à son adresse, même sans indication
    expect(handles(DZ_COVER, "audio", true)).toBe(false);    // toute lecture par morceaux (Range)
    expect(handles(APPLE_AUDIO, "audio")).toBe(false);
  });

  it("les pochettes restent en cache (consultables hors ligne)", async () => {
    const {handles} = await runSW(NEXT, []);
    expect(handles(DZ_COVER, "image")).toBe(true);
    expect(handles("https://is1-ssl.mzstatic.com/image/thumb/Music/v4/x/600x600bb.jpg", "image")).toBe(true);
  });

  it("purge les extraits rangés par erreur avec les pochettes (héritage v18), garde les pochettes", async () => {
    const {entries} = await runSW(NEXT, ["ph-img-1"], {"ph-img-1": [DZ_AUDIO, DZ_COVER]});
    expect(entries("ph-img-1")).toEqual([DZ_COVER]);
  });
});
