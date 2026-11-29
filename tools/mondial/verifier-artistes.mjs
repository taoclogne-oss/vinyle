#!/usr/bin/env node
/* =====================================================================
   ATLAS MONDIAL — étape 3 : vérification des candidats (même exigence que les scènes signées).
   Un artiste est GARDÉ seulement si :
   · son identité est sûre : identifiant Deezer donné par Wikidata, OU un seul artiste Deezer porte exactement son nom ;
   · il a au moins un vrai album ou EP en écoute (hors compilations, best-of, karaoké…) ;
   · sans identifiant Wikidata (nom seul) et genre daté d'après 1965 : au moins un album sorti pendant son époque
     dans le genre (évite les homonymes d'une autre époque).
   Dans le doute : enlevé. Un genre sans artiste vérifié n'aura pas d'artistes (juste sa fiche).
   Résultat : tools/mondial/verifies.json   puis   src/data/mondial-artistes.ts (généré)
   Usage : node tools/mondial/verifier-artistes.mjs [id…]
   ===================================================================== */
import fs from "node:fs";
import path from "node:path";
import {ROOT, OUT, readWorld, sleep, ukey, readJSON, writeJSON} from "./commun.mjs";

const COMP = /best of|greatest|collection|essential|anthology|hits|ultimate|platinum|gold|\blive\b|the great |grandes [eé]xitos|[eé]xitos|lo mejor|sus mejores|o melhor|grandes sucessos|meilleur|succ[eè]s|int[eé]gral|antolog|colecci[oó]n|cole[cç][aã]o|i grandi successi|il meglio|a[nñ]os sin|tribute|karaoke/i;
const MAX_PER_GENRE = 30;
const EXCLUS = readJSON(path.join(OUT, "exclus.json"), {});
const cands = readJSON(path.join(OUT, "candidats.json"), {});
const FILE = path.join(OUT, "verifies.json");
const done = readJSON(FILE, {});
/* un même artiste dans plusieurs genres : une seule vérification Deezer (gardée sur disque pour les reprises) */
const MEMO_FILE = path.join(OUT, "verif-cache.json");
const memo = new Map(Object.entries(readJSON(MEMO_FILE, {})));
let memoDirty = 0;
const saveMemo = () => { writeJSON(MEMO_FILE, Object.fromEntries(memo)); memoDirty = 0; };

let last = 0;
async function dz(url) {
  for (let k = 0; k < 4; k++) {
    const w = last + 130 - Date.now(); if (w > 0) await sleep(w); last = Date.now();
    try {
      const r = await fetch(url); if (!r.ok) { await sleep(1500); continue; }
      const d = await r.json(); if (d && d.error) { if (d.error.code === 4) { await sleep(5000); continue; } return null; }
      return d;
    } catch (e) { await sleep(1500); }
  }
  return null;
}
async function albumsOf(id) {
  const d = await dz(`https://api.deezer.com/artist/${id}/albums?limit=100`);
  return ((d && d.data) || []).filter(x => (x.record_type === "album" || x.record_type === "ep") && x.title && !COMP.test(x.title))
    .map(x => ({t: x.title, y: +(String(x.release_date || "").slice(0, 4)) || null, gen: x.genre_id > 0 ? x.genre_id : null}));
}
/* styles Deezer compatibles avec une famille (Rap 116, R&B 165, Électro 106, Dance 113, Soul & Funk 169, Rock 152, Alternative 85,
   Metal 464, Blues 153, Pop 132, Folk 466, Jazz 129, Classique 98, Reggae 144). Familles très variées (latine, afro, folk,
   savantes, pop) : pas de contrôle, les styles Deezer y sont trop grossiers. */
const FAM_DZ = {hiphop: [116, 165, 106, 113, 169], rock: [152, 85, 464, 153, 132, 466], electro: [106, 113, 85, 132, 116],
  jazz: [129, 169, 153, 98, 85], soul: [169, 165, 132, 113, 153, 129, 116, 144]};
