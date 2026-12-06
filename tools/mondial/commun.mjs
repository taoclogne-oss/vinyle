/* Outils de l'Atlas mondial : lecture des 394 genres (src/data/mondial.ts) et petits utilitaires réseau. */
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const OUT = path.join(ROOT, "tools/mondial");
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const ukey = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}]+/gu, "");
const UA = {"User-Agent": "phono-catalogue/1.0 (prototype non commercial)", "Accept": "application/json"};

/** les 394 genres, lus directement dans le texte de mondial.ts */
export function readWorld() {
  const src = fs.readFileSync(path.join(ROOT, "src/data/mondial.ts"), "utf8");
  let raw = /const RAW = `([\s\S]*?)`/.exec(src)[1].trim();
  /* + genres ajoutés le 06/12/2026 (src/data/mondial-plus.ts, tools/mondial-plus) ; sans pays = encore provisoires */
  const plusF = path.join(ROOT, "src/data/mondial-plus.ts");
  if (fs.existsSync(plusF)) { const m = /RAW_PLUS = `([\s\S]*?)`/.exec(fs.readFileSync(plusF, "utf8")); if (m && m[1].trim()) raw += "\n" + m[1].trim(); }
  return raw.split("\n").map(line => {
    const [id, nom, pays, ville, ll, fam, annees, adn, fondateurs, origine] = line.split("|");
    const ys = (annees.match(/\d{4}/g) || []).map(Number);
    return {id, nom, pays, ville, fam, annees, debut: ys[0] || null, fin: ys[1] || null, adn, origine,
      fondateurs: fondateurs ? fondateurs.split(";").map(s => s.trim()).filter(Boolean) : []};
  });
}

let last = 0;
/** GET JSON poli (Wikimedia) : une requête par seconde ; si on nous demande d'attendre (429 + Retry-After), on attend */
export async function getJSON(url, gap = 1000) {
  for (let k = 0; k < 8; k++) {
    const w = last + gap - Date.now(); if (w > 0) await sleep(w); last = Date.now();
    try {
      const r = await fetch(url, {headers: UA, signal: AbortSignal.timeout(30000)});
      if (r.status === 429) { const ra = +(r.headers.get("retry-after") || 30); process.stdout.write(`  (pause ${ra} s demandée par Wikimedia)\n`); await sleep((ra + 1) * 1000); continue; }
      if (r.status >= 500) { await sleep(5000 * (k + 1)); continue; }
      if (!r.ok) return null;
      return await r.json();
    } catch (e) { await sleep(2000); }
  }
  return null;
}
export const sparql = q => getJSON("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(q), 1000);
/** grosse requête SPARQL (POST, jusqu'à 90 s), une seule fois */
export async function sparqlBig(q) {
  for (let k = 0; k < 4; k++) {
    try {
      const r = await fetch("https://query.wikidata.org/sparql", {method: "POST", headers: {...UA, "Accept": "application/sparql-results+json", "Content-Type": "application/x-www-form-urlencoded"}, body: "query=" + encodeURIComponent(q), signal: AbortSignal.timeout(95000)});
      if (r.status === 429) { await sleep((+(r.headers.get("retry-after") || 30) + 1) * 1000); continue; }
      if (!r.ok) { console.log("SPARQL " + r.status + " : " + (await r.text()).slice(0, 200)); await sleep(5000); continue; }
      return await r.json();
    } catch (e) { console.log("SPARQL " + e.name); await sleep(5000); }
  }
  return null;
}
export const readJSON = (f, d) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : d;
export const writeJSON = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 1));
