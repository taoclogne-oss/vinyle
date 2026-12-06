#!/usr/bin/env node
/* =====================================================================
   ATLAS MONDIAL — étape 4 : popularité de chaque genre (pour le curseur Familier ↔ Aventure et la densité de la carte).
   Deux mesures publiques, rien d'inventé :
   · notoriété : nombre de langues dans lesquelles Wikipédia a un article sur le genre (fiches Wikidata, 50 genres par requête) ;
   · écoute : nombre de fans Deezer des 3 artistes VÉRIFIÉS du genre les plus suivis (src/data/mondial-artistes.ts).
   Score 0–100 = rang parmi les 394 genres : 60 % notoriété + 40 % écoute (une seule mesure disponible : elle seule ;
   aucune : 0, c.-à-d. classé « rare », et signalé). Rareté = 100 − popularité.
   Les réponses sont gardées dans tools/mondial/popularite-cache.json (reprise possible, pas de requête en double).
   Résultat : src/data/mondial-popularite.ts (généré : ne pas éditer à la main)
   Usage : node tools/mondial/popularite.mjs            (complète le cache puis écrit le fichier)
           node tools/mondial/popularite.mjs --hors-ligne (écrit le fichier avec le cache seul)
   ===================================================================== */
import fs from "node:fs";
import path from "node:path";
import {ROOT, OUT, readWorld, sleep, getJSON, readJSON, writeJSON} from "./commun.mjs";

const OFFLINE = process.argv.includes("--hors-ligne");
const CACHE_FILE = path.join(OUT, "popularite-cache.json");
const cache = readJSON(CACHE_FILE, {wiki: {}, fans: {}});
const save = () => writeJSON(CACHE_FILE, cache);

/* ---------- données de l'Atlas (lues dans les fichiers générés) ---------- */
const rawOf = file => /const RAW = `([\s\S]*?)`/.exec(fs.readFileSync(path.join(ROOT, file), "utf8"))[1].trim().split("\n").filter(Boolean);
const world = readWorld();
/* seulement les fiches Wikidata du genre LUI-MÊME (« e ») : un lien vers le genre parent (« p ») mesurerait le parent */
const QID = new Map(rawOf("src/data/mondial-liens.ts").map(l => l.split("|")).filter(p => p[4] === "e").map(p => [p[0], p[1]]));
const ARTISTS = new Map(rawOf("src/data/mondial-artistes.ts").map(l => {
  const [id, rest] = l.split("|");
  return [id, (rest || "").split(";").filter(Boolean).map(a => { const [n, dz] = a.split(","); return {n, dz: +dz || 0}; }).filter(a => a.dz)];
}));

/* ---------- 1. notoriété : articles Wikipédia par genre (fiches Wikidata, 50 par requête, une requête par seconde) ----------
   On compte les liens vers une édition linguistique de Wikipédia (frwiki, enwiki, jawiki…), pas Commons ni Wikiquote. */
const NOT_WIKIPEDIA = new Set(["commonswiki", "specieswiki", "metawiki", "wikidatawiki", "mediawikiwiki", "sourceswiki", "incubatorwiki",
  "outreachwiki", "wikimaniawiki", "foundationwiki", "wikifunctionswiki", "testwiki", "test2wiki", "testwikidatawiki"]);
