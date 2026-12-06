#!/usr/bin/env node
/* =====================================================================
   ATLAS « PLUS » — étape 6 : OÙ placer chaque genre ajouté (demande de Tao le 06/12 : pas de points agglutinés).
   Trois niveaux, du plus sûr au moins sûr :
   1. ville de naissance du genre : champ « cultural_origins » de l'infobox Wikipédia (anglais), premier lieu lié
      qui a des coordonnées et se trouve dans le pays du genre (« Late 1980s, Seattle » → Seattle). Affichée sur la fiche.
   2. sinon, la ville d'où viennent le plus d'artistes vérifiés du genre (lieu de formation du groupe, sinon
      lieu de naissance ; au moins 3 artistes et 30 % de ceux dont le lieu est connu) : endroit cohérent avec l'histoire, mais PAS affiché comme ville
      de naissance (la fiche garde seulement le pays).
   3. sinon, une ville de musique du même pays (villes des artistes vérifiés de tous les genres de ce pays),
      choisie pour ne pas gêner sur la carte.
   Puis chaque point est écarté des autres (direction irrégulière, vers l'intérieur du pays).
   Sortie : lieux.json { id: {ll:[lon,lat], how: "wiki"|"artistes"|"pays", ville: {fr,en,es,de,it,ja} | null} }
   Usage : node tools/mondial-plus/6-lieux.mjs   (réponses gardées dans lieux-cache.json)
   ===================================================================== */
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {ROOT, OUT as MON, sparqlBig, getJSON, ukey, readJSON, writeJSON} from "../mondial/commun.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CACHE = path.join(HERE, "lieux-cache.json"), cache = readJSON(CACHE, {wt: {}, pg: {}, wd: {}, art: {}});
const save = () => writeJSON(CACHE, cache);
const genres = readJSON(path.join(HERE, "genres.json"), []);
const arts = readJSON(path.join(HERE, "artistes.json"), {});
const verifies = readJSON(path.join(MON, "verifies.json"), {});
const plus = fs.readFileSync(path.join(ROOT, "src/data/mondial-plus.ts"), "utf8").split("\n").map(l => l.split("|")).filter(p => p.length > 8);
const PAYS = Object.fromEntries(plus.map(p => [p[0], p[2]]));
const list = genres.filter(g => PAYS[g.id]);
const ctry = fs.readFileSync(path.join(ROOT, "src/data/countries.js"), "utf8");
const C = Object.fromEntries(JSON.parse(/export const COUNTRIES = (\[[\s\S]*?\]);/.exec(ctry)[1]).map(c => [c.c, c]));
const src = fs.readFileSync(path.join(ROOT, "src/data/mondial.ts"), "utf8");
const atlas = /const RAW = `([\s\S]*?)`/.exec(src)[1].trim().split("\n").map(l => l.split("|"));
const iso2 = i => (i === "GB" ? "UK" : i);
const LANGS = ["fr", "en", "es", "de", "it", "ja"];
const chunk = (a, n) => Array.from({length: Math.ceil(a.length / n)}, (_, i) => a.slice(i * n, i * n + n));

