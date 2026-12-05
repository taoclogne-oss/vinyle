/* =====================================================================
   FICHE GENRE · argentina
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "argentina",
  artistes: `
Astor Piazzolla|678|AR|3|nm
Mercedes Sosa|67|AR|3|m
Soda Stereo|89|AR|3|g
Charly García|78|AR|2|g
Luis Alberto Spinetta|7|AR|2|n
Gustavo Cerati|9|AR|2|n
Los Fabulosos Cadillacs|9|AR|2|g
Carlos Gardel|5|AR|3|m
Atahualpa Yupanqui|56|AR|2|n
Fito Páez|89|AR|2|g
Gato Barbieri|67|AR|2|ni
Sui Generis|7|AR|1|n
Almendra|7|AR|1|n
Los Gatos|6|AR|1|g
Divididos|9|AR|1|g
Bajofondo|0|AR|1|g
Pappo's Blues|7|AR|1|g
Andrés Calamaro|9|AR|2|n
`
});
