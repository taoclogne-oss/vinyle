#!/usr/bin/env node
/* =====================================================================
   ATLAS « PLUS » — étape 3 : chaque candidat devient un genre de l'Atlas (sans rien inventer).
   · Pays : celui de Wikidata (P495) ; sinon un pays écrit dans le nom (« Belarusian hip hop » → BY).
     Sans pays : pays = null → décidé plus tard d'après les artistes vérifiés (6-ecrire.mjs), sinon écarté.
     (Le pays du genre parent a été essayé puis abandonné le 06/12 : trop d'erreurs, ex. Zeuhl placé au Japon.)
   · Position : calculée à la fin (6-ecrire.mjs), au centre du pays, en spirale.
   · Famille : celle du genre parent s'il est dans l'Atlas, sinon mots-clés du nom et des parents.
   · Années : année d'apparition Wikidata (P571) si connue.
   · Pas d'ADN, de fondateurs ni d'histoire écrits : la fiche montre l'article Wikipédia (lien exact).
   Sortie : genres.json (+ ecartes.json avec la raison)
   ===================================================================== */
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, "../..");
const J = f => JSON.parse(fs.readFileSync(path.join(HERE, f), "utf8"));
const infos = J("infos.json"), cands = J("candidats.json"), wd = J("../mondial/wd-genres.json"), liens = J("../mondial/liens.json");
const src = fs.readFileSync(path.join(ROOT, "src/data/mondial.ts"), "utf8");
const atlas = /const RAW = `([\s\S]*?)`/.exec(src)[1].trim().split("\n").map(l => l.split("|"));
const atlasById = Object.fromEntries(atlas.map(p => [p[0], {pays: p[2], fam: p[5], nom: p[1]}]));
const atlasQ = {}; for (const [id, l] of Object.entries(liens)) if (l && l.qid && atlasById[id]) atlasQ[l.qid] = atlasById[id];
const ctry = fs.readFileSync(path.join(ROOT, "src/data/countries.js"), "utf8");
const COUNTRIES = JSON.parse(/export const COUNTRIES = (\[[\s\S]*?\]);/.exec(ctry)[1]);
const C = Object.fromEntries(COUNTRIES.map(c => [c.c, c]));
const iso2 = i => (i === "GB" ? "UK" : i);
/* scènes signées (src/data/genres) : ne pas les doubler */
const scenes = fs.readdirSync(path.join(ROOT, "src/data/genres")).flatMap(f => [...fs.readFileSync(path.join(ROOT, "src/data/genres", f), "utf8").matchAll(/nom: "([^"]+)"/g)].map(m => m[1]));
const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const sceneParts = new Set(scenes.flatMap(s => s.split(/&| et | and /).map(norm)).filter(Boolean));
const atlasNames = new Set(atlas.map(p => norm(p[1])));
/* parties des noms de l'Atlas (« Soul & R&B » → soul, r b) : « Soul » seul serait un doublon */
const atlasParts = new Set(atlas.flatMap(p => p[1].split(/&| et | and |\/| · /).map(norm)).filter(x => x.length > 2));
/* pas des genres : pratique religieuse, étiquette régionale trop large (06/12) */
const NOT_GENRE = new Set(["mantra", "latin music"]);
/* doublons d'un genre de l'Atlas sous un autre nom (vus dans le Bac le 06/12 : « Chicago house » = « House de Chicago ») */
const DUP_Q = new Set(["Q106508649", "Q1026089", "Q1071961", "Q3437823", "Q65943851", "Q7855391"]);

/* pays écrits dans le nom anglais (adjectifs et villes les plus courants) */
const DEMO = {american: "US", usa: "US", boston: "US", chicago: "US", detroit: "US", texas: "US", california: "US", "new york": "US", "new orleans": "US", memphis: "US", atlanta: "US", houston: "US", miami: "US", "los angeles": "US", seattle: "US", louisiana: "US", appalachian: "US",
  british: "UK", english: "UK", scottish: "UK", welsh: "UK", irish: "IE", london: "UK", manchester: "UK", bristol: "UK", canadian: "CA", quebec: "CA", mexican: "MX", brazilian: "BR", argentine: "AR", argentinian: "AR", chilean: "CL", peruvian: "PE", colombian: "CO", venezuelan: "VE", cuban: "CU", "puerto rican": "PR", dominican: "DO", jamaican: "JM", haitian: "HT", trinidadian: "TT", bolivian: "BO", uruguayan: "UY", paraguayan: "PY", ecuadorian: "EC", panamanian: "PA",
  french: "FR", german: "DE", italian: "IT", spanish: "ES", catalan: "ES", basque: "ES", portuguese: "PT", dutch: "NL", belgian: "BE", swiss: "CH", austrian: "AT", swedish: "SE", norwegian: "NO", danish: "DK", finnish: "FI", icelandic: "IS", polish: "PL", czech: "CZ", slovak: "SK", hungarian: "HU", romanian: "RO", bulgarian: "BG", greek: "GR", serbian: "RS", croatian: "HR", bosnian: "BA", slovenian: "SI", albanian: "AL", macedonian: "MK", ukrainian: "UA", russian: "RU", belarusian: "BY", lithuanian: "LT", latvian: "LV", estonian: "EE", turkish: "TR", armenian: "AM", georgian: "GE", azerbaijani: "AZ",
  israeli: "IL", lebanese: "LB", syrian: "SY", iraqi: "IQ", iranian: "IR", persian: "IR", egyptian: "EG", moroccan: "MA", algerian: "DZ", tunisian: "TN", saudi: "SA", kuwaiti: "KW", yemeni: "YE", afghan: "AF", pakistani: "PK", indian: "IN", bengali: "BD", bangladeshi: "BD", nepali: "NP", "sri lankan": "LK", punjabi: "IN", tamil: "IN", chinese: "CN", china: "CN", cantonese: "HK", "hong kong": "HK", taiwanese: "TW", japanese: "JP", korean: "KR", mongolian: "MN", vietnamese: "VN", thai: "TH", cambodian: "KH", khmer: "KH", lao: "LA", burmese: "MM", malaysian: "MY", indonesian: "ID", filipino: "PH", philippine: "PH",
  australian: "AU", "new zealand": "NZ", nigerian: "NG", ghanaian: "GH", senegalese: "SN", malian: "ML", ivorian: "CI", cameroonian: "CM", congolese: "CD", kenyan: "KE", tanzanian: "TZ", ugandan: "UG", ethiopian: "ET", somali: "SO", angolan: "AO", mozambican: "MZ", zimbabwean: "ZW", zambian: "ZM", "south african": "ZA", malagasy: "MG", cape_verdean: "CV", "cape verdean": "CV", sudanese: "SD", rwandan: "RW", beninese: "BJ", togolese: "TG", guinean: "GN", gabonese: "GA"};
const REGION = /\b(african|arab|arabic|latin|latino|balkan|nordic|scandinavian|asian|european|caribbean|celtic|middle eastern|oriental|gypsy|romani|slavic|andean|pan|world|global|international)\b/;
const fromName = s => { if (REGION.test(norm(s))) return null; const n = " " + norm(s) + " "; let best = null; for (const [k, v] of Object.entries(DEMO)) if (n.includes(" " + k.replace(/_/g, " ") + " ") && (!best || k.length > best[0].length)) best = [k, v]; return best ? best[1] : null; };

const ownIsos = q => (infos[q] && infos[q].isos.length ? infos[q].isos : wd[q] && wd[q].isos && wd[q].isos.length ? wd[q].isos : atlasQ[q] ? [atlasQ[q].pays] : []).map(iso2);
function countryOf(q) {
  const i = infos[q], names = [i.n.en, ...cands[q].en];
  const hint = names.map(fromName).find(Boolean);
  const own = ownIsos(q);
  if (own.length) return {pays: hint && own.includes(hint) ? hint : own[0], how: "wikidata"};
  if (hint) return {pays: hint, how: "nom"};
  return null;
}
const FAMKW = [["hiphop", /hip ?hop|\brap\b|trap|drill|grime|horrorcore|crunk|phonk|boom bap|bounce/], ["jazz", /jazz|\bswing\b|bebop|\bbop\b|big band|dixieland|ragtime/],
  ["soul", /soul|funk|disco|r&b|rhythm and blues|gospel|doo ?wop|new jack/], ["electro", /electro|techno|house|trance|drum and bass|jungle|dubstep|ambient|idm|edm|breakbeat|breaks|garage|hardstyle|hardcore techno|gabber|chiptune|synth|electronic|dance music|downtempo|trip hop|eurobeat|vaporwave|glitch|industrial|club/],
  ["rock", /rock|punk|metal|grunge|emo|hardcore|shoegaze|surf|noise|post|indie|psychedelic|garage rock|stoner|doom|sludge|screamo|mathcore|djent/],
  ["latin", /latin|salsa|cumbia|reggaeton|tango|bossa|samba|merengue|bachata|bolero|mariachi|ranchera|norte|banda|son\b|forro|calypso|soca|zouk|mambo|cha cha|vallenato|axe|pagode|sertanejo|funk carioca|dembow|champeta|kompa|chicha/],
  ["afro", /afro|african|highlife|juju|mbalax|soukous|rumba congo|kwaito|amapiano|gqom|bongo flava|benga|makossa|coupe decale|ndombolo|zouglou|marrabenta|kizomba|semba|taarab|gnawa|chaabi|rai\b|kuduro/],
  ["art", /classical|opera|baroque|romantic|renaissance|medieval|sacred|hymn|choral|chamber|symphon|contemporary music|minimalism|serialism|avant garde|gregorian|motet|cantata|oratorio|liturg/],
  ["roots", /folk|traditional|country|bluegrass|blues|polka|celtic|reggae|ska|dub|mento|world|ethnic|tribal|gypsy|klezmer|flamenco|fado|rebetiko|throat/],
  ["pop", /pop|chanson|idol|ballad|schlager|cabaret|easy listening|lounge|teen|bubblegum|karaoke|enka|kayokyoku/]];
function famOf(q) {
  const names = q2 => [infos[q2] && infos[q2].n.en, wd[q2] && wd[q2].le, ...((cands[q2] && cands[q2].en) || [])].filter(Boolean).map(norm).join(" ");
  const kw = s => { for (const [f, re] of FAMKW) if (re.test(s)) return f; return null; };
  const own = kw(names(q)); if (own) return own;
  let level = infos[q].pars.slice(); const seen = new Set([q]);
  for (let d = 0; d < 3 && level.length; d++) {
    for (const p of level) { if (atlasQ[p]) return atlasQ[p].fam; const f = kw(names(p)); if (f) return f; }
    level = level.flatMap(p => (infos[p] && infos[p].pars) || []).filter(p => !seen.has(p) && seen.add(p));
  }
  return "pop";
}
const used = new Set(atlas.map(p => p[0]));
const slug = s => { let b = norm(s).replace(/ /g, "").slice(0, 18) || "genre"; let id = b, k = 2; while (used.has(id)) id = b + k++; used.add(id); return id; };

const out = [], dropped = [];
for (const [q, i] of Object.entries(infos)) {
  const fr = i.n.fr || i.n.en, en = i.n.en || i.n.fr;
  if (!fr) { dropped.push({q, why: "sans nom"}); continue; }
  if (!i.tfr && !i.ten) { dropped.push({q, n: fr, why: "sans article Wikipédia (fr/en)"}); continue; }
  if (atlasNames.has(norm(fr)) || sceneParts.has(norm(fr)) || sceneParts.has(norm(en))) { dropped.push({q, n: fr, why: "déjà dans l'Atlas (scène signée)"}); continue; }
  if (atlasParts.has(norm(fr)) || atlasParts.has(norm(en))) { dropped.push({q, n: fr, why: "déjà dans l'Atlas (partie d'un nom)"}); continue; }
  if (DUP_Q.has(q)) { dropped.push({q, n: fr, why: "déjà dans l'Atlas (autre nom)"}); continue; }
  if (NOT_GENRE.has(norm(en))) { dropped.push({q, n: fr, why: "pas un genre musical"}); continue; }
  const c = countryOf(q);
  if (c && !C[c.pays]) { dropped.push({q, n: fr, why: "pays inconnu de la carte (" + c.pays + ")"}); continue; }
  out.push({q, id: slug(en), n: i.n, pays: c ? c.pays : null, isos: c && c.how === "wikidata" ? ownIsos(q).filter(x => C[x]) : [], how: c ? c.how : "artistes", fam: famOf(q), inc: i.inc && i.inc > 1000 && i.inc <= 2026 ? i.inc : null, tfr: i.tfr, ten: i.ten, sl: i.sl});
}
fs.writeFileSync(path.join(HERE, "genres.json"), JSON.stringify(out, null, 1));
fs.writeFileSync(path.join(HERE, "ecartes.json"), JSON.stringify(dropped, null, 1));
const cnt = k => Object.entries(out.reduce((m, g) => (m[g[k]] = (m[g[k]] || 0) + 1, m), {})).sort((a, b) => b[1] - a[1]);
console.log(`genres : ${out.length} · écartés : ${dropped.length}`);
console.log("écartés par raison :", JSON.stringify(cnt.call(null, "x") && Object.entries(dropped.reduce((m, d) => (m[d.why.replace(/ \(.*/, "")] = (m[d.why.replace(/ \(.*/, "")] || 0) + 1, m), {}))));
console.log("pays trouvé par :", JSON.stringify(cnt("how")));
console.log("familles :", JSON.stringify(cnt("fam")));
console.log("pays (top 15) :", JSON.stringify(cnt("pays").slice(0, 15)));
