/* =====================================================================
   FICHE GENRE · ukgarage
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "ukgarage",
  artistes: `
Artful Dodger|9|UK|1|g
Craig David|90|UK|2|g
MJ Cole|0|UK|1|n
Sweet Female Attitude|0|UK|1|g
DJ Luck & MC Neat|9|UK|1|g
So Solid Crew|0|UK|1|g
Dizzee Rascal|0|UK|3|g
Skepta|0|UK|2|g
Wiley|0|UK|2|g
Stormzy|0|UK|3|g
Kano|0|UK|2|g
Roll Deep|0|UK|1|g
Shy FX|9|UK|1|g
Zed Bias|0|UK|1|g
Lethal Bizzle|0|UK|1|g
Ms. Dynamite|0|UK|2|g
The Streets|0|UK|2|nm
Jamie xx|0|UK|2|n
`
});
