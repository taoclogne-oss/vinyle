/* =====================================================================
   FICHE GENRE · Rock
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "rock",
  catalogue: {nom: "Rock", sous: "Guitares, de 60 à 2000", teinte: 8},
  artistes: `
The Beatles|6|UK|3|g
The Rolling Stones|67|UK|3|g
The Doors|6|US|2|m
Jimi Hendrix|6|US|3|g
The Kinks|6|UK|2|g
The Who|67|UK|3|g
Led Zeppelin|7|UK|3|g
Pink Floyd|67|UK|3|nmi
Queen|78|UK|3|g
David Bowie|78|UK|3|n
Fleetwood Mac|7|UK|3|n
Deep Purple|7|UK|2|g
The Velvet Underground|6|US|2|m
The Stooges|7|US|2|g
MC5|67|US|1|g
Television|7|US|1|g
Talking Heads|8|US|3|g
Radiohead|90|UK|3|m
Nirvana|9|US|3|m
Pearl Jam|9|US|2|m
Oasis|9|UK|3|g
Blur|9|UK|2|g
The Smashing Pumpkins|9|US|2|m
Pixies|89|US|2|g
Sonic Youth|89|US|2|i
My Bloody Valentine|9|IE|2|n
Slowdive|9|UK|1|nm
Cocteau Twins|8|UK|1|n
Joy Division|78|UK|2|m
The Cure|8|UK|3|m
The Smiths|8|UK|3|m
R.E.M.|89|US|2|n
U2|8|IE|3|g
Bruce Springsteen|78|US|3|g
Dire Straits|78|UK|2|n
The Police|8|UK|2|g
The Strokes|0|US|2|g
Arctic Monkeys|0|UK|3|g
Interpol|0|US|2|m
Kings of Leon|0|US|2|g
The White Stripes|0|US|3|g
Muse|0|UK|2|g
Can|7|DE|2|i
Neu!|7|DE|1|i
Flower Travellin' Band|7|JP|1|g
Les Rita Mitsouko|8|FR|2|g
Téléphone|78|FR|2|g
Noir Désir|9|FR|2|m
Indochine|8|FR|2|g
Phoenix|0|FR|2|g
Magma|7|FR|1|i
`
});
