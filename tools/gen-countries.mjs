// Génère src/data/countries.js : tous les pays de la carte (world-atlas 50m) avec code ISO, nom français, région, centre et zoom.
import fs from "fs";
import {createRequire} from "module";
import {geoCentroid, geoBounds} from "d3-geo";
import {feature} from "topojson-client";
const require = createRequire(import.meta.url);
const iso = require("i18n-iso-countries");
const topo = JSON.parse(fs.readFileSync(new URL("../node_modules/world-atlas/countries-50m.json", import.meta.url)));
const feats = feature(topo, topo.objects.countries).features;
const fr = new Intl.DisplayNames(["fr"], {type: "region"});
const DROP = new Set(["AQ", "HM", "TF", "GS", "IO", "BV", "UM"]);
const OV = {TM: "Asie", RU: "Europe", TR: "Moyen-Orient", GE: "Europe", AM: "Europe", AZ: "Europe", CY: "Europe", MT: "Europe", MU: "Afrique", SC: "Afrique", ER: "Afrique", KZ: "Asie", EG: "Afrique", GL: "Amérique du Nord"};
function region(c, lon, lat) {
  if (OV[c]) return OV[c];
  if (lon < -140 || lon > 165) return "Océanie";
  if (lon < -25) return lat > 8 ? "Amérique du Nord" : "Amérique du Sud";
  if (lon > 140 || (lon > 110 && lat < -10)) return "Océanie";
  if (lat >= 36 && lon < 45) return "Europe";
  if (lon >= 34 && lon < 63 && lat > 12) return "Moyen-Orient";
  if (lat < 37 && lon >= -25 && lon < 52) return "Afrique";
  return "Asie";
}
const out = [];
for (const f of feats) {
  const num = String(f.id || "").padStart(3, "0"); let c = iso.numericToAlpha2(num); if (!c || DROP.has(c) || out.some(o => o.n === +num)) continue;
  let g = f.geometry; if (g.type === "MultiPolygon") { let best = null, ba = -1; for (const p of g.coordinates) { const b = geoBounds({type: "Polygon", coordinates: p}); const a = Math.abs((b[1][0] - b[0][0]) * (b[1][1] - b[0][1])); if (a > ba) { ba = a; best = p; } } g = {type: "Polygon", coordinates: best}; }
  const [lon, lat] = geoCentroid(g), b = geoBounds(g), dLon = ((b[1][0] - b[0][0]) + 360) % 360 || 360, dLat = b[1][1] - b[0][1];
  const k = Math.max(1.8, Math.min(28, 90 / Math.max(dLat, dLon * Math.cos(lat * Math.PI / 180), .5)));
  const code = c === "GB" ? "UK" : c;
  out.push({c: code, n: +num, name: fr.of(c), r: region(c, lon, lat), ll: [+lon.toFixed(2), +lat.toFixed(2)], k: +k.toFixed(1)});
}
out.sort((a, b) => a.name.localeCompare(b.name, "fr"));
const body = out.map(o => `  ${JSON.stringify(o)}`).join(",\n");
fs.writeFileSync(new URL("../src/data/countries.js", import.meta.url), `/* Fichier généré par tools/gen-countries.mjs — ne pas éditer à la main.\n   ${out.length} pays · code ISO (GB → UK), numéro ISO, nom, région, centre [lon, lat], zoom de carte. */\nexport const REGIONS = ["Europe", "Afrique", "Moyen-Orient", "Asie", "Amérique du Nord", "Amérique du Sud", "Océanie"];\nexport const COUNTRIES = [\n${body}\n];\n`);
console.log(out.length, "pays");
const by = {}; out.forEach(o => (by[o.r] = by[o.r] || []).push(o.c)); for (const r in by) console.log(r, by[r].length, by[r].join(" "));
