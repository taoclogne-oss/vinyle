#!/usr/bin/env node
/* =====================================================================
   ATLAS « PLUS » (lot 1, 06/12/2026) — étape 1 : les genres d'Every Noise reconnus par Wikidata, absents de l'Atlas.
   Entrée : everynoise.json (fichier de Tao : 5 936 genres d'Every Noise at Once) + ../mondial/wd-genres.json (genres Wikidata)
   Sortie : candidats.json  {qid: {en: [noms Every Noise], color}}
   Les genres déjà dans l'Atlas (même fiche Wikidata, ou même nom) sont écartés.
   ===================================================================== */
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const J = f => JSON.parse(fs.readFileSync(path.join(HERE, f), "utf8"));
const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

const en = J("everynoise.json").genres, wd = J("../mondial/wd-genres.json"), liens = J("../mondial/liens.json");
const W = new Map();
for (const [q, v] of Object.entries(wd)) for (const n of [v.le, v.en, ...(v.alias || [])]) if (n && !W.has(norm(n))) W.set(norm(n), q);
const haveQ = new Set(Object.values(liens).map(l => l && l.qid).filter(Boolean));
const haveN = new Set(Object.values(liens).flatMap(l => [norm(l && l.en), norm(l && l.fr)]).filter(Boolean));
const out = {};
let skipHave = 0;
for (const g of en) {
  const q = W.get(norm(g.id)); if (!q) continue;
  if (haveQ.has(q) || haveN.has(norm(g.id))) { skipHave++; continue; }
  (out[q] ||= {en: [], color: g.color}).en.push(g.name);
}
fs.writeFileSync(path.join(HERE, "candidats.json"), JSON.stringify(out, null, 1));
const withIso = Object.keys(out).filter(q => (wd[q].isos || []).length).length;
console.log(`candidats : ${Object.keys(out).length} fiches Wikidata (déjà dans l'Atlas : ${skipHave}) ; avec un pays connu : ${withIso}`);
