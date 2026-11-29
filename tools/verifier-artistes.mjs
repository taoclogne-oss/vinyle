#!/usr/bin/env node
/* =====================================================================
   CHAÎNE DE FABRICATION DU CATALOGUE — étape « vérification ».
   Lit les candidats (tools/candidats/<genre>.txt, même format que les fiches genre) et vérifie chacun :
   · déjà présent ? (dans la fiche de ce genre, ou dans un autre genre) ;
   · Deezer : l'artiste existe-t-il, combien d'albums / EP ?
   · Apple (iTunes, boutique JP pour les artistes japonais, sinon FR) : combien d'albums ?
   Écrit tools/verification/resultats.json (lu par la page de relecture).
   Usage : node tools/verifier-artistes.mjs [genre…]     (sans argument : tous les fichiers de candidats)
   Rythme : Apple ~20 requêtes/min → une requête toutes les 3,2 s ; Deezer bien plus rapide.
   ===================================================================== */
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CAND = path.join(ROOT, "tools/candidats"), GEN = path.join(ROOT, "src/data/genres"), OUT = path.join(ROOT, "tools/verification");
const ukey = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}]+/gu, "");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const COMP = /best of|greatest|collection|essential|anthology|hits|ultimate|platinum|gold/i;

/* artistes déjà présents, par genre */
const existing = new Map();
for (const f of fs.readdirSync(GEN).filter(f => f.endsWith(".ts") && f !== "types.ts" && f !== "index.ts")) {
  const t = fs.readFileSync(path.join(GEN, f), "utf8"), m = /artistes: `([\s\S]*?)`/.exec(t);
  const names = (m ? m[1] : "").split("\n").map(l => l.split("|")[0].trim()).filter(Boolean);
  existing.set(f.replace(/\.ts$/, ""), new Set(names.map(ukey)));
}

let lastApple = 0;
async function apple(url) {
  const w = lastApple + 3200 - Date.now(); if (w > 0) await sleep(w); lastApple = Date.now();
  for (let k = 0; k < 3; k++) {
    try { const r = await fetch(url, {headers: {"User-Agent": "phono-catalogue/1.0"}}); if (r.status === 403 || r.status === 429) { await sleep(8000); continue; } if (!r.ok) return null; return await r.json(); }
    catch (e) { await sleep(2000); }
  }
  return null;
}
async function deezer(url) {
  for (let k = 0; k < 3; k++) {
    try { const r = await fetch(url); if (!r.ok) { await sleep(1500); continue; } const d = await r.json(); if (d && d.error && d.error.code === 4) { await sleep(5000); continue; } return d; }
    catch (e) { await sleep(1500); }
  }
  return null;
}
const pick = (list, name, ja, get) => list.find(x => ukey(get(x)) === ukey(name) || (ja && ukey(get(x)) === ukey(ja))) || null;

async function check(c) {
  const out = {deezer: {found: false, albums: 0, fans: 0, exemples: []}, apple: {found: false, albums: 0, exemples: []}};
  /* Deezer */
  for (const q of [c.n, c.ja].filter(Boolean)) {
    const s = await deezer("https://api.deezer.com/search/artist?q=" + encodeURIComponent(q) + "&limit=8");
    const hit = pick((s && s.data) || [], c.n, c.ja, x => x.name); if (!hit) continue;
    const d = await deezer("https://api.deezer.com/artist/" + hit.id + "/albums?limit=100");
    const al = ((d && d.data) || []).filter(x => (x.record_type === "album" || x.record_type === "ep") && !COMP.test(x.title));
    out.deezer = {found: true, name: hit.name, albums: al.length, fans: hit.nb_fan || 0, exemples: al.slice(0, 3).map(x => x.title + (x.release_date ? " (" + x.release_date.slice(0, 4) + ")" : ""))};
    break;
  }
  /* Apple */
  const tries = c.ja ? [[c.ja, "JP"], [c.n, "JP"], [c.n, "FR"]] : [[c.n, "FR"], [c.n, "US"]];
  for (const [term, cc] of tries) {
    const s = await apple("https://itunes.apple.com/search?term=" + encodeURIComponent(term) + "&media=music&entity=musicArtist&limit=8&country=" + cc);
    const hit = pick((s && s.results) || [], c.n, c.ja, x => x.artistName); if (!hit) continue;
    const d = await apple("https://itunes.apple.com/lookup?id=" + hit.artistId + "&entity=album&limit=200&country=" + cc);
    const al = ((d && d.results) || []).filter(r => r.wrapperType === "collection" && r.collectionType !== "Compilation" && (r.trackCount || 0) > 3 && !COMP.test(r.collectionName));
    out.apple = {found: true, name: hit.artistName, cc, albums: al.length, exemples: al.slice(0, 3).map(r => r.collectionName + " (" + String(r.releaseDate || "").slice(0, 4) + ")")};
    break;
  }
  return out;
}

const only = process.argv.slice(2);
const files = fs.readdirSync(CAND).filter(f => f.endsWith(".txt")).filter(f => !only.length || only.includes(f.replace(/\.txt$/, "")));
fs.mkdirSync(OUT, {recursive: true});
const resPath = path.join(OUT, "resultats.json");
const results = fs.existsSync(resPath) ? JSON.parse(fs.readFileSync(resPath, "utf8")) : {};
for (const f of files) {
  const genre = f.replace(/\.txt$/, ""), lines = fs.readFileSync(path.join(CAND, f), "utf8").split("\n").map(l => l.trim()).filter(l => l && !l.startsWith("#"));
  results[genre] = [];
  console.log(`\n== ${genre} : ${lines.length} candidats`);
  for (const line of lines) {
    const [n, dec, c, tier, m = "", ja = ""] = line.split("|").map(x => x.trim());
    const cand = {line, n, ja: ja || null};
    const here = existing.get(genre)?.has(ukey(n));
    const elsewhere = [...existing.entries()].filter(([g, set]) => g !== genre && set.has(ukey(n))).map(([g]) => g);
    const r = here ? {deezer: null, apple: null} : await check(cand);
    const best = here ? 0 : Math.max(r.deezer?.albums || 0, r.apple?.albums || 0);
    const verdict = here ? "déjà là" : best >= 2 ? "ok" : best === 1 ? "faible" : "introuvable";
    results[genre].push({line, n, dec, c, tier, m, ja: ja || null, verdict, ailleurs: elsewhere, ...r});
    console.log(`  ${verdict.padEnd(11)} ${n}  · Deezer ${r.deezer ? r.deezer.albums : "-"} · Apple ${r.apple ? r.apple.albums : "-"}${elsewhere.length ? "  (aussi dans " + elsewhere.join(", ") + ")" : ""}`);
    fs.writeFileSync(resPath, JSON.stringify(results, null, 1));
  }
}
console.log("\nRésultats : " + path.relative(ROOT, resPath));