/* ---------- 1. infobox Wikipédia : lieux liés dans « cultural_origins » ---------- */
async function wikitexts() {
  const todo = [...new Set(list.map(g => g.ten).filter(t => t && !(t in cache.wt)))];
  console.log("Wikipédia (infobox) : " + todo.length + " articles");
  for (const part of chunk(todo, 50)) {
    const r = await getJSON("https://en.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&format=json&formatversion=2&redirects=1&titles=" + encodeURIComponent(part.join("|")));
    if (!r || !r.query) { console.log("  ! échec"); continue; }
    const back = {}; for (const x of [...(r.query.normalized || []), ...(r.query.redirects || [])]) back[x.to] = x.from;
    for (const p of r.query.pages || []) {
      const txt = p.revisions && p.revisions[0] && p.revisions[0].slots.main.content || "";
      const m = /\|\s*cultural_origins?\s*=([\s\S]*?)(?:\n\s*\||\n\}\})/i.exec(txt);
      const links = m ? [...m[1].matchAll(/\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/g)].map(x => x[1].trim()) : [];
      let t = p.title; while (back[t]) t = back[t];
      cache.wt[t] = links; cache.wt[p.title] = links;
    }
    for (const t of part) if (!(t in cache.wt)) cache.wt[t] = [];
    save();
  }
}
/* titres liés → élément Wikidata + coordonnées */
async function pages() {
  const todo = [...new Set(Object.values(cache.wt).flat())].filter(t => !(t in cache.pg));
  console.log("Lieux liés : " + todo.length);
  for (const part of chunk(todo, 50)) {
    const r = await getJSON("https://en.wikipedia.org/w/api.php?action=query&prop=pageprops|coordinates&ppprop=wikibase_item&format=json&formatversion=2&redirects=1&titles=" + encodeURIComponent(part.join("|")));
    if (!r || !r.query) { console.log("  ! échec"); continue; }
    const back = {}; for (const x of [...(r.query.normalized || []), ...(r.query.redirects || [])]) back[x.to] = x.from;
    for (const p of r.query.pages || []) {
      const v = {q: p.pageprops && p.pageprops.wikibase_item || null, ll: p.coordinates && p.coordinates[0] ? [p.coordinates[0].lon, p.coordinates[0].lat] : null};
      let t = p.title; cache.pg[t] = v; while (back[t]) { t = back[t]; cache.pg[t] = v; }
    }
    for (const t of part) if (!(t in cache.pg)) cache.pg[t] = {q: null, ll: null};
    save();
  }
}
/* éléments Wikidata : pays, est-ce un pays/continent, est-ce une ville, noms dans les 6 langues */
async function places(qids) {
  const todo = [...new Set(qids)].filter(q => q && !(q in cache.wd));
  console.log("Wikidata (lieux) : " + todo.length);
  for (const part of chunk(todo, 80)) {
    const r = await sparqlBig(`SELECT ?p (SAMPLE(?iso) AS ?c) (SAMPLE(?self) AS ?s) (SAMPLE(?co) AS ?ll) (MAX(?town) AS ?city) ${LANGS.map(l => `(SAMPLE(?l_${l}) AS ?n_${l})`).join(" ")} WHERE {
      VALUES ?p { ${part.map(q => "wd:" + q).join(" ")} }
      OPTIONAL { ?p wdt:P17 ?k . ?k wdt:P297 ?iso . }
      OPTIONAL { ?p wdt:P297 ?self . }
      OPTIONAL { ?p wdt:P30 ?cont . FILTER NOT EXISTS { ?p wdt:P17 ?x } BIND(1 AS ?self) }
      OPTIONAL { ?p wdt:P625 ?co . }
      BIND(EXISTS { ?p wdt:P31/wdt:P279? wd:Q515 } || EXISTS { ?p wdt:P31/wdt:P279? wd:Q1549591 } || EXISTS { ?p wdt:P31/wdt:P279? wd:Q486972 } || EXISTS { ?p wdt:P31/wdt:P279? wd:Q1637706 } AS ?town)
      ${LANGS.map(l => `OPTIONAL { ?p rdfs:label ?l_${l} . FILTER(LANG(?l_${l}) = "${l}") }`).join("\n      ")}
    } GROUP BY ?p`);
    if (!r) { console.log("  ! échec"); continue; }
    for (const b of r.results.bindings) {
      const q = b.p.value.split("/").pop(), co = b.ll && /Point\(([-\d.]+) ([-\d.]+)\)/.exec(b.ll.value);
      cache.wd[q] = {c: b.c ? iso2(b.c.value) : null, country: !!b.s, city: b.city && (b.city.value === "true" || b.city.value === "1"), ll: co ? [+co[1], +co[2]] : null,
        n: Object.fromEntries(LANGS.map(l => [l, b["n_" + l] ? b["n_" + l].value : ""]))};
    }
    for (const q of part) if (!(q in cache.wd)) cache.wd[q] = {c: null, country: false, city: false, ll: null, n: {}};
    save();
  }
}
/* ---------- 2. lieu des artistes vérifiés : lieu de formation (groupes), sinon lieu de naissance ---------- */
const keptQids = g => {
  const by = new Map((arts[g.id] || []).map(a => [ukey(a.n), a]));
  return ((verifies[g.id] && verifies[g.id].kept) || []).map(k => by.get(ukey(k.n))).filter(a => a && a.qid).map(a => a.qid);
};
async function artistPlaces() {
  const todo = [...new Set(list.flatMap(keptQids))].filter(q => !(q in cache.art));
  console.log("Wikidata (artistes) : " + todo.length);
  for (const part of chunk(todo, 150)) {
    const r = await sparqlBig(`SELECT ?a (SAMPLE(?f) AS ?form) (SAMPLE(?b) AS ?born) WHERE {
      VALUES ?a { ${part.map(q => "wd:" + q).join(" ")} }
      OPTIONAL { ?a wdt:P740 ?f . } OPTIONAL { ?a wdt:P19 ?b . }
    } GROUP BY ?a`);
    if (!r) { console.log("  ! échec"); continue; }
    for (const b of r.results.bindings) cache.art[b.a.value.split("/").pop()] = (b.form || b.born) ? (b.form || b.born).value.split("/").pop() : null;
    for (const q of part) if (!(q in cache.art)) cache.art[q] = null;
    save();
  }
}

