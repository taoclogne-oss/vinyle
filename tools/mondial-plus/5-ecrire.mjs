#!/usr/bin/env node
/* =====================================================================
   ATLAS « PLUS » — étape 5 : écrit les nouveaux genres dans l'appli et dans la chaîne de l'Atlas.
   · src/data/mondial-plus.ts : une ligne par genre, au format de mondial.ts (sans ADN, fondateurs ni histoire :
     la fiche montre l'article Wikipédia). Lu par mondial.ts et par tools/mondial/commun.mjs (readWorld).
   · src/i18n/content/<langue>/g5.ts : nom et pays dans les 5 autres langues (noms Wikidata ; pays d'après le téléphone).
   · tools/mondial/liens.json : lien Wikidata « exact » (titres des articles fr/en).
   · tools/mondial/candidats.json : artistes candidats (artistes.json) → vérifiés par tools/mondial/verifier-artistes.mjs.
   Pays inconnu : celui de la majorité des artistes vérifiés (au moins 2 et 60 %) ; sinon le genre est écarté (--final).
   Sans --final : les genres encore sans pays sont écrits provisoirement (pays vide), le temps de vérifier leurs artistes.
   Usage : node tools/mondial-plus/5-ecrire.mjs [--final]
   ===================================================================== */
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, "../.."), MON = path.join(ROOT, "tools/mondial");
const J = (f, d) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : d;
const W = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 1));
const FINAL = process.argv.includes("--final");
const ukey = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}]+/gu, "");

