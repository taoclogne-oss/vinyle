/* =====================================================================
   FICHE GENRE · cumbia
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "cumbia",
  artistes: `
Totó la Momposina|789|CO|2|g
Joe Arroyo|89|CO|2|g
Los Corraleros de Majagual|6|CO|1|g
Aterciopelados|9|CO|2|g
Carlos Vives|9|CO|3|g
Bomba Estéreo|0|CO|2|g
Systema Solar|0|CO|1|g
Monsieur Periné|0|CO|1|n
Lisandro Meza|67|CO|1|g
Petrona Martínez|7|CO|1|n
Shakira|90|CO|3|g
Juanes|0|CO|2|g
Fruko y sus Tesos|7|CO|1|g
ChocQuibTown|0|CO|1|g
J Balvin|0|CO|2|g
Sidestepper|0|CO|1|g
`
});
