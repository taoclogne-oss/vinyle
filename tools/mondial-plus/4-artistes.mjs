#!/usr/bin/env node
/* =====================================================================
   ATLAS « PLUS » — étape 4 : candidats artistes de chaque nouveau genre (Wikidata), avant vérification.
   Même requête que tools/mondial/recolter-artistes.mjs (musiciens de métier ou groupes, jamais sportifs ni acteurs,
   pas plus de 5 genres), même filtre d'époque. Pays : celui du genre s'il est connu ; sinon tous les pays sont gardés
   (leur pays sert ensuite à placer le genre, 6-ecrire.mjs).
   Sortie : artistes.json   (reprise possible)
   ===================================================================== */
import path from "node:path";
import {fileURLToPath} from "node:url";
import {sparqlBig, ukey, readJSON, writeJSON} from "../mondial/commun.mjs";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const genres = readJSON(path.join(HERE, "genres.json"), []);
const FILE = path.join(HERE, "artistes.json"), cands = readJSON(FILE, {});
const NOW = 2026, MAX_GENRES = 5;
const MUSIC_JOBS = "Q639669 Q177220 Q2252262 Q488205 Q36834 Q753110 Q822146 Q130857 Q855091 Q486748 Q12800682 Q386854 Q183945 Q584301 Q12377274 Q1259917 Q1278335 Q2643890 Q15981151 Q158852 Q765778 Q1327329 Q1955150".split(" ").map(q => "wd:" + q).join(" ");
const SPORT_JOBS = "Q2066131 Q3665646 Q19204627 Q937857 Q13474373 Q11338576 Q10871364 Q11513337 Q10833314 Q33999 Q10798782 Q10800557 Q4610556 Q947873".split(" ").map(q => "wd:" + q).join(" ");
const year = v => { const m = /^(-?\d{4})/.exec(String(v || "").replace(/^\+/, "")); return m ? +m[1] : null; };
function wdQuery(qid) {
  /* personnes : musiciens de métier seulement (chanteur, rappeur, compositeur… sont des « musiciens »), jamais des sportifs ;
     on compte aussi le nombre de genres de l'artiste (trop de genres = star polyvalente, rattachement douteux) */
  return `SELECT ?a ?aLabel (MAX(?sl) AS ?s) (SAMPLE(?dz) AS ?dzid) (SAMPLE(?am) AS ?amid) (MIN(?b) AS ?born) (MIN(?inc) AS ?made) (MIN(?ws) AS ?wstart) (MAX(?we) AS ?wend) (GROUP_CONCAT(DISTINCT ?iso; separator=",") AS ?isos) (COUNT(DISTINCT ?gg) AS ?ng) WHERE {
  ?a wdt:P136 wd:${qid} .
  { ?a wdt:P31 wd:Q5 . ?a wdt:P106 ?job . VALUES ?job { ${MUSIC_JOBS} } FILTER NOT EXISTS { ?a wdt:P106 ?sport . VALUES ?sport { ${SPORT_JOBS} } } }
  UNION { ?a wdt:P31/wdt:P279* wd:Q215380 }
  ?a wdt:P136 ?gg .
  ?a wikibase:sitelinks ?sl .
  OPTIONAL { ?a wdt:P2722 ?dz } OPTIONAL { ?a wdt:P2850 ?am }
  OPTIONAL { ?a wdt:P569 ?b } OPTIONAL { ?a wdt:P571 ?inc } OPTIONAL { ?a wdt:P2031 ?ws } OPTIONAL { ?a wdt:P2032 ?we }
  OPTIONAL { ?a wdt:P27|wdt:P495|wdt:P17 ?c . ?c wdt:P297 ?iso }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en,mul". }
} GROUP BY ?a ?aLabel ORDER BY DESC(?s) LIMIT 250`;
}
const val = (b, k) => b[k] ? b[k].value : null;
const iso2 = i => (i === "GB" ? "UK" : i);
function span(r) { const start = year(r.wstart) || year(r.made) || (year(r.born) ? year(r.born) + 18 : null); return {start, end: year(r.wend)}; }
function inEra(g, s) { if (!g.inc) return true; if (s.start == null) return false; return s.start <= NOW && (s.end == null || s.end >= g.inc) && s.start >= g.inc - 25; }
function decades(g, s) { const a = Math.max(g.inc || 1900, s.start || g.inc || 1900), b = Math.min(NOW, s.end || NOW); const o = []; for (let d = Math.floor(a / 10) * 10; d <= b; d += 10) o.push(d); return o; }
const queue = genres.filter(g => !(g.id in cands));
let n = 0, dirty = 0;
console.log("à chercher : " + queue.length);
await Promise.all([0, 1, 2].map(async () => { while (queue.length) await harvest(queue.shift()); }));
writeJSON(FILE, cands);
async function harvest(g) {
  const r = await sparqlBig(wdQuery(g.q));
  if (!r) { console.log("  ! échec " + g.id); return; }
  const out = [], seen = new Set();
  for (const b of r.results.bindings) {
    const rec = {n: val(b, "aLabel"), qid: val(b, "a").split("/").pop(), sl: +val(b, "s"), dz: val(b, "dzid"), am: val(b, "amid"), born: val(b, "born"), made: val(b, "made"), wstart: val(b, "wstart"), wend: val(b, "wend"), isos: (val(b, "isos") || "").split(",").filter(Boolean).map(iso2)};
    if (!rec.n || /^Q\d+$/.test(rec.n) || seen.has(ukey(rec.n))) continue;
    /* plusieurs pays d'origine selon Wikidata (rock alternatif : Royaume-Uni, États-Unis) : artistes de tous ces pays (le genre est placé ensuite où ils sont le plus nombreux) */
    const ok = g.isos && g.isos.length > 1 ? g.isos : g.pays ? [g.pays] : null;
    if (ok && !rec.isos.some(i => ok.includes(i))) continue;
    if (+val(b, "ng") > MAX_GENRES) continue;
    const s = span(rec); if (!inEra(g, s)) continue;
    seen.add(ukey(rec.n));
    out.push({n: rec.n, src: "wikidata", qid: rec.qid, dz: rec.dz ? +rec.dz : null, am: rec.am ? +rec.am : null, start: s.start, end: s.end, dec: decades(g, s), sl: rec.sl, isos: rec.isos});
  }
  cands[g.id] = out;
  if (++dirty >= 20) { writeJSON(FILE, cands); dirty = 0; }
  if (++n % 50 === 0) console.log(n + " genres lus");
}
console.log("fini : " + Object.keys(cands).length + " genres, dont " + Object.values(cands).filter(a => a.length).length + " avec au moins un candidat");
