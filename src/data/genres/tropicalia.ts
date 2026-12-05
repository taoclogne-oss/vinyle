/* =====================================================================
   FICHE GENRE · Tropicália & samba-funk
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "tropicalia",
  catalogue: {nom: "Tropicália & samba-funk", sous: "Brésil, 60-70", teinte: 95},
  artistes: `
Os Mutantes|6|BR|1|g
Caetano Veloso|67|BR|3|n
Gilberto Gil|67|BR|3|g
Gal Costa|67|BR|2|g
Tom Zé|67|BR|1|g
Jorge Ben Jor|67|BR|2|g
Tim Maia|7|BR|2|g
Marcos Valle|67|BR|1|g
Sérgio Mendes|6|BR|2|g
Azymuth|78|BR|1|gi
Banda Black Rio|7|BR|1|g
Cassiano|7|BR|1|g
Wilson Simonal|6|BR|1|g
João Donato|67|BR|1|ng
Eumir Deodato|7|BR|1|g
Rita Lee|7|BR|2|g
Novos Baianos|7|BR|1|g
Seu Jorge|0|BR|2|n
Jards Macalé|7|BR|1|m
Lô Borges|7|BR|1|n
`
});
