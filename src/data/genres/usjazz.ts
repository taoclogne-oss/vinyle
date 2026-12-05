/* =====================================================================
   FICHE GENRE · Jazz new-yorkais
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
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
    /* Sélection Tuneaway : [artiste, titre, année de première sortie, (option) nom pour la recherche, (option) requête] */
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
Miles Davis|56|US|3|nm
John Coltrane|56|US|3|mi
Sonny Rollins|56|US|3|i
Thelonious Monk|56|US|3|i
Charles Mingus|56|US|3|i
Art Blakey|56|US|3|gi
Horace Silver|56|US|2|gi
Lee Morgan|6|US|2|gi
Hank Mobley|56|US|2|i
Freddie Hubbard|67|US|2|gi
McCoy Tyner|67|US|2|i
Wayne Shorter|6|US|2|i
Herbie Hancock|6|US|3|i
Eric Dolphy|6|US|2|i
Ornette Coleman|56|US|2|i
Bill Evans|56|US|3|ni
Cannonball Adderley|56|US|2|gi
Dexter Gordon|6|US|2|i
Joe Henderson|67|US|2|i
Andrew Hill|6|US|1|i
Bobby Hutcherson|6|US|1|i
Grant Green|6|US|2|gi
Kenny Burrell|56|US|1|ni
Donald Byrd|6|US|1|gi
Jackie McLean|56|US|1|i
Max Roach|56|US|2|i
Archie Shepp|67|US|1|i
Pharoah Sanders|67|US|2|ni
Alice Coltrane|7|US|2|ni
Dave Brubeck|56|US|3|i
`
});
