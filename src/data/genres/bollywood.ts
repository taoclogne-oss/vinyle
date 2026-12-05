/* =====================================================================
   FICHE GENRE · bollywood
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "bollywood",
  artistes: `
R.D. Burman|78|IN|3|g
Kishore Kumar|678|IN|3|n
Asha Bhosle|6789|IN|3|g
Lata Mangeshkar|56789|IN|3|n
Mohammed Rafi|56|IN|3|n
S.D. Burman|56|IN|2|n
Ravi Shankar|6|IN|3|i
A.R. Rahman|90|IN|3|g
Bappi Lahiri|78|IN|2|g
Ilaiyaraaja|78|IN|2|n
Anoushka Shankar|90|IN|1|ni
Zakir Hussain|78|IN|2|i
Biddu|7|IN|1|g
Charanjit Singh|8|IN|1|i
Amit Trivedi|0|IN|1|g
`
});
