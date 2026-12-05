/* =====================================================================
   FICHE GENRE · iceland
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "iceland",
  artistes: `
Björk|90|IS|3|n
Sigur Rós|90|IS|3|nm
Of Monsters and Men|0|IS|2|n
Ólafur Arnalds|0|IS|2|ni
Jóhann Jóhannsson|0|IS|2|ni
Kaleo|0|IS|1|g
The Sugarcubes|8|IS|2|g
Emilíana Torrini|0|IS|1|n
múm|0|IS|1|n
Hildur Guðnadóttir|0|IS|1|i
Amiina|0|IS|1|n
Daði Freyr|0|IS|1|g
Seabear|0|IS|1|n
GusGus|9|IS|1|g
Ásgeir|0|IS|1|n
Vök|0|IS|1|n
`
});
