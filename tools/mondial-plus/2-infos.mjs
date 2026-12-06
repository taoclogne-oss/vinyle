#!/usr/bin/env node
/* =====================================================================
   ATLAS « PLUS » — étape 2 : ce que Wikidata sait de chaque candidat (requêtes groupées, polies).
   noms en 6 langues, pays d'origine (P495), lieu de naissance du genre (P740, avec coordonnées),
   année d'apparition (P571), genres parents (P279), nombre de Wikipédias, titres des articles fr/en.
   Sortie : infos.json  {qid: {...}}   (reprise possible : les fiches déjà lues ne sont pas redemandées)
   ===================================================================== */
import path from "node:path";
import {fileURLToPath} from "node:url";
import {sparqlBig, readJSON, writeJSON, sleep} from "../mondial/commun.mjs";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const cands = readJSON(path.join(HERE, "candidats.json"), {});
const FILE = path.join(HERE, "infos.json"), infos = readJSON(FILE, {});
const LANGS = ["fr", "en", "es", "de", "it", "ja"];
const todo = Object.keys(cands).filter(q => !infos[q]);
const year = v => { const m = /^(-?\d{4})/.exec(String(v || "").replace(/^\+/, "")); return m ? +m[1] : null; };
console.log(`à lire : ${todo.length}`);
for (let i = 0; i < todo.length; i += 80) {
  const batch = todo.slice(i, i + 80);
  const q = `SELECT ?g ${LANGS.map(l => "?" + l).join(" ")} ?sl ?tfr ?ten (MIN(?inc0) AS ?inc)
 (GROUP_CONCAT(DISTINCT ?iso; separator=",") AS ?isos)
 (GROUP_CONCAT(DISTINCT CONCAT(STRAFTER(STR(?loc), "entity/"), "~", STR(?coord)); separator="|") AS ?locs)
 (GROUP_CONCAT(DISTINCT STRAFTER(STR(?par), "entity/"); separator=",") AS ?pars) WHERE {
  VALUES ?g { ${batch.map(x => "wd:" + x).join(" ")} }
  ${LANGS.map(l => `OPTIONAL { ?g rdfs:label ?${l} FILTER(LANG(?${l}) = "${l}") }`).join("\n  ")}
  OPTIONAL { ?g wikibase:sitelinks ?sl }
  OPTIONAL { ?afr schema:about ?g ; schema:isPartOf <https://fr.wikipedia.org/> ; schema:name ?tfr }
  OPTIONAL { ?aen schema:about ?g ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?ten }
  OPTIONAL { ?g wdt:P571 ?inc0 }
  OPTIONAL { ?g wdt:P495 ?c . ?c wdt:P297 ?iso }
  OPTIONAL { ?g wdt:P740 ?loc . ?loc wdt:P625 ?coord }
  OPTIONAL { ?g wdt:P279 ?par }
} GROUP BY ?g ${LANGS.map(l => "?" + l).join(" ")} ?sl ?tfr ?ten`;
  const r = await sparqlBig(q);
  if (!r) { console.log("lot " + i + " : pas de réponse, on passe"); continue; }
  for (const b of r.results.bindings) {
    const id = b.g.value.split("/").pop(), v = k => b[k] ? b[k].value : "";
    if (infos[id]) continue;
    infos[id] = {n: Object.fromEntries(LANGS.map(l => [l, v(l)])), sl: +v("sl") || 0, tfr: v("tfr"), ten: v("ten"), inc: year(v("inc")),
      isos: v("isos") ? v("isos").split(",") : [],
      locs: v("locs") ? v("locs").split("|").map(s => { const [q2, c] = s.split("~"); const m = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(c || ""); return m ? {q: q2, ll: [+m[1], +m[2]]} : null; }).filter(Boolean) : [],
      pars: v("pars") ? v("pars").split(",") : []};
  }
  writeJSON(FILE, infos);
  process.stdout.write(`  ${Math.min(i + 80, todo.length)}/${todo.length}\n`);
  await sleep(1500);
}
const all = Object.values(infos);
console.log(`lus : ${all.length} ; avec pays : ${all.filter(x => x.isos.length).length} ; avec lieu précis : ${all.filter(x => x.locs.length).length} ; avec article fr : ${all.filter(x => x.tfr).length} ; en : ${all.filter(x => x.ten).length}`);
