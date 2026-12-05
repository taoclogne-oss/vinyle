import {describe, it, expect, beforeEach, vi} from "vitest";
import {readFileSync, readdirSync} from "node:fs";
import {join, relative} from "node:path";
import {parseAst} from "rolldown/parseAst";
import {UI, PARTS} from "../src/i18n/ui";
import {t, tn, lbl, countryName, setLang, detectLang, savedLang, getLang, fmtEur, onLang, LANGS, ORDER, _resetLang, type Lang} from "../src/i18n/i18n";
import {langPicker} from "../src/i18n/lang-picker";

/* =====================================================================
   Langues : chaque texte de l'interface (T("…"), tk("…"), tn(n, "…", "…")) a ses 5 traductions,
   les variables {0} {n} restent en place, les règles de Tuneaway tiennent dans toutes les langues,
   et le choix de langue est gardé dans ph17:lang.
   ===================================================================== */

const ROOT = process.cwd();
const SKIP = ["src/data", "src/i18n/dict"].map(p => join(ROOT, p));
function files(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir, {withFileTypes: true})) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { if (!SKIP.includes(p)) files(p, out); }
    else if (/\.(ts|js)$/.test(e.name) && !e.name.endsWith(".d.ts")) out.push(p);
  }
  return out;
}

type Node = {type?: string; [k: string]: unknown};
/** toutes les clés du code (littéraux dans T("…"), t("…"), tk("…"), tn(n, "…", "…")) → fichiers où elles servent */
function codeKeys(): Map<string, string[]> {
  const keys = new Map<string, string[]>();
  /* src/data est sauté (données), sauf les noms de familles de genres de mondial.ts (tk) */
  for (const f of [...files(join(ROOT, "src")), join(ROOT, "src/data/mondial.ts")]) {
    const rel = relative(ROOT, f).replace(/\\/g, "/");
    const prog = parseAst(readFileSync(f, "utf8"), {lang: f.endsWith(".js") ? "js" : "ts"}, f) as unknown as Node;
    const add = (k: string) => { const l = keys.get(k) || []; if (!l.includes(rel)) l.push(rel); keys.set(k, l); };
    const visit = (n: unknown): void => {
      if (!n || typeof n !== "object") return;
      if (Array.isArray(n)) { n.forEach(visit); return; }
      const x = n as Node;
      if (x.type === "CallExpression") {
        const callee = x.callee as Node, args = (x.arguments || []) as Node[], name = callee.name as string;
        if (callee.type === "Identifier" && ["T", "t", "tk", "tn"].includes(name))
          for (const a of name === "tn" ? args.slice(1, 3) : args.slice(0, 1))
            if (a && a.type === "Literal" && typeof a.value === "string") add(a.value);
      }
      for (const k in x) if (k !== "type" && k !== "start" && k !== "end") visit(x[k]);
    };
    visit(prog);
  }
  return keys;
}
const KEYS = codeKeys();
const ENTRIES = Object.entries(UI);
const vars = (s: string) => (s.match(/\{\w+\}/g) || []).sort().join(" ");

describe("dictionnaires : rien ne manque", () => {
  it("le scanner trouve bien les textes du code", () => {
    expect(KEYS.size).toBeGreaterThan(700);
    expect(KEYS.get("Hors ligne : cette langue n'est pas encore sur ton téléphone.")).toEqual(["src/i18n/lang-picker.ts"]);
  });
  it("chaque texte de l'interface a sa traduction dans les 5 langues", () => {
    const missing = [...KEYS].filter(([k]) => !UI[k]).map(([k, f]) => `${k}  ← ${f.join(", ")}`);
    expect(missing).toEqual([]);
  });
  it("aucune entrée en trop (texte retiré du code, ou clé mal recopiée)", () => {
    expect(Object.keys(UI).filter(k => !KEYS.has(k))).toEqual([]);
  });
  it("aucune traduction vide ; {0} {1} {n} gardés tels quels", () => {
    const bad: string[] = [];
    for (const [k, e] of ENTRIES) {
      if (!Array.isArray(e) || e.length !== 5) { bad.push("forme : " + k); continue; }
      e.forEach((x, i) => {
        if (typeof x !== "string" || (!x.trim() && k.trim())) bad.push(`vide (${ORDER[i]}) : ${k}`);
        else if (vars(x) !== vars(k)) bad.push(`variables (${ORDER[i]}) : ${k} → ${x}`);
      });
    }
    expect(bad).toEqual([]);
  });
  it("un même texte n'a pas deux traductions différentes d'un fichier à l'autre", () => {
    const seen = new Map<string, string>(), clash: string[] = [];
    for (const [name, d] of Object.entries(PARTS)) for (const [k, e] of Object.entries(d)) {
      const j = JSON.stringify(e), prev = seen.get(k);
      if (prev !== undefined && prev !== j) clash.push(`${k} (${name})`);
      seen.set(k, j);
    }
    expect(clash).toEqual([]);
  });
});

