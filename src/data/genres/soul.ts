/* =====================================================================
   FICHE GENRE · Soul / R&B
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "soul",
  catalogue: {nom: "Soul / R&B", sous: "Voix, cuivres, velours", teinte: 14},
  artistes: `
Aretha Franklin|67|US|3|gm
Otis Redding|6|US|3|mg
Sam Cooke|56|US|3|n
Ray Charles|56|US|3|g
Marvin Gaye|67|US|3|nm
Stevie Wonder|78|US|3|g
Al Green|7|US|3|n
Curtis Mayfield|7|US|3|g
Bill Withers|7|US|3|nm
Isaac Hayes|67|US|2|n
Barry White|7|US|2|n
Donny Hathaway|7|US|2|nm
Minnie Riperton|7|US|2|n
Gladys Knight & The Pips|67|US|2|g
The Temptations|6|US|2|g
The Supremes|6|US|2|g
Smokey Robinson|6|US|2|n
Wilson Pickett|6|US|2|g
Solomon Burke|6|US|1|m
Etta James|56|US|2|m
Dusty Springfield|6|UK|2|n
Amy Winehouse|0|UK|3|m
Sade|8|UK|3|n
Prince|8|US|3|g
D'Angelo|9|US|2|n
Erykah Badu|9|US|2|n
Lauryn Hill|9|US|3|g
Maxwell|9|US|2|n
Aaliyah|9|US|3|g
TLC|9|US|2|g
Whitney Houston|8|US|3|g
Anita Baker|8|US|2|n
Alicia Keys|0|US|3|n
Beyoncé|0|US|3|g
Usher|0|US|3|g
Mary J. Blige|9|US|2|m
Jill Scott|0|US|1|n
Bobby Womack|7|US|1|m
Bettye LaVette|6|US|1|m
Syl Johnson|7|US|1|g
Lee Fields|0|US|1|g
Sharon Jones & The Dap-Kings|0|US|1|g
Terry Callier|7|US|1|n
Marlena Shaw|6|US|1|n
Shuggie Otis|7|US|1|n
Betty Wright|7|US|1|g
Gil Scott-Heron|7|US|2|m
Labi Siffre|7|UK|1|n
`
});
