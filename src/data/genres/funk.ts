/* =====================================================================
   FICHE GENRE · Funk
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "funk",
  catalogue: {nom: "Funk", sous: "Basse, groove, cuivres", teinte: 285},
  artistes: `
James Brown|67|US|3|g
Parliament|7|US|2|g
Funkadelic|7|US|2|g
Sly & The Family Stone|67|US|3|g
Earth, Wind & Fire|7|US|3|g
Kool & The Gang|7|US|2|g
Chic|78|US|3|g
Cameo|8|US|2|g
The Meters|67|US|2|g
Bootsy Collins|7|US|2|g
Rick James|8|US|2|g
Tower of Power|7|US|2|g
Average White Band|7|UK|2|g
Ohio Players|7|US|2|g
The Brothers Johnson|7|US|1|g
The Isley Brothers|67|US|2|g
Lakeside|8|US|1|g
Zapp|8|US|2|g
Slave|7|US|1|g
Con Funk Shun|7|US|1|g
Cymande|7|UK|1|g
The J.B.'s|7|US|1|g
Maceo Parker|79|US|1|g
Graham Central Station|7|US|1|g
Betty Davis|7|US|1|g
Lyn Collins|7|US|1|g
Incredible Bongo Band|7|US|1|g
Herbie Hancock & The Headhunters|7|US|2|gi
`
});
