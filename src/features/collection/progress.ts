/* =====================================================================
   PROGRESSION DU COLLECTIONNEUR : XP, grade, variété musicale, tampons du passeport.
   Tout est calculé à partir de ton activité réelle, sur ton téléphone (rien n'est envoyé) :
   écoutes sur la platine (journal), fiches ouvertes dans l'Atlas, vols en Avion, vinyles « Je l'ai »,
   bacs créés, disques mis de côté, coups de cœur, avis écrits.
   ===================================================================== */
import {log, explore, owned, crates, side, hearts, reviewCount, type LogEntry, type Explore} from "../../core/store";
import {worldById} from "../../data/mondial";
import {WORLD_ARTISTS} from "../../data/mondial-artistes";
import {SCENE_ORDER} from "../../data/genres";
import {tk} from "../../i18n/i18n";

/** les 7 grades et l'XP qu'il faut pour les atteindre */
export const GRADES: [string, number][] = [[tk("Débutant"), 0], [tk("Initié"), 150], [tk("Amateur éclairé"), 400], [tk("Confirmé"), 900], [tk("Digger"), 1800], [tk("Expert"), 3500], [tk("Audiophile Légendaire"), 6000]];
/** ce que rapporte chaque action (affiché tel quel dans l'app) */
export const XP_RULES: [keyof Activity, number, string][] = [
  ["albums", 10, tk("disque écouté")], ["countries", 25, tk("nouveau pays")], ["decades", 15, tk("nouvelle décennie")], ["genres", 20, tk("nouveau genre")],
  ["vinyls", 15, tk("vinyle « Je l'ai »")], ["flights", 20, tk("vol en Avion")], ["crates", 10, tk("bac créé")], ["reviews", 25, tk("avis écrit")],
  ["kept", 3, tk("disque mis de côté")], ["hearts", 3, tk("coup de cœur")]];

export interface Activity { albums: number; countries: number; decades: number; genres: number; families: number; vinyls: number; flights: number; crates: number; reviews: number; kept: number; hearts: number; rareHeard: number; signedHeard: number }
export interface Sources { log: LogEntry[]; explore: Explore; vinyls: number; crates: number; reviews: number; kept: number; hearts: number }

const isRare = (id: string) => { const a = WORLD_ARTISTS.get(id); return !!a && a.length <= 3; };
/** ce que tu as fait, compté sans doublon (pur : testé) */
export function activity(s: Sources): Activity {
  const albums = new Set<string>(), countries = new Set<string>(), decades = new Set<number>(), genres = new Set<string>(), families = new Set<string>(), heardScenes = new Set<string>(), rare = new Set<string>();
  s.log.forEach(e => {
    albums.add(e.k); if (e.c) countries.add(e.c); if (e.y) decades.add(Math.floor(e.y / 10) * 10);
    const g = e.sc || e.g; if (g) { genres.add(g); heardScenes.add(g); if (isRare(g)) rare.add(g); const w = worldById.get(g); if (w) families.add(w.fam); }
  });
  Object.keys(s.explore.c).forEach(c => countries.add(c));
  Object.keys(s.explore.sc).forEach(id => genres.add(id));
  Object.keys(s.explore.g).forEach(id => { genres.add(id); const w = worldById.get(id); if (w) families.add(w.fam); });
  return {albums: albums.size, countries: countries.size, decades: decades.size, genres: genres.size, families: families.size, vinyls: s.vinyls, flights: s.explore.fl,
    crates: s.crates, reviews: s.reviews, kept: s.kept, hearts: s.hearts, rareHeard: rare.size, signedHeard: SCENE_ORDER.filter(id => heardScenes.has(id)).length};
}
/** XP totale */
export const xpOf = (a: Activity) => XP_RULES.reduce((t, [k, pts]) => t + a[k] * pts, 0);
/** grade atteint, le suivant, l'XP qui manque, la part de la jauge remplie */
export function gradeOf(xp: number) {
  let i = 0; GRADES.forEach((g, k) => { if (xp >= g[1]) i = k; });
  const nx = GRADES[i + 1];
  return {i, name: GRADES[i][0], next: nx ? nx[0] : null, need: nx ? nx[1] - xp : 0, pct: nx ? (xp - GRADES[i][1]) / (nx[1] - GRADES[i][1]) : 1};
}
/** variété musicale (0 → 100) : pays, décennies, genres, familles de genres */
export function variety(a: Activity) {
  const f = (n: number, cap: number) => Math.min(n, cap) / cap;
  return Math.round(100 * (f(a.countries, 30) * .35 + f(a.decades, 8) * .2 + f(a.genres, 40) * .3 + f(a.families, 10) * .15));
}

/** tampons du passeport : gagnés par des actions réelles ; chacun dit comment l'obtenir */
export interface Stamp { id: string; name: string; how: string; got: boolean }
export function stamps(a: Activity): Stamp[] {
  const S: [string, string, string, boolean][] = [
    ["first", tk("Premier sillon"), tk("Écouter un premier disque sur la platine"), a.albums >= 1],
    ["pilot", tk("Pilote"), tk("Faire un premier vol en mode Avion"), a.flights >= 1],
    ["longhaul", tk("Long-courrier"), tk("Faire 10 vols en mode Avion"), a.flights >= 10],
    ["globe", tk("Globe-trotter"), tk("Visiter 10 pays dans l'Atlas"), a.countries >= 10],
    ["world", tk("Tour du monde"), tk("Visiter 30 pays"), a.countries >= 30],
    ["decades", tk("Machine à remonter le temps"), tk("Écouter des disques de 5 décennies"), a.decades >= 5],
    ["families", tk("Six familles"), tk("Explorer des genres de 6 familles différentes"), a.families >= 6],
    ["rare", tk("Oreille rare"), tk("Écouter un micro-genre rare (3 artistes vérifiés ou moins)"), a.rareHeard >= 1],
    ["collector", tk("Collectionneur"), tk("Avoir 10 vinyles « Je l'ai »"), a.vinyls >= 10],
    ["curator", tk("Curateur"), tk("Créer 3 bacs"), a.crates >= 3],
    ["critic", tk("Plume"), tk("Écrire 5 avis"), a.reviews >= 5],
    ["signed", tk("Les dix scènes"), tk("Écouter un disque de chacune des 10 scènes signées"), a.signedHeard >= SCENE_ORDER.length]];
  return S.map(([id, name, how, got]) => ({id, name, how, got}));
}

/** tout, d'après tes données actuelles */
export function myProgress() {
  const a = activity({log: log(), explore: explore(), vinyls: owned().length, crates: crates().length, reviews: reviewCount(), kept: side().length, hearts: hearts().length});
  const xp = xpOf(a);
  return {a, xp, grade: gradeOf(xp), variety: variety(a), stamps: stamps(a)};
}