/* styles régionaux Deezer (Afrique 2, Asie 16, Latine 197, Brésil 75, Inde 81) : acceptés pour les genres « larges » (rock, rap…)
   d'ailleurs, jamais pour les genres précis (blues, country, jazz, reggae) */
const REG = [2, 16, 197, 75, 81];
/* règles par genre (mot-clé du nom) : plus précises que la famille. Première règle qui correspond = celle qu'on applique. */
/* (option : part minimale d'albums dans ces styles ; 0,5 par défaut) */
const GENRE_DZ = [
  [/blues/i, [153, 152]],          // (Deezer range presque tout le blues en « Rock » : Muddy Waters = 38 albums « Rock »)
  [/country|bluegrass|honky/i, [84], 0.3],
  [/reggae|ska\b|rocksteady|dancehall|\bdub\b|mento|lovers rock/i, [144]],
  [/jazz|bebop|swing/i, [129, 169]],
  [/\brap\b|hip-?hop|drill|\btrap\b|grime|hyphy|gengetone|singeli/i, [116, 165, ...REG]],
  [/metal/i, [464, 152]],
  [/punk|grunge|\brock\b|shoegaze|\bemo\b|psych/i, [152, 85, 464, 466, ...REG]],
  [/techno|house|trance|électro|electro|dubstep|drum'n'bass|gabber|idm|ambient|eurodance|rave|italo|synth|ebm|new beat|garage/i, [106, 113, 85, 132, ...REG]],
  [/soul|funk|disco|r&b|gospel|doo-?wop|new jack|go-go/i, [169, 165, 113, 132, 116], 0.6]
];
const ruleOf = g => { const r = GENRE_DZ.find(([re]) => re.test(g.nom)); return r ? {ok: r[1], min: r[2] || 0.5} : FAM_DZ[g.fam] ? {ok: FAM_DZ[g.fam], min: 0.5} : null; };
const rulesFor = g => { const r = ruleOf(g); return r ? r.ok.concat(r.min) : null; };
/** l'artiste est-il assez dans des styles compatibles ? (au moins 3 albums au style connu, sinon on ne juge pas) */
function styleOk(al, g) {
  const r = ruleOf(g); if (!r) return true;
  const known = al.filter(x => x.gen); if (known.length < 3) return true;
  return known.filter(x => r.ok.includes(x.gen)).length / known.length >= r.min;
}

async function check(c, g) {
  const key = (c.dz || "") + "|" + ukey(c.n) + "|" + (rulesFor(g) || []).join(".") + "|" + ((g.debut || 0) >= 1965 ? c.dec.join(".") : "");
  if (memo.has(key)) return memo.get(key);
  let res = {ok: false, why: ""};
  if (c.dz) {
    const a = await dz(`https://api.deezer.com/artist/${c.dz}`);
    if (!a || !a.id) res = {ok: false, why: "id Deezer mort"};
    else { const al = await albumsOf(a.id); res = !al.length ? {ok: false, why: "aucun album"} : !styleOk(al, g) ? {ok: false, why: "surtout un autre style"} : {ok: true, dz: a.id, name: a.name, albums: al.length, how: "id"}; }
  } else {
    const s = await dz("https://api.deezer.com/search/artist?q=" + encodeURIComponent(c.n) + "&limit=25");
    let exact = ((s && s.data) || []).filter(x => ukey(x.name) === ukey(c.n)).sort((a, b) => (b.nb_fan || 0) - (a.nb_fan || 0));
    /* plusieurs fiches au même nom : on garde la fiche dominante seulement si elle écrase les autres (10× plus d'auditeurs,
       au moins 1 000) — ce sont alors des doublons de la même personne ; sinon, vrais homonymes : dans le doute, non */
    if (exact.length > 1 && (exact[0].nb_fan || 0) >= 1000 && (exact[0].nb_fan || 0) >= 10 * (exact[1].nb_fan || 0)) exact = [exact[0]];
    if (!exact.length) res = {ok: false, why: "introuvable"};
    else if (exact.length > 1) res = {ok: false, why: "homonymes (" + exact.length + ")"};
    else {
      const al = await albumsOf(exact[0].id);
      const strictEra = (g.debut || 0) >= 1965;
      const era = !strictEra || al.some(x => x.y && c.dec.includes(Math.floor(x.y / 10) * 10));
      res = !al.length ? {ok: false, why: "aucun album"} : !era ? {ok: false, why: "albums hors époque (homonyme ?)"} : !styleOk(al, g) ? {ok: false, why: "surtout un autre style"} : {ok: true, dz: exact[0].id, name: exact[0].name, albums: al.length, how: "nom"};
    }
  }
  memo.set(key, res); if (++memoDirty >= 50) saveMemo();
  return res;
}

