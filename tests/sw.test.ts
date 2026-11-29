import {describe, it, expect} from "vitest";
import {readFileSync} from "node:fs";
import {join} from "node:path";

/* On exécute le vrai sw.js dans un faux navigateur (caches + événements simulés)
   pour vérifier la règle de sécurité : une version de l'app ne supprime JAMAIS les caches d'une autre. */
const TPL = readFileSync(join(process.cwd(), "src", "sw.js"), "utf8");   // les tests tournent depuis la racine du projet

async function runSW(scope: string, existing: string[], build = "20261129120000") {
  const store = new Map<string, Map<string, unknown>>(existing.map(k => [k, new Map()]));
  const caches = {
    keys: async () => [...store.keys()],
    open: async (k: string) => { if (!store.has(k)) store.set(k, new Map()); const m = store.get(k)!; return {addAll: async (l: string[]) => l.forEach(u => m.set(u, 1)), put: async (u: string, r: unknown) => { m.set(u, r); }, match: async () => undefined, keys: async () => [...m.keys()], delete: async (u: string) => m.delete(u)}; },
    delete: async (k: string) => store.delete(k)
  };
  type Ev = {waitUntil: (p: Promise<unknown>) => void};
  const handlers: Record<string, (e: Ev) => void> = {};
  const self = {registration: {scope}, addEventListener: (t: string, f: (e: Ev) => void) => { handlers[t] = f; }, skipWaiting: async () => {}, clients: {claim: async () => {}}};
  const code = TPL.replace("= __SHELL__, BUILD = __BUILD__;", `= ["./", "index.html"], BUILD = "${build}";`);
  new Function("self", "caches", "location", code)(self, caches, new URL(scope));
  for (const t of ["install", "activate"]) { let p: Promise<unknown> = Promise.resolve(); handlers[t]({waitUntil: x => { p = x; }}); await p; }
  return [...store.keys()].sort();
}

const NEXT = "https://taoclogne-oss.github.io/vinyle/next/", ROOT = "https://taoclogne-oss.github.io/vinyle/";

describe("service worker : caches partagés sans casse", () => {
  it("la version de test (/next/) ne touche ni au cache de la v18 ni aux pochettes", async () => {
    const left = await runSW(NEXT, ["phono-v18", "ph-img-1", "phono-b|" + NEXT + "|20261101000000"]);
    expect(left).toContain("phono-v18");
    expect(left).toContain("ph-img-1");
    expect(left).toContain("phono-b|" + NEXT + "|20261129120000");
    expect(left).not.toContain("phono-b|" + NEXT + "|20261101000000");   // sa propre ancienne version, oui
  });

  it("à la racine, après la bascule : remplace phono-v18 mais garde les pochettes", async () => {
    const left = await runSW(ROOT, ["phono-v17", "phono-v18", "ph-img-1", "phono-b|" + NEXT + "|20261101000000"]);
    expect(left).toEqual(["ph-img-1", "phono-b|" + NEXT + "|20261101000000", "phono-b|" + ROOT + "|20261129120000"].sort());
  });

  it("le fichier contient bien les marqueurs remplis à la construction", () => {
    expect(TPL).toContain("= __SHELL__, BUILD = __BUILD__;");
  });
});