await wikitexts(); await pages();
await artistPlaces();
await places([...Object.values(cache.pg).map(p => p.q), ...Object.values(cache.art)]);

const W = q => q && cache.wd[q];
const usable = (q, pays) => { const w = W(q); return w && w.ll && !w.country && w.c === pays ? w : null; };
const res = {}, how = {wiki: 0, artistes: 0, pays: 0};
/* villes de musique de chaque pays (niveau 3) : lieux des artistes vérifiés, tous genres confondus */
const musicCities = {};
for (const g of list) for (const q of keptQids(g)) { const p = cache.art[q], w = usable(p, PAYS[g.id]); if (w && w.city) (musicCities[w.c] ||= {})[p] = ((musicCities[w.c] || {})[p] || 0) + 1; }
const hash = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };

/* villes connues (toutes celles rencontrées) : pour reconnaître une ville écrite dans le nom du genre (« Chicago blues ») */
const norm = s => " " + String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim() + " ";
const CITIES = Object.entries(cache.wd).filter(([, w]) => w.city && w.ll && w.c && (w.n.en || "").length >= 4);
const cityByLabel = (label, pays) => { const e = CITIES.find(([, w]) => w.n.en === label && w.c === pays); return e ? [e[0], e[1]] : null; };
/* lieu exact mais trop petit pour une fiche (une cité, un quartier) : on affiche la ville */
const SHOW_CITY = {drill: "Chicago", chicagodrill: "Chicago", ukdrill: "London"};
for (const g of list) {
  const pays = PAYS[g.id];
  /* 1. ville écrite dans le nom du genre (« Chicago blues », « Bakersfield sound ») : la plus longue trouvée */
  const nm = norm(g.n.en) + norm(g.n.fr);
  const inName = CITIES.filter(([, w]) => w.c === pays && nm.includes(norm(w.n.en))).sort((a, b) => b[1].n.en.length - a[1].n.en.length)[0];
  if (inName) { res[g.id] = {ll: inName[1].ll, how: "wiki", ville: inName[1].n, q: inName[0]}; how.wiki++; continue; }
  /* 2. Wikipédia : d'abord une ville, sinon une région / un État du pays */
  const linked = (cache.wt[g.ten] || []).map(t => cache.pg[t] && cache.pg[t].q).filter(Boolean);
  const okW = linked.map(q => [q, usable(q, pays)]).filter(x => x[1]);
  const best = okW.find(x => x[1].city) || okW[0];
  if (best && SHOW_CITY[g.id]) { const c = cityByLabel(SHOW_CITY[g.id], pays); if (c) best[1] = {...best[1], n: c[1].n}; }
  if (best) { res[g.id] = {ll: best[1].ll, how: "wiki", ville: best[1].n.fr || best[1].n.en ? best[1].n : null, q: best[0]}; how.wiki++; continue; }
  /* 2. ville la plus fréquente parmi les artistes vérifiés (au moins 2) */
  const cnt = {};
  for (const q of keptQids(g)) { const p = cache.art[q]; if (usable(p, pays)) cnt[p] = (cnt[p] || 0) + 1; }
  const [top, n] = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0] || [];
  const known = Object.values(cnt).reduce((a, b) => a + b, 0);
  if (top && n >= 3 && n / known >= 0.3) { res[g.id] = {ll: W(top).ll, how: "artistes", ville: null, q: top}; how.artistes++; continue; }
  /* 3. une ville de musique du pays (les 12 plus citées), choisie d'après le nom du genre ; sinon le centre du pays */
  const cities = Object.entries(musicCities[pays] || {}).sort((a, b) => b[1] - a[1]).slice(0, 12);
  if (cities.length) { const q = cities[Math.floor(hash(g.id) * cities.length)][0]; res[g.id] = {ll: W(q).ll, how: "pays", ville: null, q}; }
  else res[g.id] = {ll: C[pays].ll, how: "pays", ville: null, q: null};
  how.pays++;
}

