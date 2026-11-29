#!/usr/bin/env node
/* Construit la page de relecture (tools/relecture/relecture.html) à partir des résultats de vérification. */
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const res = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/verification/resultats.json"), "utf8"));
const names = {};
for (const g of Object.keys(res)) {
  const t = fs.readFileSync(path.join(ROOT, "src/data/genres", g + ".ts"), "utf8");
  const m = /scene: \{\s*nom: "([^"]+)"/.exec(t) || /catalogue: \{nom: "([^"]+)"/.exec(t);
  names[g] = m ? m[1] : g;
}
/* on n'embarque que ce que la page affiche */
const slim = {};
for (const [g, list] of Object.entries(res)) slim[g] = list.map(c => ({n: c.n, ja: c.ja, dec: c.dec, c: c.c, tier: c.tier, verdict: c.verdict, ailleurs: c.ailleurs,
  deezer: c.deezer && {albums: c.deezer.albums, exemples: c.deezer.exemples}, apple: c.apple && {albums: c.apple.albums, exemples: c.apple.exemples}}));
const json = JSON.stringify(slim).replace(/</g, "\\u003c");
const tpl = fs.readFileSync(path.join(ROOT, "tools/relecture/modele.html"), "utf8");
const out = tpl.replace("/*DATA*/", json).replace("/*NAMES*/", JSON.stringify(names).replace(/</g, "\\u003c"));
fs.writeFileSync(path.join(ROOT, "tools/relecture/relecture.html"), out);
const n = Object.values(slim).reduce((t, l) => t + l.length, 0);
console.log("Page de relecture : " + n + " candidats · " + Object.keys(slim).length + " genres");
