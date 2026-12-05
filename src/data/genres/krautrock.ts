/* =====================================================================
   FICHE GENRE · Krautrock & Berlin
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "krautrock",
  catalogue: {nom: "Krautrock & Berlin", sous: "Motorik, synthés", teinte: 190},
  scene: {
    nom: "Krautrock", lieu: "Düsseldorf · Cologne · Berlin", pays: "DE", ll: [6.78,51.23], annees: "1969 – 1984", acc: "#ff5400", photo: "synth",
    histoire: [
      "À la fin des années 60, une jeunesse allemande veut tourner la page de l'après-guerre et de la pop anglo-américaine.",
      "À Cologne (Can), Düsseldorf (Kraftwerk, Neu!) et Berlin (Tangerine Dream), on invente le rythme « motorik », les longues improvisations et les machines.",
      "Les Britanniques l'appellent « krautrock » ; Bowie, la new wave et la techno en sortiront."],
    /* Sélection Tuneaway : [artiste, titre, année de première sortie, (option) nom pour la recherche, (option) requête] */
    selection: [
      ["Can","Monster Movie",1969],
      ["Amon Düül II","Yeti",1970],
      ["Can","Tago Mago",1971],
      ["Ash Ra Tempel","Ash Ra Tempel",1971],
      ["Neu!","Neu!",1972],
      ["Can","Ege Bamyasi",1972],
      ["Popol Vuh","Hosianna Mantra",1972],
      ["Faust","Faust IV",1973],
      ["Can","Future Days",1973],
      ["Kraftwerk","Autobahn",1974],
      ["Tangerine Dream","Phaedra",1974],
      ["Cluster","Zuckerzeit",1974],
      ["Harmonia","Musik von Harmonia",1974],
      ["Neu!","Neu! 75",1975],
      ["Klaus Schulze","Timewind",1975],
      ["La Düsseldorf","La Düsseldorf",1976],
      ["Kraftwerk","Trans-Europe Express",1977],
      ["Kraftwerk","Die Mensch-Maschine",1978],
      ["Manuel Göttsching","E2-E4",1984]]
  },
  artistes: `
Faust|7|DE|1|i
Amon Düül II|7|DE|1|i
La Düsseldorf|7|DE|1|g
Popol Vuh|7|DE|1|i
Ash Ra Tempel|7|DE|1|i
Klaus Schulze|7|DE|1|i
Michael Rother|7|DE|1|i
Neu!|7|DE|3|i
Cluster|7|DE|2|ni
Harmonia|7|DE|2|ni
Tangerine Dream|7|DE|3|ni
Manuel Göttsching|78|DE|1|ni
Guru Guru|7|DE|1|i
Agitation Free|7|DE|1|i
Brainticket|7|CH|1|i
Gila|7|DE|1|i
`
});