/* ---------- écarter les points : jamais deux genres l'un sur l'autre ---------- */
const MIN = 0.45;   // degrés (≈ 50 km) entre deux points
const placed = atlas.map(p => p[4].split(",").map(Number));
const far = (ll) => placed.every(([x, y]) => { const dx = (x - ll[0]) * Math.cos(ll[1] * Math.PI / 180); return dx * dx + (y - ll[1]) ** 2 >= MIN * MIN; });
const order = list.slice().sort((a, b) => ({wiki: 0, artistes: 1, pays: 2}[res[a.id].how] - {wiki: 0, artistes: 1, pays: 2}[res[b.id].how]) || b.sl - a.sl);
for (const g of order) {
  const r = res[g.id], [lon, lat] = r.ll, [cx, cy] = C[PAYS[g.id]].ll;
  /* direction de départ : vers l'intérieur du pays (évite la mer pour les villes côtières), puis tour irrégulier */
  const inward = Math.atan2(cy - lat, (cx - lon) * Math.cos(lat * Math.PI / 180));
  let ll = [lon, lat];
  if (!far(ll)) {
    for (let k = 1; k < 400; k++) {
      /* toujours du côté « intérieur » (±75°) : jamais dans la mer ou un lac voisin de la ville */
      const rad = MIN * (0.9 + 0.08 * k ** 0.75), ang = inward + (hash(g.id + "·" + k) * 2 - 1) * 1.3;
      const cand = [lon + rad * Math.cos(ang) / Math.max(0.3, Math.cos(lat * Math.PI / 180)), lat + rad * Math.sin(ang)];
      if (far(cand)) { ll = cand; break; }
    }
  }
  r.ll = [+ll[0].toFixed(2), +ll[1].toFixed(2)]; placed.push(r.ll);
}
writeJSON(path.join(HERE, "lieux.json"), res);
console.log(`placés : ville de naissance (Wikipédia) ${how.wiki} · ville des artistes ${how.artistes} · ville de musique du pays ${how.pays}`);
for (const id of ["grunge", "hardrock", "alternativerock", "drill", "puntarock", "deathmetal"]) if (res[id]) console.log("  " + id + " → " + res[id].how + " " + (res[id].q && W(res[id].q) ? W(res[id].q).n.fr || W(res[id].q).n.en : "") + " " + res[id].ll);
