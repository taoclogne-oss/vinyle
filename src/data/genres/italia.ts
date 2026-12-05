/* =====================================================================
   FICHE GENRE · italia
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "italia",
  artistes: `
Ennio Morricone|67|IT|3|ni
Nino Rota|67|IT|2|ni
Piero Umiliani|6|IT|1|gi
Lucio Battisti|78|IT|3|n
Fabrizio De André|678|IT|3|m
Mina|67|IT|3|n
Paolo Conte|78|IT|2|n
Giorgio Moroder|78|IT|3|g
Raffaella Carrà|78|IT|2|g
Lucio Dalla|78|IT|2|n
Franco Battiato|78|IT|3|n
Pino Daniele|89|IT|2|g
Goblin|7|IT|1|i
Ornella Vanoni|6|IT|2|n
Piero Piccioni|6|IT|1|ni
Riz Ortolani|6|IT|1|n
Alessandro Alessandroni|6|IT|1|i
Premiata Forneria Marconi|7|IT|1|i
Area|7|IT|1|i
Stelvio Cipriani|7|IT|1|i
`
});
