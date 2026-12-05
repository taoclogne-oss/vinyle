/* =====================================================================
   FICHE GENRE · kpop
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "kpop",
  artistes: `
Seo Taiji and Boys|9|KR|2|g
H.O.T.|9|KR|1|g
BoA|0|KR|2|g
Girls' Generation|0|KR|2|g
BIGBANG|0|KR|2|g
BTS|0|KR|3|g
BLACKPINK|0|KR|3|g
NewJeans|0|KR|2|g
IU|0|KR|3|n
G-Dragon|0|KR|2|g
2NE1|0|KR|2|g
Epik High|0|KR|2|nm
Hyukoh|0|KR|2|n
Psy|0|KR|2|g
Crush|0|KR|1|n
Dean|0|KR|1|n
Sanulrim|7|KR|1|g
Shin Joong-hyun|67|KR|1|g
Kim Jung-mi|7|KR|1|n
Day6|0|KR|1|g
`
});