const wikipediaCount = sitelinks => Object.keys(sitelinks || {}).filter(k => /^[a-z0-9_]+wiki$/.test(k) && !NOT_WIKIPEDIA.has(k)).length;
async function wiki() {
  const todo = [...new Set([...QID.values()])].filter(q => !(q in cache.wiki));
  if (!todo.length || OFFLINE) return;
  console.log(`Wikidata : ${todo.length} genres…`);
  for (let i = 0; i < todo.length; i += 50) {
    const part = todo.slice(i, i + 50);
    const r = await getJSON(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${part.join("|")}&props=sitelinks&format=json`);
    if (!r || !r.entities) throw new Error("Wikidata ne répond pas : relance plus tard");
    for (const q of part) { const e = r.entities[q]; cache.wiki[q] = e && !e.missing ? wikipediaCount(e.sitelinks) : 0; }
    save();
  }
}

/* ---------- 2. écoute : fans Deezer de chaque artiste vérifié ---------- */
let last = 0;
async function dz(url) {
  for (let k = 0; k < 4; k++) {
    const w = last + 130 - Date.now(); if (w > 0) await sleep(w); last = Date.now();
    try {
      const r = await fetch(url, {signal: AbortSignal.timeout(20000)}); if (!r.ok) { await sleep(1500); continue; }
      const d = await r.json(); if (d && d.error) { if (d.error.code === 4) { await sleep(5000); continue; } return null; }
      return d;
    } catch (e) { await sleep(1500); }
  }
  return null;
}
async function fans() {
  const ids = [...new Set([...ARTISTS.values()].flat().map(a => a.dz))].filter(id => !(id in cache.fans));
  if (!ids.length || OFFLINE) return;
  console.log(`Deezer : ${ids.length} artistes (environ ${Math.ceil(ids.length * .14 / 60)} min)…`);
  let n = 0;
  for (const id of ids) {
    const d = await dz(`https://api.deezer.com/artist/${id}`);
    cache.fans[id] = d && typeof d.nb_fan === "number" ? d.nb_fan : null;
    if (++n % 100 === 0) { save(); process.stdout.write(`  ${n}/${ids.length}\n`); }
  }
  save();
}

/* ---------- 3. score ---------- */
/** rang de chaque valeur parmi les autres, de 0 (la plus petite) à 1 (la plus grande), ex æquo au même rang */
function ranks(values) {
  const known = values.filter(v => v != null).sort((a, b) => a - b), N = known.length;
  const pos = new Map();
  for (let i = 0; i < N;) { let j = i; while (j + 1 < N && known[j + 1] === known[i]) j++; pos.set(known[i], N > 1 ? ((i + j) / 2) / (N - 1) : 1); i = j + 1; }
  return values.map(v => v == null ? null : pos.get(v));
}
function compute() {
  const rows = world.map(g => {
    const qid = QID.get(g.id), langs = qid != null && qid in cache.wiki ? cache.wiki[qid] : null;
    const f = (ARTISTS.get(g.id) || []).map(a => cache.fans[a.dz]).filter(x => typeof x === "number").sort((a, b) => b - a);
    return {id: g.id, nom: g.nom, fam: g.fam, langs, fans: f.length ? f.slice(0, 3).reduce((s, x) => s + x, 0) : null};
  });
  const pL = ranks(rows.map(r => r.langs)), pF = ranks(rows.map(r => r.fans));
  rows.forEach((r, i) => {
    const a = pL[i], b = pF[i];
    r.pop = Math.round(100 * (a != null && b != null ? .6 * a + .4 * b : a != null ? a : b != null ? b : 0));
    r.src = (a != null ? "w" : "") + (b != null ? "d" : "") || "-";
  });
  return rows;
}

function write(rows) {
  const lines = rows.map(r => [r.id, r.pop, r.langs ?? "", r.fans ?? "", r.src].join("|"));
  const ts = `/* =====================================================================
   ATLAS MONDIAL — popularité de chaque genre (fichier généré par tools/mondial/popularite.mjs : ne pas éditer à la main).
   Popularité 0–100 = rang parmi tous les genres de l'Atlas (394 + ajoutés le 06/12) : 60 % notoriété (nombre de langues où Wikipédia a un article sur le genre,
   d'après Wikidata) + 40 % écoute (fans Deezer des 3 artistes vérifiés du genre les plus suivis).
   Une seule mesure connue : elle seule ; aucune : 0 (classé « rare »). Rareté = 100 − popularité.
   Format : id|popularité|langues Wikipédia|fans Deezer (3 artistes)|mesures (w = Wikipédia, d = Deezer, - = aucune)
   ===================================================================== */
const RAW = \`
${lines.join("\n")}
\`;
export interface GenrePop { pop: number; langs: number | null; fans: number | null; src: string }
export const POPULARITE: Map<string, GenrePop> = new Map(RAW.trim().split("\\n").filter(Boolean).map(line => {
  const [id, pop, langs, fans, src] = line.split("|");
  return [id, {pop: +pop, langs: langs ? +langs : null, fans: fans ? +fans : null, src}];
}));
/** popularité d'un genre (0 = très rare … 100 = très connu) ; inconnu : 0 */
export const popularite = (id: string) => POPULARITE.get(id)?.pop ?? 0;
/** rareté d'un genre (100 − popularité) */
export const rarete = (id: string) => 100 - popularite(id);
`;
  fs.writeFileSync(path.join(ROOT, "src/data/mondial-popularite.ts"), ts);
}

await wiki();
await fans();
const rows = compute();
write(rows);
const by = [...rows].sort((a, b) => b.pop - a.pop);
const show = r => `${String(r.pop).padStart(3)}  ${r.nom}  (${r.langs ?? "?"} langues · ${r.fans != null ? r.fans.toLocaleString("fr-FR") + " fans" : "pas d'artiste"})`;
console.log("\nLes 15 plus populaires :\n" + by.slice(0, 15).map(show).join("\n"));
console.log("\nLes 15 plus rares :\n" + by.slice(-15).map(show).join("\n"));
const cnt = s => rows.filter(r => r.src === s).length;
console.log(`\nMesures : les deux ${cnt("wd")} · Wikipédia seule ${cnt("w")} · Deezer seule ${cnt("d")} · aucune ${cnt("-")}`);
console.log("→ src/data/mondial-popularite.ts (" + rows.length + " genres)");
