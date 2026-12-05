/* =====================================================================
   FICHE GENRE · Afrobeat & highlife
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "afrobeat",
  catalogue: {nom: "Afrobeat & highlife", sous: "Lagos, Accra, Dakar", teinte: 40},
  scene: {
    nom: "Afrobeat & highlife", lieu: "Lagos", pays: "NG", ll: [3.38,6.52], annees: "1966 – 1985", acc: "#ffb400", photo: "brass",
    histoire: [
      "Le highlife ghanéen apporte les cuivres et les guitares ; à Lagos, Fela Kuti y ajoute le funk de James Brown, le jazz et les rythmes yoruba, avec le batteur Tony Allen.",
      "L'afrobeat naît à la fin des années 60 : morceaux de quinze minutes, chant en pidgin, textes contre la dictature militaire.",
      "En 1977, l'armée incendie la Kalakuta Republic, la maison-commune de Fela."],
    /* Sélection Tuneaway : [artiste, titre, année de première sortie, (option) nom pour la recherche, (option) requête] */
    selection: [
      ["Orlando Julius","Super Afro Soul",1966],
      ["Fela Kuti","Shakara",1972],
      ["Manu Dibango","Soul Makossa",1972],
      ["Fela Kuti","Gentleman",1973],
      ["Fela Kuti","Expensive Shit",1975],
      ["Tony Allen","Jealousy",1975],
      ["Fela Kuti","Zombie",1976],
      ["Tony Allen","Progress",1977],
      ["Fela Kuti","Sorrow, Tears and Blood",1977],
      ["Ebo Taylor","Love and Death",1980],
      ["King Sunny Adé","Juju Music",1982],
      ["Femi Kuti","Shoki Shoki",1998],
      ["Tony Allen","Black Voices",1999],
      ["Orchestre Poly-Rythmo de Cotonou","The Vodoun Effect",2008],
      ["Seun Kuti & Egypt 80","Many Things",2008],
      ["William Onyeabor","Who Is William Onyeabor?",2013],
      ["Pat Thomas & Kwashibu Area Band","Pat Thomas & Kwashibu Area Band",2015]]
  },
  artistes: `
Fela Kuti|7|NG|2|g
Tony Allen|7|NG|1|g
Femi Kuti|9|NG|1|g
Seun Kuti|0|NG|1|g
Orlando Julius|67|NG|1|g
Lijadu Sisters|7|NG|1|n
William Onyeabor|8|NG|1|g
King Sunny Adé|78|NG|2|g
Sir Victor Uwaifo|7|NG|1|g
Ebo Taylor|7|GH|1|g
Pat Thomas|7|GH|1|g
Manu Dibango|7|CM|2|g
Orchestre Poly-Rythmo|67|BJ|1|g
Gyedu-Blay Ambolley|7|GH|1|g
K. Frimpong|7|GH|1|g
Victor Olaiya|6|NG|1|g
Rex Lawson|6|NG|1|g
Geraldo Pino|7|SL|1|g
Segun Bucknor|7|NG|1|g
Antibalas|0|US|2|g
`
});
