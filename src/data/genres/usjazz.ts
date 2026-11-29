/* =====================================================================
   FICHE GENRE · Jazz new-yorkais
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection PHØNO) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "usjazz",
  scene: {
    nom: "Jazz new-yorkais", lieu: "New York", pays: "US", ll: [-73.96,40.8], annees: "1956 – 1971", acc: "#d9a441", photo: "sax",
    histoire: [
      "Dans les clubs de Harlem, de la 52e Rue puis de Greenwich Village, le jazz passe du be-bop au hard bop, au jazz modal et au free.",
      "Blue Note, Prestige, Riverside et Impulse! enregistrent cet âge d'or, souvent dans le studio de Rudy Van Gelder.",
      "« Kind of Blue » (1959) est souvent cité comme l'album de jazz le plus vendu de l'histoire."],
    /* Sélection PHØNO : [artiste, titre, année de première sortie, (option) nom pour la recherche, (option) requête] */
    selection: [
      ["Sonny Rollins","Saxophone Colossus",1956],
      ["Thelonious Monk","Brilliant Corners",1957],
      ["Cannonball Adderley","Somethin' Else",1958],
      ["Miles Davis","Kind of Blue",1959],
      ["The Dave Brubeck Quartet","Time Out",1959],
      ["Charles Mingus","Mingus Ah Um",1959],
      ["Ornette Coleman","The Shape of Jazz to Come",1959],
      ["John Coltrane","Giant Steps",1960],
      ["Bill Evans Trio","Sunday at the Village Vanguard",1961],
      ["Lee Morgan","The Sidewinder",1964],
      ["Eric Dolphy","Out to Lunch!",1964],
      ["John Coltrane","A Love Supreme",1965],
      ["Herbie Hancock","Maiden Voyage",1965],
      ["Horace Silver","Song for My Father",1965],
      ["Wayne Shorter","Speak No Evil",1966],
      ["Pharoah Sanders","Karma",1969],
      ["Miles Davis","Bitches Brew",1970],
      ["Alice Coltrane","Journey in Satchidananda",1971]]
  },
  artistes: `
`
});
