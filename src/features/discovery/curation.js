/* =====================================================================
   SCÈNES DE L'ATLAS — lues depuis les fiches genre (src/data/genres/<genre>.ts, partie « scene »).
   Chaque disque de la Sélection Tuneaway : [artiste, titre, année de première sortie, (option) nom pour la recherche].
   Pour modifier une scène : sa fiche genre. Pour l'ordre sur l'Atlas : SCENE_ORDER (src/data/genres/index.ts).
   ===================================================================== */
import {genreById, SCENE_ORDER} from "../../data/genres";
import {tc} from "../../i18n/i18n";

export const CURATEUR = {nom: "Tao", valide: false};

export const SCENES10 = SCENE_ORDER.map(id => {
  const sc = genreById.get(id).scene;
  const o = {id, nom: sc.nom, lieu: sc.lieu, pays: sc.pays, ll: sc.ll, annees: sc.annees, acc: sc.acc, photo: sc.photo,
    ...(sc.ja !== undefined ? {ja: sc.ja} : {}), histoire: sc.histoire, disques: sc.selection};
  /* nom, lieu et histoire dans la langue choisie (lus à l'affichage ; français d'origine sinon) */
  return Object.defineProperties(o, {
    nom: {get: () => tc(`sc:${id}:n`, sc.nom), enumerable: true},
    lieu: {get: () => tc(`sc:${id}:l`, sc.lieu), enumerable: true},
    histoire: {get: () => sc.histoire.map((h, i) => tc(`sc:${id}:h${i}`, h)), enumerable: true}
  });
});

/* ---------- accès pratiques ---------- */
export const SC = new Map(SCENES10.map(s => [s.id, s]));
SCENES10.forEach(s => {
  s.items = s.disques.map(([a, t, y, ja, q]) => ({a, t, y, ja: ja || null, q: q || null, sc: s.id}));
  s.decs = [...new Set(s.items.map(x => Math.floor(x.y / 10) * 10))].sort();
});
export const DECADES = [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020];
export const decLabel = d => d >= 2000 ? (d === 2000 ? "2000s" : d + "s") : String(d).slice(2) + "s";
export const decOf = y => y ? Math.floor(+y / 10) * 10 : null;
export const itemsFor = (sc, dec) => sc.items.filter(x => !dec || decOf(x.y) === dec);
export const ALL_ITEMS = SCENES10.flatMap(s => s.items);
