/* =====================================================================
   FICHE GENRE · flamenco
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "flamenco",
  artistes: `
Paco de Lucía|78|ES|3|n
Camarón de la Isla|78|ES|3|m
Rosalía|0|ES|3|g
Enrique Morente|789|ES|2|m
Tomatito|9|ES|1|n
Vicente Amigo|9|ES|1|n
Niña Pastori|0|ES|1|n
Estrella Morente|0|ES|1|m
Los Planetas|9|ES|1|g
Triana|7|ES|1|g
Ketama|8|ES|1|g
Pata Negra|8|ES|1|g
Radio Futura|8|ES|2|g
Mecano|8|ES|3|g
Joaquín Sabina|8|ES|2|n
Miguel Poveda|0|ES|1|m
Silvia Pérez Cruz|0|ES|1|n
`
});