describe("règles de Tuneaway dans toutes les langues", () => {
  it("mode « Avion », jamais « taxi »", () => {
    expect(UI["Avion"]).toEqual(["Plane", "Avión", "Flugzeug", "Aereo", "飛行機"]);
    expect(ENTRIES.filter(([k, e]) => /taxi|タクシー/i.test(k + " " + e.join(" "))).map(([k]) => k)).toEqual([]);
  });
  it("« Data provided by Discogs » reste en anglais, mot pour mot", () => {
    const withDpd = ENTRIES.filter(([k]) => k.includes("Data provided by Discogs"));
    expect(withDpd.length).toBeGreaterThan(3);
    for (const [k, e] of withDpd) for (const x of e) expect(x, k).toContain("Data provided by Discogs");
  });
  it("« Sélection Tuneaway » garde le même nom partout ; jamais « 100 % humain »", () => {
    const NAME = ["Tuneaway Selection", "Selección Tuneaway", "Tuneaway-Auswahl", "Selezione Tuneaway", "Tuneawayセレクション"];
    const sel = ENTRIES.filter(([k]) => k.includes("Sélection Tuneaway"));
    expect(sel.length).toBeGreaterThan(0);
    for (const [k, e] of sel) e.forEach((x, i) => expect(x, k).toContain(NAME[i]));
    expect(ENTRIES.filter(([k, e]) => /100\s*%\s*(humain|human|humano|menschlich|umano|人)/i.test(k + " " + e.join(" ")))).toEqual([]);
  });
  it("les extraits restent annoncés comme des extraits de 30 s", () => {
    const ex = ENTRIES.filter(([k]) => /Extraits? (de )?30 s/.test(k));
    expect(ex.length).toBeGreaterThan(0);
    for (const [k, e] of ex) for (const x of e) expect(x, k).toMatch(/30/);
  });
});

