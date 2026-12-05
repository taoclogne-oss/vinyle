/* =====================================================================
   FICHE GENRE · outback
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "outback",
  artistes: `
AC/DC|78|AU|3|g
Nick Cave|89|AU|2|m
INXS|8|AU|2|g
Midnight Oil|8|AU|2|g
The Saints|7|AU|1|g
Tame Impala|0|AU|3|n
King Gizzard & The Lizard Wizard|0|AU|2|g
Kylie Minogue|89|AU|3|g
Men at Work|8|AU|2|g
Crowded House|8|AU|2|n
Gotye|0|AU|1|n
Hiatus Kaiyote|0|AU|1|n
The Avalanches|0|AU|2|g
Courtney Barnett|0|AU|2|n
Cold Chisel|8|AU|1|g
The Triffids|8|AU|1|m
Silverchair|9|AU|1|g
Cut Copy|0|AU|1|g
Flume|0|AU|2|g
`
});
