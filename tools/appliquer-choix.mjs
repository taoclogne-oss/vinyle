#!/usr/bin/env node
/* =====================================================================
   CHAÎNE DE FABRICATION DU CATALOGUE — étape « ajout ».
   Lit tes choix (tools/verification/choix.json : {genre: {nom: true|false}}) et les résultats de vérification,
   puis ajoute les artistes retenus à la fin de la liste « artistes » de chaque fiche genre (jamais en double).
   Usage : node tools/appliquer-choix.mjs
   ===================================================================== */
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ukey = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}]+/gu, "");
const res = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/verification/resultats.json"), "utf8"));
const choix = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/verification/choix.json"), "utf8"));
let total = 0;
for (const [genre, picks] of Object.entries(choix)) {
  const file = path.join(ROOT, "src/data/genres", genre + ".ts"); if (!fs.existsSync(file)) { console.log("fiche absente : " + genre); continue; }
  const src = fs.readFileSync(file, "utf8"), m = /artistes: `([\s\S]*?)`/.exec(src); if (!m) continue;
  const have = new Set(m[1].split("\n").map(l => ukey(l.split("|")[0])).filter(Boolean));
  const add = (res[genre] || []).filter(c => picks[c.n] === true && c.verdict !== "déjà là" && !have.has(ukey(c.n)))
    .map(c => [c.n, c.dec, c.c, c.tier, c.m || "", c.ja || ""].join("|").replace(/\|$/, ""));
  if (!add.length) { console.log(`${genre} : rien à ajouter`); continue; }
  const body = m[1].replace(/\s*$/, "") + "\n" + add.join("\n") + "\n";
  fs.writeFileSync(file, src.replace(m[0], "artistes: `" + (body.startsWith("\n") ? body : "\n" + body) + "`"));
  total += add.length; console.log(`${genre} : +${add.length} artistes`);
}
console.log("Total ajouté : " + total);
