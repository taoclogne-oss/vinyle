/* =====================================================================
   FICHE GENRE · nordic
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "nordic",
  artistes: `
ABBA|78|SE|3|g
Roxette|89|SE|3|g
The Cardigans|9|SE|2|n
Robyn|0|SE|3|g
Jens Lekman|0|SE|1|n
Peter Bjorn and John|0|SE|1|g
Lykke Li|0|SE|2|nm
First Aid Kit|0|SE|1|n
José González|0|SE|2|n
The Knife|0|SE|2|m
Ace of Base|9|SE|2|g
Europe|8|SE|2|g
Refused|9|SE|1|g
Swedish House Mafia|0|SE|2|g
Avicii|0|SE|3|g
Neneh Cherry|89|SE|2|g
Dungen|0|SE|1|i
Jan Johansson|6|SE|1|ni
`
});
