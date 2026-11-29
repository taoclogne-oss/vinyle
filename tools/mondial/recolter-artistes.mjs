#!/usr/bin/env node
/* =====================================================================
   ATLAS MONDIAL — étape 2 : candidats artistes de chaque genre (Wikidata), avant vérification.
   Pour chaque genre relié (tools/mondial/liens.json, lien « exact » ou « proche » validé dans valides.json) :
   · artistes (personnes ou groupes) dont le genre Wikidata est celui-ci ;
   · venant du pays du genre (nationalité / pays d'origine) — obligatoire ;
   · actifs pendant l'époque du genre (début d'activité, création du groupe ou naissance + 18 ans) ;
   · identifiants Deezer / Apple Music quand Wikidata les connaît (identité sûre, pas d'homonyme).
   + les artistes fondateurs déjà écrits dans mondial.ts (recherchés sur Wikidata par leur nom).
   Résultat : tools/mondial/candidats.json
   Usage : node tools/mondial/recolter-artistes.mjs [id…]
   ===================================================================== */
import path from "node:path";
import {OUT, readWorld, sparqlBig, ukey, readJSON, writeJSON} from "./commun.mjs";
import {decision} from "./decision.mjs";

const FILE = path.join(OUT, "candidats.json");
const cands = readJSON(FILE, {});
const only = process.argv.slice(2);
const NOW = 2026;
const MAX_GENRES = 5;
/* métiers musicaux (musicien, chanteur, rappeur, auteur-compositeur, compositeur, parolier, DJ, guitariste, pianiste, saxophoniste,
   batteur, producteur, bassiste, trompettiste, violoniste, percussionniste, claviériste, musicien de jazz, chef d'orchestre,
   organiste, instrumentiste, multi-instrumentiste) — et métiers du sport, exclus */
const MUSIC_JOBS = "Q639669 Q177220 Q2252262 Q488205 Q36834 Q753110 Q822146 Q130857 Q855091 Q486748 Q12800682 Q386854 Q183945 Q584301 Q12377274 Q1259917 Q1278335 Q2643890 Q15981151 Q158852 Q765778 Q1327329 Q1955150".split(" ").map(q => "wd:" + q).join(" ");
/* (+ acteurs, acteurs de cinéma / télévision, mannequins, personnalités de télévision : célébrités qui ont « aussi » chanté) */
const SPORT_JOBS = "Q2066131 Q3665646 Q19204627 Q937857 Q13474373 Q11338576 Q10871364 Q11513337 Q10833314 Q33999 Q10798782 Q10800557 Q4610556 Q947873".split(" ").map(q => "wd:" + q).join(" ");
const year = v => { const m = /^(-?\d{4})/.exec(String(v || "").replace(/^\+/, "")); return m ? +m[1] : null; };

/* lien utilisable pour chercher des artistes : décidé à la relecture (decision.mjs) */
const usable = (id) => { const d = decision(id); return d && d.art ? d : null; };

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

/** début / fin d'activité d'un artiste (null = inconnu) */
function span(r) {
  const start = year(r.wstart) || year(r.made) || (year(r.born) ? year(r.born) + 18 : null);
  return {start, end: year(r.wend)};
}
/** l'artiste a-t-il été actif pendant l'époque du genre ? (genres sans date : on ne filtre pas) */
function inEra(g, s) {
  if (!g.debut) return true;
  if (s.start == null) return false;                      // dans le doute, on enlève
  const gEnd = g.fin || NOW;
  return s.start <= gEnd && (s.end == null || s.end >= g.debut) && s.start >= g.debut - 25;
}
/** décennies où l'artiste appartient au genre (pour le filtre d'époque des albums dans le bac) */
function decades(g, s) {
  const a = Math.max(g.debut || 1900, s.start || g.debut || 1900), b = Math.min(g.fin || NOW, s.end || NOW);
  const out = []; for (let d = Math.floor(a / 10) * 10; d <= b; d += 10) out.push(d);
  return out;
}

const world = readWorld().filter(g => only.length ? only.includes(g.id) : !(g.id in cands));
let n = 0;
/* 3 requêtes Wikidata en parallèle au plus (le service en accepte 5 par adresse) */
const queue = world.slice();
await Promise.all([0, 1, 2].map(async () => { while (queue.length) await harvest(queue.shift()); }));

async function harvest(g) {
  const out = [], seen = new Set();
  /* 1) fondateurs écrits dans l'Atlas (déjà choisis à la main) */
  /* (vérifiés ensuite sur Deezer par leur nom exact, comme les candidats sans identifiant ; si Wikidata les connaît, l'étape 2 complète) */
  const founders = new Map();
  for (const name of g.fondateurs) {
    const rec = {n: name, src: "fondateur", qid: null, dz: null, am: null, start: null, end: null, dec: decades(g, {start: null, end: null}), sl: 999};
    out.push(rec); founders.set(ukey(name), rec);
  }
  /* 2) Wikidata : même genre + même pays + bonne époque */
  const l = usable(g.id);
  if (l) {
    const r = await sparqlBig(wdQuery(l.qid));
    if (!r) console.log("  ! requête Wikidata échouée pour " + g.id);
    for (const b of (r && r.results && r.results.bindings) || []) {
      const rec = {n: val(b, "aLabel"), qid: val(b, "a").split("/").pop(), sl: +val(b, "s"), dz: val(b, "dzid"), am: val(b, "amid"), born: val(b, "born"), made: val(b, "made"), wstart: val(b, "wstart"), wend: val(b, "wend"), isos: (val(b, "isos") || "").split(",").filter(Boolean)};
      if (!rec.n || /^Q\d+$/.test(rec.n) || seen.has(ukey(rec.n))) continue;
      const f = founders.get(ukey(rec.n));
      if (f) {   // fondateur connu de Wikidata pour ce genre : on prend ses identifiants et ses dates
        const s = span(rec); Object.assign(f, {qid: rec.qid, dz: rec.dz ? +rec.dz : null, am: rec.am ? +rec.am : null, start: s.start, end: s.end, dec: decades(g, s)});
        seen.add(ukey(rec.n)); continue;
      }
      if (!rec.isos.includes(g.pays)) continue;
      if (+val(b, "ng") > MAX_GENRES) continue;                    // star rattachée à tout et n'importe quoi : dans le doute, non
      const s = span(rec); if (!inEra(g, s)) continue;
      seen.add(ukey(rec.n));
      out.push({n: rec.n, src: "wikidata", qid: rec.qid, dz: rec.dz ? +rec.dz : null, am: rec.am ? +rec.am : null, start: s.start, end: s.end, dec: decades(g, s), sl: rec.sl});
    }
  }
  cands[g.id] = out;
  console.log(`${String(++n).padStart(3)} ${g.nom.padEnd(34)} ${l ? "" : "(sans lien) "}${out.length} candidats · ${out.filter(x => x.dz).length} avec id Deezer`);
  writeJSON(FILE, cands);
}
