#!/usr/bin/env node
/* =====================================================================
   ATLAS MONDIAL — étape 1 (version rapide) : on télécharge UNE fois tous les genres musicaux de Wikidata
   (libellés et alias fr/en, pages Wikipédia, pays d'origine), puis on fait la correspondance ici, sans
   bombarder Wikimedia de requêtes.
   · « exact » : un libellé ou alias identique à notre nom (ou à la partie entre parenthèses) ;
   · « proche » : nom ressemblant (souvent le genre parent) → relu avant usage (valides.json) ;
   · aucun mot en commun → pas de lien.
   Un lien « exact » déjà présent dans liens.json est gardé si la nouvelle passe n'en trouve pas d'exact.
   Résultat : tools/mondial/liens.json   (puis relecture : valides.json ; puis node tools/mondial/ecrire-liens.mjs)
   Chaîne complète : lier-local → ecrire-liens → recolter-artistes → verifier-artistes (exclusions : exclus.json)
   ===================================================================== */
import fs from "node:fs";
import path from "node:path";
import {OUT, readWorld, sparqlBig, ukey, readJSON, writeJSON} from "./commun.mjs";

const CACHE = path.join(OUT, "wd-genres.json");
async function download() {
  if (fs.existsSync(CACHE)) return readJSON(CACHE);
  const base = `{ ?q wdt:P31 wd:Q188451 } UNION { ?q wdt:P279 ?p . ?p wdt:P31 wd:Q188451 }`;
  const parts = {
    lab: `SELECT ?q ?l WHERE { ${base} ?q rdfs:label ?l FILTER(LANG(?l) = "fr" || LANG(?l) = "en") }`,
    alias: `SELECT ?q ?l WHERE { ${base} ?q skos:altLabel ?l FILTER(LANG(?l) = "fr" || LANG(?l) = "en") }`,
    wiki: `SELECT ?q ?l ?w WHERE { ${base} ?w schema:about ?q ; schema:name ?l . FILTER(STRSTARTS(STR(?w), "https://fr.wikipedia.org/") || STRSTARTS(STR(?w), "https://en.wikipedia.org/")) }`,
    iso: `SELECT ?q ?l WHERE { ${base} ?q wdt:P495 ?c . ?c wdt:P297 ?l }`
  };
  const by = {};
  const get = q => by[q] || (by[q] = {lf: null, le: null, fr: null, en: null, isos: [], alias: []});
  for (const [k, query] of Object.entries(parts)) {
    const r = await sparqlBig(query); if (!r) throw new Error("téléchargement Wikidata impossible (" + k + ")");
    for (const b of r.results.bindings) {
      const x = get(b.q.value.split("/").pop()), l = b.l.value, lang = b.l["xml:lang"];
      if (k === "lab") { if (lang === "fr") x.lf = l; else x.le = l; }
      else if (k === "alias") x.alias.push(l);
      else if (k === "wiki") { if (b.w.value.startsWith("https://fr.")) x.fr = l; else x.en = l; }
      else if (!x.isos.includes(l)) x.isos.push(l);
    }
    console.log(k + " : " + r.results.bindings.length + " lignes");
  }
  writeJSON(CACHE, by);
  return by;
}

const STOP = new Set(["de", "du", "des", "la", "le", "les", "et", "d", "l", "musique", "music", "musica", "the", "of", "and", "y", "en", "scene", "style"]);
const words = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 1 && !STOP.has(w));
const wsame = (a, b) => a === b || (a.length >= 4 && b.length >= 4 && (a.startsWith(b.slice(0, Math.max(4, b.length - 3))) || b.startsWith(a.slice(0, Math.max(4, a.length - 3)))));
/* ressemblance : mots de notre nom retrouvés dans le libellé, pénalisée si le libellé a beaucoup d'autres mots */
const sim = (nom, label) => { const a = words(nom), b = words(label); if (!a.length || !b.length) return 0; const hit = a.filter(w => b.some(x => wsame(w, x))).length; return hit ? hit / a.length - 0.1 * Math.max(0, b.length - hit) : 0; };
const variants = nom => { const m = /^(.*?)\s*\((.+)\)\s*$/.exec(nom); return m ? [m[2], m[1], nom] : nom.includes(" & ") ? [nom, ...nom.split(" & ")] : [nom]; };

const wd = await download();
const ents = Object.entries(wd);
console.log(ents.length + " genres musicaux Wikidata");
const old = readJSON(path.join(OUT, "liens.json"), {});
const liens = {};
let ex = 0, pr = 0, none = 0;
for (const g of readWorld()) {
  const vs = variants(g.nom), keys = new Set(vs.map(ukey));
  let best = null;
  for (const [qid, x] of ents) {
    if (!x.fr && !x.en) continue;                                   // sans page Wikipédia : inutile ici
    const labels = [x.lf, x.le, ...x.alias].filter(Boolean);
    const exact = labels.some(l => keys.has(ukey(l)));
    let score = exact ? 2 : Math.max(0, ...vs.flatMap(v => labels.map(l => sim(v, l))));
    if (score <= 0) continue;
    if (x.isos.includes(g.pays)) score += 0.3;                     // même pays d'origine : bon signe
    if (!best || score > best.score) best = {qid, label: x.lf || x.le, fr: x.fr, en: x.en, sur: exact ? "exact" : "proche", score: +score.toFixed(2)};
  }
  const o = old[g.id];
  if (o && o.sur === "exact" && (!best || best.sur !== "exact")) best = o;
  liens[g.id] = best || {qid: null, label: null, fr: null, en: null, sur: null};
  if (!best) none++; else if (best.sur === "exact") ex++; else pr++;
}
writeJSON(path.join(OUT, "liens.json"), liens);
console.log(`exact ${ex} · proche ${pr} (à relire) · aucun ${none}`);
