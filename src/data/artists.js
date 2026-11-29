/* =====================================================================
   CATALOGUE DES ARTISTES — lu depuis les fiches genre (src/data/genres/<genre>.ts).
   Pour ajouter un artiste : une ligne dans la fiche de son genre.
   Ligne : Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances | nom japonais (optionnel)
   Ambiances : n = nuit/chill, g = groove/enjoué, i = instrumental, m = mélancolique
   ===================================================================== */
import {GENRE_SHEETS} from "./genres";

/** genres du catalogue (nom long, sous-titre, teinte) */
export const GENRES = GENRE_SHEETS.filter(g => g.catalogue).map(g => ({id: g.id, name: g.catalogue.nom, sub: g.catalogue.sous, hue: g.catalogue.teinte}));
export const MOODS = [{id: "n", label: "Nuit · Chill"}, {id: "g", label: "Groove · Enjoué"}, {id: "i", label: "Instrumental"}, {id: "m", label: "Mélancolique"}];
export const TIERS = [{id: 1, label: "Pépites", one: "Pépite"}, {id: 2, label: "Cultes", one: "Culte"}, {id: 3, label: "Incontournables", one: "Incontournable"}];
export const FORMATS = [{id: "album", label: "Album (LP)"}, {id: "ep", label: "EP"}, {id: "single", label: "Single"}];
export const COUNTRY = {US: "États-Unis", UK: "Royaume-Uni", FR: "France", JP: "Japon", BR: "Brésil", JM: "Jamaïque", DE: "Allemagne", CA: "Canada", IE: "Irlande", BE: "Belgique",
  NG: "Nigéria", CM: "Cameroun", ML: "Mali", IT: "Italie", GR: "Grèce", NO: "Norvège", SE: "Suède", PL: "Pologne", ET: "Éthiopie", BJ: "Bénin", ZA: "Afrique du Sud", CI: "Côte d'Ivoire", GH: "Ghana", SN: "Sénégal", KR: "Corée du Sud", CO: "Colombie", AU: "Australie", AR: "Argentine", IN: "Inde", TR: "Turquie", ES: "Espagne", IS: "Islande"};
const D = {5: 1950, 6: 1960, 7: 1970, 8: 1980, 9: 1990, 0: 2000};

export const ARTISTS = [];
for (const sheet of GENRE_SHEETS) {
  const g = sheet.id;
  sheet.artistes.trim().split("\n").filter(Boolean).forEach(line => {
    const [n, dec, c, tier, m, ja] = line.split("|");
    ARTISTS.push({n, ja: ja || null, g, dec: [...dec].map(d => D[d]), c, tier: +tier, m: [...(m || "")]});
  });
}