const genres = J(path.join(HERE, "genres.json"), []);
const arts = J(path.join(HERE, "artistes.json"), {});
const verifies = J(path.join(MON, "verifies.json"), {});
const ctry = fs.readFileSync(path.join(ROOT, "src/data/countries.js"), "utf8");
const COUNTRIES = JSON.parse(/export const COUNTRIES = (\[[\s\S]*?\]);/.exec(ctry)[1]);
const C = Object.fromEntries(COUNTRIES.map(c => [c.c, c]));
const src = fs.readFileSync(path.join(ROOT, "src/data/mondial.ts"), "utf8");
const atlas = /const RAW = `([\s\S]*?)`/.exec(src)[1].trim().split("\n").map(l => l.split("|"));
/* noms Wikidata souvent en minuscules (« rock alternatif ») : majuscule initiale, comme les autres genres de l'Atlas */
const clean = s => { const t = String(s || "").replace(/[|`\n\r]/g, " ").replace(/\s+/g, " ").trim(); return t.charAt(0).toLocaleUpperCase("fr") + t.slice(1); };
const LANGS = ["en", "es", "de", "it", "ja"];
const cname = (code, l) => { try { return new Intl.DisplayNames([l], {type: "region"}).of(code === "UK" ? "GB" : code) || C[code].name; } catch (e) { return C[code].name; } };

/* pays d'un genre : Wikidata / nom, sinon majorité des artistes vérifiés */
/* corrections à la main quand le nombre d'artistes trompe sur le berceau (origine bien établie) */
const FORCE = {earlyreggae: "JM", grindcore: "UK"};
function placeOf(g) {
  if (FORCE[g.id]) return FORCE[g.id];
  const kept = (verifies[g.id] && verifies[g.id].kept) || [];
  const byName = new Map((arts[g.id] || []).map(a => [ukey(a.n), a]));
  /* plusieurs pays selon Wikidata : celui qui a le plus d'artistes vérifiés (égalité : le premier de Wikidata) */
  if (g.pays && g.isos && g.isos.length > 1) {
    const n = Object.fromEntries(g.isos.map(i => [i, 0]));
    for (const k of kept) { const a = byName.get(ukey(k.n)); for (const i of new Set((a && a.isos) || [])) if (i in n) n[i]++; }
    return g.isos.reduce((best, i) => n[i] > n[best] ? i : best, g.pays);
  }
  if (g.pays) return g.pays;
  if (kept.length < 2) return null;
  /* part calculée parmi les artistes dont le pays est connu (Wikidata ne le donne pas toujours) : au moins 2 et 60 % */
  const count = {}; let known = 0;
  for (const k of kept) { const a = byName.get(ukey(k.n)), is = new Set((a && a.isos) || []); if (is.size) known++; for (const i of is) count[i] = (count[i] || 0) + 1; }
  const [best, n] = Object.entries(count).sort((a, b) => b[1] - a[1])[0] || [];
  return best && C[best] && n >= 2 && n / known >= 0.6 ? best : null;
}
const out = [], dropped = [];
for (const g of genres) {
  const pays = placeOf(g);
  if (!pays) { if (FINAL) { dropped.push(g.id); continue; } out.push({...g, pays: "", ll: [0, 0]}); continue; }
  out.push({...g, pays});
}
/* positions : spirale autour du centre du pays (les genres déjà dans l'Atlas pour ce pays comptent dans la spirale) */
const before = {}; atlas.forEach(p => { before[p[2]] = (before[p[2]] || 0) + 1; });
const byC = {}; out.filter(g => g.pays).forEach(g => (byC[g.pays] ||= []).push(g));
for (const [c, list] of Object.entries(byC)) {
  list.sort((a, b) => b.sl - a.sl);
  const R = Math.min(5, 8 / (C[c].k || 5)), [lon, lat] = C[c].ll, off = before[c] || 0, tot = list.length + off;
  list.forEach((g, k) => {
    const j = k + off, r = R * Math.sqrt((j + 0.6) / (tot + 0.6)), a = j * 2.39996;
    g.ll = [+(lon + r * Math.cos(a) / Math.max(0.35, Math.cos(lat * Math.PI / 180))).toFixed(2), +(lat + r * Math.sin(a)).toFixed(2)];
  });
}
/* lieux précis (6-lieux.mjs) : ville de naissance (Wikipédia), sinon ville des artistes, sinon ville de musique du pays, points écartés */
const LIEUX = J(path.join(HERE, "lieux.json"), {});
for (const g of out) { const L = LIEUX[g.id]; if (L && g.pays) { g.ll = L.ll; g.ville = L.how === "wiki" ? L.ville : null; } }
out.sort((a, b) => (a.pays || "~").localeCompare(b.pays || "~") || b.sl - a.sl);

/* 1) src/data/mondial-plus.ts */
const lines = out.map(g => [g.id, clean(g.n.fr || g.n.en), g.pays, g.ville ? clean(g.ville.fr || g.ville.en) : g.pays ? C[g.pays].name : "", g.ll.join(","), g.fam, g.inc ? g.inc + "–" : "—", "", "", "", ""].join("|"));
fs.writeFileSync(path.join(ROOT, "src/data/mondial-plus.ts"), `/* =====================================================================
   ATLAS « PLUS » — genres ajoutés le 06/12/2026 (liste Every Noise at Once de Tao, genres reconnus par Wikidata).
   Fichier généré par tools/mondial-plus/5-ecrire.mjs : ne pas éditer à la main.
   Même format que mondial.ts ; pas d'ADN, de fondateurs ni d'histoire écrits à la main : la fiche montre
   l'article Wikipédia du genre (tools/mondial/liens.json). « Ville » = ville de naissance d'après Wikipédia, sinon le pays.
   Pays : Wikidata (pays d'origine), sinon écrit dans le nom, sinon celui de la majorité des artistes vérifiés.
   ===================================================================== */
export const RAW_PLUS = \`
${lines.join("\n")}
\`;
`);
/* 2) noms et pays traduits */
for (const l of LANGS) {
  const tl = out.map(g => [g.id, clean(g.n[l] || g.n.en || g.n.fr), g.ville ? clean(g.ville[l] || g.ville.en || g.ville.fr) : g.pays ? clean(cname(g.pays, l)) : "", "", ""].join("|"));
  fs.writeFileSync(path.join(ROOT, `src/i18n/content/${l}/g5.ts`), `/* Genres ajoutés (Atlas « plus ») — ${l}. id|nom|pays|| (généré par tools/mondial-plus/5-ecrire.mjs) */\nexport default \`\n${tl.join("\n")}\n\`;\n`);
}
/* 3) liens Wikipédia exacts + 4) candidats artistes, dans la chaîne de l'Atlas */
const liens = J(path.join(MON, "liens.json"), {}), cands = J(path.join(MON, "candidats.json"), {});
for (const g of genres) {
  if (!out.find(x => x.id === g.id)) { delete liens[g.id]; continue; }
  liens[g.id] = {qid: g.q, label: g.n.fr || g.n.en, fr: g.tfr || "", en: g.ten || "", sur: "exact", score: 9, plus: true};
  if (arts[g.id]) cands[g.id] = arts[g.id].map(({isos, ...a}) => a);   // (pas encore récoltés : rien, ils viendront au prochain passage)
}
W(path.join(MON, "liens.json"), liens); W(path.join(MON, "candidats.json"), cands);
console.log(`${out.length} genres écrits (${out.filter(g => !g.pays).length} encore sans pays)${FINAL ? ` · écartés sans pays : ${dropped.length}` : ""}`);
