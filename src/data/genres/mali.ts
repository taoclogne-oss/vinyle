/* =====================================================================
   FICHE GENRE · mali
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "mali",
  artistes: `
Ali Farka Touré|89|ML|2|n
Salif Keita|8|ML|2|n
Toumani Diabaté|89|ML|2|ni
Amadou & Mariam|0|ML|2|g
Oumou Sangaré|89|ML|2|g
Tinariwen|0|ML|2|g
Rokia Traoré|0|ML|1|n
Bassekou Kouyaté|0|ML|1|g
Boubacar Traoré|6|ML|1|n
Songhoy Blues|0|ML|1|g
Fatoumata Diawara|0|ML|1|n
Rail Band|7|ML|1|g
Les Ambassadeurs|7|ML|1|g
Habib Koité|9|ML|1|n
Ballaké Sissoko|0|ML|1|ni
`
});