const world = readWorld();
const only = process.argv.slice(2);
let n = 0;
for (const g of world) {
  if (only.length ? !only.includes(g.id) : (g.id in done)) continue;
  const list = cands[g.id] || [], kept = [], dropped = [], ex = new Set((EXCLUS[g.id] || []).map(ukey));
  for (const c of list) {
    if (kept.length >= MAX_PER_GENRE) break;
    if (ex.has(ukey(c.n))) { dropped.push({n: c.n, why: "exclu à la relecture"}); continue; }
    const r = await check(c, g);
    /* genre ancien (avant 1965 ou sans date) : les dates des albums en ligne sont celles des rééditions → pas de filtre d'époque */
    if (r.ok) kept.push({n: r.name || c.n, dz: r.dz, am: c.am || null, dec: g.debut && g.debut >= 1965 ? c.dec : [], src: c.src, how: r.how});
    else dropped.push({n: c.n, why: r.why});
  }
  done[g.id] = {kept, dropped};
  console.log(`${String(++n).padStart(3)} ${g.nom.padEnd(34)} gardés ${String(kept.length).padStart(2)} / ${list.length}`);
  writeJSON(FILE, done);
}

saveMemo();

/* ---------- fichier de l'app : une ligne par genre, artistes séparés par « ; », champs par « , » ----------
   id|Nom,idDeezer,idApple,décennies(1970.1980)|… */
const lines = world.map(g => {
  const k = (done[g.id] && done[g.id].kept) || []; if (!k.length) return null;
  return g.id + "|" + k.map(a => [a.n.replace(/[|;,]/g, " "), a.dz, a.am || "", a.dec.join(".")].join(",")).join(";");
}).filter(Boolean);
const ts = `/* =====================================================================
   ATLAS MONDIAL — artistes VÉRIFIÉS par genre (fichier généré par tools/mondial/verifier-artistes.mjs : ne pas éditer à la main).
   Source des candidats : Wikidata (genre + pays + époque) et les fondateurs de l'Atlas ;
   vérification : identité Deezer sûre + au moins un vrai album en écoute. Un genre absent = aucun artiste vérifié.
   Format : id|Nom,idDeezer,idApple,décennies(1970.1980);…
   ===================================================================== */
const RAW = \`
${lines.join("\n")}
\`;
export interface WorldArtist { n: string; dz: number; am: number | null; dec: number[] }
export const WORLD_ARTISTS: Map<string, WorldArtist[]> = new Map(RAW.trim().split("\\n").filter(Boolean).map(line => {
  const [id, rest] = line.split("|");
  return [id, rest.split(";").map(s => { const [n, dz, am, dec] = s.split(","); return {n, dz: +dz, am: am ? +am : null, dec: dec ? dec.split(".").map(Number) : []}; })];
}));
`;
fs.writeFileSync(path.join(ROOT, "src/data/mondial-artistes.ts"), ts);
console.log(`\n${lines.length} genres avec artistes vérifiés → src/data/mondial-artistes.ts`);
