#!/usr/bin/env node
/* =====================================================================
   ATLAS MONDIAL — écrit src/data/mondial-liens.ts à partir de tools/mondial/liens.json et de la relecture
   (tools/mondial/valides.json, voir decision.mjs).
   Usage : node tools/mondial/ecrire-liens.mjs
   ===================================================================== */
import fs from "node:fs";
import path from "node:path";
import {ROOT, readWorld} from "./commun.mjs";
import {decision} from "./decision.mjs";

const clean = s => (s || "").replace(/[|\n`]/g, " ");
const lines = [];
for (const g of readWorld()) {
  const d = decision(g.id); if (!d || (!d.fr && !d.en)) continue;
  lines.push([g.id, d.qid, clean(d.fr), clean(d.en), d.exact ? "e" : "p"].join("|"));
}
const ts = `/* =====================================================================
   ATLAS MONDIAL — page Wikipédia de chaque genre (fichier généré par tools/mondial/ecrire-liens.mjs : ne pas éditer à la main).
   Liens vérifiés : la fiche Wikidata est bien un genre musical, et elle a été relue (e = même genre ; p = genre parent → « Pour situer »).
   Un genre absent = pas de page sûre : la fiche n'affiche pas de texte Wikipédia.
   Format : id|Wikidata|titre fr|titre en|e/p
   ===================================================================== */
const RAW = \`
${lines.join("\n")}
\`;
export interface WorldLink { qid: string; fr: string | null; en: string | null; exact: boolean }
export const WORLD_LINKS: Map<string, WorldLink> = new Map(RAW.trim().split("\\n").filter(Boolean).map(line => {
  const [id, qid, fr, en, sur] = line.split("|");
  return [id, {qid, fr: fr || null, en: en || null, exact: sur === "e"}];
}));
`;
fs.writeFileSync(path.join(ROOT, "src/data/mondial-liens.ts"), ts);
console.log(lines.length + " genres reliés à Wikipédia (" + lines.filter(l => l.endsWith("|e")).length + " exacts) → src/data/mondial-liens.ts");