describe("changer de langue", () => {
  beforeEach(() => { localStorage.clear(); _resetLang(); });

  it("6 langues, dans l'ordre des dictionnaires", () => {
    expect(LANGS.map(l => l[0])).toEqual(["fr", ...ORDER]);
  });
  it("premier lancement : la langue du téléphone si Tuneaway la parle, sinon le français", () => {
    expect(detectLang(["de-CH", "en-GB"])).toBe("de");
    expect(detectLang(["ja-JP"])).toBe("ja");
    expect(detectLang(["pt-BR", "it-IT"])).toBe("it");
    expect(detectLang(["pt-BR"])).toBe("fr");
    expect(detectLang([])).toBe("fr");
  });
  it("traduit tout de suite, garde le choix dans ph17:lang et prévient les écrans (sans recharger)", async () => {
    const seen: Lang[] = [], off = onLang(l => seen.push(l));
    expect(t("Face {0}", {0: "A"})).toBe("Face A");
    expect(await setLang("en")).toBe(true);
    expect(t("Face {0}", {0: "A"})).toBe("Side A");
    expect(t("Platine")).toBe("Turntable");
    expect(getLang()).toBe("en");
    expect(localStorage.getItem("ph17:lang")).toBe('"en"');
    expect(savedLang()).toBe("en");
    expect(document.documentElement.lang).toBe("en");
    await setLang("ja");
    expect(t("Avion")).toBe("飛行機");
    await setLang("fr");
    expect(t("Face {0}", {0: "A"})).toBe("Face A");
    expect(seen).toEqual(["en", "ja", "fr"]);
    off();
  });
  it("au démarrage, la langue du téléphone n'est pas enregistrée (le choix se fait à l'accueil)", async () => {
    await setLang("es", {save: false, quiet: true});
    expect(t("Bac")).toBe("Cajón");
    expect(localStorage.getItem("ph17:lang")).toBeNull();
  });
  it("texte sans traduction : le français s'affiche, jamais un trou", async () => {
    await setLang("de");
    expect(t("Texte qui n'existe pas")).toBe("Texte qui n'existe pas");
  });
  it("pluriels, nombres et prix au format du pays", async () => {
    expect(tn(1, "{n} vote", "{n} votes")).toBe("1 vote");
    expect(fmtEur(12.5)).toBe("12,50 €");
    await setLang("en");
    expect(tn(3, "{n} vote", "{n} votes")).toBe("3 votes");
    expect(tn(1234, "{n} vote", "{n} votes")).toBe("1,234 votes");
    expect(fmtEur(12.5)).toBe("€12.50");
    await setLang("de");
    expect(tn(2, "{n} vote", "{n} votes")).toBe("2 Stimmen");
    expect(fmtEur(12.5)).toMatch(/^12,50\s€$/);
  });
  it("étiquette du disque en cours retraduite si la langue change (« Bac City pop » → « Crate City pop »)", async () => {
    const {contextLine} = await import("../src/features/platine/ui-deck");
    type P = Parameters<typeof contextLine>[0];
    const ctx = {kind: "bac", ...lbl("Bac {0}", {0: "City pop"})};
    expect(ctx.label).toBe("Bac City pop");
    expect(contextLine({ctx, al: null} as unknown as P)).toBe("Bac City pop");
    await setLang("en");
    expect(contextLine({ctx, al: null} as unknown as P)).toBe("Crate City pop");
    /* disque enregistré avant les langues (étiquette française seule) : retraduit aussi */
    expect(contextLine({ctx: {kind: "bac", label: "Bac Jazz"}, al: null} as unknown as P)).toBe("Crate Jazz");
    expect(contextLine({ctx: {kind: "crate", label: "Bac · Été 84"}, al: null} as unknown as P)).toBe("Crate · Été 84");
    expect(contextLine({ctx: {kind: "day", label: "Disque du jour"}, al: null} as unknown as P)).toBe(t("Disque du jour"));
    expect(contextLine({ctx: {kind: "scene", label: "City pop"}, al: null} as unknown as P)).toBe("City pop");
  });
  it("noms de pays fournis par le téléphone, dans la langue choisie", async () => {
    expect(countryName("JP", "Japon")).toBe("Japon");
    await setLang("en");
    expect(countryName("JP", "Japon")).toBe("Japan");
    expect(countryName("UK", "Royaume-Uni")).toBe("United Kingdom");
    await setLang("ja");
    expect(countryName("DE", "Allemagne")).toBe("ドイツ");
    expect(countryName("??", "Inconnu")).toBe("Inconnu");
  });
});

describe("sélecteur de langue (Réglages, et bientôt l'écran d'accueil)", () => {
  beforeEach(() => { localStorage.clear(); _resetLang(); });
  it("6 boutons, la langue en cours cochée ; un appui change la langue et la garde", async () => {
    const picked: Lang[] = [];
    const box = langPicker(l => picked.push(l));
    document.body.appendChild(box);
    const btns = [...box.querySelectorAll<HTMLButtonElement>("button.lang")];
    expect(btns.map(b => b.lang)).toEqual(["fr", "en", "es", "de", "it", "ja"]);
    expect(btns.map(b => b.getAttribute("aria-checked"))).toEqual(["true", "false", "false", "false", "false", "false"]);
    btns[3].click();
    await vi.waitFor(() => expect(picked).toEqual(["de"]));
    const on = [...box.querySelectorAll<HTMLButtonElement>("button.lang")].filter(b => b.getAttribute("aria-checked") === "true");
    expect(on.map(b => b.lang)).toEqual(["de"]);
    expect(localStorage.getItem("ph17:lang")).toBe('"de"');
    box.remove();
  });
});
